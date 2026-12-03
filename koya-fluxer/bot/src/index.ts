import 'dotenv/config';
import WebSocket from 'ws';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const FLUXER_API = process.env.FLUXER_API_URL || 'https://fluxer.s3r.space/api/v1';
const FLUXER_WS = process.env.FLUXER_WS_URL || 'wss://fluxer.s3r.space/gateway?v=1&encoding=json';
const BOT_TOKEN = process.env.FLUXER_BOT_TOKEN || '';

const api = axios.create({
  baseURL: FLUXER_API,
  headers: { Authorization: `Bot ${BOT_TOKEN}` }
});

let ws: WebSocket;
let heartbeatTimer: NodeJS.Timeout;
let lastSequence: number | null = null;
const xpCooldown = new Map<string, number>();
const spamTracker = new Map<string, number[]>();

function connectGateway() {
  if (!BOT_TOKEN || BOT_TOKEN === 'VOTRE_TOKEN_BOT_FLUXER') {
    console.error('[Bot] FLUXER_BOT_TOKEN manquant dans .env');
    setTimeout(connectGateway, 10000);
    return;
  }

  console.log('[Bot] Connexion au Gateway Fluxer :', FLUXER_WS);
  ws = new WebSocket(FLUXER_WS);

  ws.on('message', async (raw) => {
    try {
      const payload = JSON.parse(raw.toString());
      if (payload.s) lastSequence = payload.s;

      switch (payload.op) {
        case 10:
          startHeartbeat(payload.d.heartbeat_interval);
          ws.send(JSON.stringify({
            op: 2,
            d: {
              token: BOT_TOKEN,
              intents: 32767,
              properties: { os: 'linux', browser: 'koya-fluxer', device: 'koya-fluxer' }
            }
          }));
          break;
        case 11:
          break;
        case 0:
          await handleEvent(payload.t, payload.d);
          break;
      }
    } catch (err) {
      console.error('[Bot] Erreur parsing message:', err);
    }
  });

  ws.on('close', (code) => {
    console.warn(`[Bot] Gateway fermé (${code}), reconnexion dans 5s...`);
    clearInterval(heartbeatTimer);
    setTimeout(connectGateway, 5000);
  });

  ws.on('error', (err) => {
    console.error('[Bot] Erreur WebSocket:', err.message);
  });
}

function startHeartbeat(interval: number) {
  clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ op: 1, d: lastSequence }));
    }
  }, interval);
}

async function sendModLog(logChannelId: string | null, message: string) {
  if (!logChannelId) return;
  await api.post(`/channels/${logChannelId}/messages`, { content: `🛡️ **[MOD]** ${message}` }).catch(() => {});
}

// Cache minimal pour détecter les changements (rôles, vocaux, etc.)
const memberCache = new Map<string, { roles: string[]; nick: string | null; channelId: string | null; mute: boolean; deaf: boolean }>();
const emojiCache = new Map<string, Set<string>>();
const stickerCache = new Map<string, Set<string>>();

function idTag(id: string | undefined | null, showIds: boolean) {
  if (!id) return '';
  return showIds ? ` (\`${id}\`)` : '';
}

// Routage granulaire des Logs du Serveur
async function dispatchServerLog(
  cfg: any,
  eventKey: string,
  sourceChannelId: string | undefined,
  title: string,
  description: string,
  color = 0x6366f1,
  memberRoleIds?: string[]
) {
  const eventsMap = (cfg.logEvents || {}) as Record<string, boolean>;
  if (!eventsMap[eventKey]) return;

  // Salons ignorés
  const ignoredChannels: string[] = cfg.ignoredChannels || [];
  if (sourceChannelId && ignoredChannels.includes(sourceChannelId)) return;

  // Rôles ignorés (si le membre concerné a un rôle ignoré)
  const ignoredRoles: string[] = cfg.ignoredRoles || [];
  if (memberRoleIds?.length && ignoredRoles.some((r) => memberRoleIds.includes(r))) return;

  const specificMap = (cfg.channelSpecificLogs || {}) as Record<string, string>;
  const perEventMap = (cfg.perEventChannels || {}) as Record<string, string>;

  const targetChannelId =
    (sourceChannelId && specificMap[sourceChannelId]) ||
    perEventMap[eventKey] ||
    cfg.serverLogChannelId;

  if (!targetChannelId) return;

  await api
    .post(`/channels/${targetChannelId}/messages`, {
      embeds: [
        {
          title,
          description,
          color,
          timestamp: new Date().toISOString()
        }
      ]
    })
    .catch(() => {});
}

async function handleEvent(event: string, data: any) {
  if (event === 'READY') {
    console.log(`[Bot] Connecté en tant que ${data.user?.username || 'Koya'}`);
    return;
  }

  // Helper pour récupérer la config une seule fois
  const getCfg = async (guildId: string) =>
    prisma.guildConfig.findUnique({ where: { guildId } });

  // ========== LOGS : MESSAGES ==========
  if (event === 'MESSAGE_UPDATE' && data.guild_id && !data.author?.bot) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'MESSAGE_UPDATE',
        data.channel_id,
        '✏️ Message Modifié',
        `**Auteur :** <@${data.author?.id}>${idTag(data.author?.id, showIds)}\n**Salon :** <#${data.channel_id}>${idTag(data.channel_id, showIds)}\n**Nouveau contenu :**\n${(data.content || '*vide*').slice(0, 1500)}`,
        0xf59e0b
      );
    }
    return;
  }

  if (event === 'MESSAGE_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'MESSAGE_DELETE',
        data.channel_id,
        '🗑️ Message Supprimé',
        `**ID Message :** \`${data.id}\`\n**Salon :** <#${data.channel_id}>${idTag(data.channel_id, showIds)}`,
        0xef4444
      );
    }
    return;
  }

  if (event === 'MESSAGE_DELETE_BULK' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'MESSAGE_DELETE_BULK',
        data.channel_id,
        '🧹 Plusieurs Messages Supprimés',
        `**Nombre :** ${data.ids?.length || 0} messages\n**Salon :** <#${data.channel_id}>${idTag(data.channel_id, showIds)}`,
        0xdc2626
      );
    }
    return;
  }

  if (event === 'CHANNEL_PINS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      // Discord n'indique pas pin vs unpin facilement ; on log comme pin générique
      await dispatchServerLog(
        cfg,
        'MESSAGE_PIN',
        data.channel_id,
        '📌 Message Épinglé / Désépinglé',
        `**Salon :** <#${data.channel_id}>${idTag(data.channel_id, showIds)}`,
        0x8b5cf6
      );
    }
    return;
  }

  // ========== RÔLES RÉACTION ==========
  if ((event === 'MESSAGE_REACTION_ADD' || event === 'MESSAGE_REACTION_REMOVE') && data.guild_id) {
    const emojiName = data.emoji?.id ? `<:${data.emoji.name}:${data.emoji.id}>` : data.emoji?.name;
    if (!emojiName) return;

    const rr = await prisma.reactionRole.findFirst({
      where: {
        guildId: data.guild_id,
        messageId: data.message_id,
        OR: [{ emoji: emojiName }, { emoji: data.emoji?.name || '' }]
      }
    });
    if (!rr) return;

    if (event === 'MESSAGE_REACTION_ADD') {
      await api.put(`/guilds/${data.guild_id}/members/${data.user_id}/roles/${rr.roleId}`).catch(() => {});
    } else {
      await api.delete(`/guilds/${data.guild_id}/members/${data.user_id}/roles/${rr.roleId}`).catch(() => {});
    }
    return;
  }

  // ========== MEMBRES : JOIN / LEAVE / UPDATE / BAN ==========
  if (event === 'GUILD_MEMBER_ADD') {
    const cfg = await getCfg(data.guild_id);
    if (!cfg) return;

    const showIds = cfg.showIdsInLogs !== false;
    const roles = (data.roles || []) as string[];
    memberCache.set(`${data.guild_id}:${data.user.id}`, {
      roles,
      nick: data.nick || null,
      channelId: null,
      mute: false,
      deaf: false
    });

    await dispatchServerLog(
      cfg,
      'MEMBER_JOIN',
      undefined,
      '📥 Membre Rejoint',
      `**Membre :** <@${data.user.id}> (${data.user.username})${idTag(data.user.id, showIds)}`,
      0x10b981,
      roles
    );

    if (cfg.welcomeEnabled && cfg.welcomeChannelId) {
      const msg = cfg.welcomeMessage
        .replace(/\{user\}/g, `<@${data.user.id}>`)
        .replace(/\{server\}/g, data.guild_name || 'le serveur');
      await api.post(`/channels/${cfg.welcomeChannelId}/messages`, { content: msg }).catch(() => {});
    }

    for (const roleId of cfg.autoRoleIds) {
      await api.put(`/guilds/${data.guild_id}/members/${data.user.id}/roles/${roleId}`).catch(() => {});
    }
    return;
  }

  if (event === 'GUILD_MEMBER_REMOVE') {
    const cfg = await getCfg(data.guild_id);
    if (!cfg) return;

    const showIds = cfg.showIdsInLogs !== false;
    const cacheKey = `${data.guild_id}:${data.user?.id}`;
    const cached = memberCache.get(cacheKey);
    let desc = `**Membre :** ${data.user?.username || data.user?.id}${idTag(data.user?.id, showIds)}`;
    if (cfg.showPreviousRoles !== false && cached?.roles?.length) {
      desc += `\n**Anciens rôles :** ${cached.roles.map((r) => `<@&${r}>`).join(', ')}`;
    }
    memberCache.delete(cacheKey);

    await dispatchServerLog(
      cfg,
      'MEMBER_LEAVE',
      undefined,
      '📤 Membre Parti',
      desc,
      0xf97316,
      cached?.roles
    );

    if (cfg.goodbyeEnabled && cfg.goodbyeChannelId) {
      const msg = cfg.goodbyeMessage
        .replace(/\{user\}/g, data.user?.username || `<@${data.user?.id}>`)
        .replace(/\{server\}/g, data.guild_name || 'le serveur');
      await api.post(`/channels/${cfg.goodbyeChannelId}/messages`, { content: msg }).catch(() => {});
    }
    return;
  }

  if (event === 'GUILD_MEMBER_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (!cfg) return;

    const showIds = cfg.showIdsInLogs !== false;
    const userId = data.user?.id;
    const cacheKey = `${data.guild_id}:${userId}`;
    const prev = memberCache.get(cacheKey) || { roles: [], nick: null, channelId: null, mute: false, deaf: false };
    const newRoles: string[] = data.roles || [];
    const newNick = data.nick ?? null;

    // Rôles ajoutés / retirés
    const added = newRoles.filter((r) => !prev.roles.includes(r));
    const removed = prev.roles.filter((r) => !newRoles.includes(r));

    for (const roleId of added) {
      await dispatchServerLog(
        cfg,
        'ROLE_GIVEN',
        undefined,
        '➕ Rôle Donné',
        `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Rôle :** <@&${roleId}>${idTag(roleId, showIds)}`,
        0x22c55e,
        newRoles
      );
    }
    for (const roleId of removed) {
      await dispatchServerLog(
        cfg,
        'ROLE_REMOVED',
        undefined,
        '➖ Rôle Enlevé',
        `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Rôle :** <@&${roleId}>${idTag(roleId, showIds)}`,
        0xef4444,
        newRoles
      );
    }

    // Pseudo modifié
    if (newNick !== prev.nick) {
      await dispatchServerLog(
        cfg,
        'NICKNAME_UPDATE',
        undefined,
        '🏷️ Pseudo Modifié',
        `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Ancien :** ${prev.nick || '*aucun*'}\n**Nouveau :** ${newNick || '*aucun*'}`,
        0xf59e0b,
        newRoles
      );
    }

    // Timeout (communication_disabled_until)
    const wasTimedOut = !!(data as any)._previous_communication_disabled_until;
    const isTimedOut = !!(data.communication_disabled_until);
    if (isTimedOut && data.communication_disabled_until) {
      await dispatchServerLog(
        cfg,
        'MEMBER_TIMEOUT',
        undefined,
        '⏱️ Expulsion Temporaire',
        `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Jusqu'au :** <t:${Math.floor(new Date(data.communication_disabled_until).getTime() / 1000)}:F>`,
        0xf97316,
        newRoles
      );
    }

    memberCache.set(cacheKey, { roles: newRoles, nick: newNick, channelId: prev.channelId, mute: prev.mute, deaf: prev.deaf });
    return;
  }

  if (event === 'GUILD_BAN_ADD' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'MEMBER_BAN',
        undefined,
        '🔨 Membre Banni',
        `**Membre :** ${data.user?.username || data.user?.id}${idTag(data.user?.id, showIds)}`,
        0xdc2626
      );
    }
    return;
  }

  if (event === 'GUILD_BAN_REMOVE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'MEMBER_UNBAN',
        undefined,
        '🔓 Membre Débanni',
        `**Membre :** ${data.user?.username || data.user?.id}${idTag(data.user?.id, showIds)}`,
        0x22c55e
      );
    }
    return;
  }

  // ========== SERVEUR ==========
  if (event === 'GUILD_UPDATE') {
    const cfg = await getCfg(data.id);
    if (cfg) {
      await dispatchServerLog(
        cfg,
        'GUILD_UPDATE',
        undefined,
        '⚙️ Serveur Mis à Jour',
        `Le serveur **${data.name || ''}** a été modifié.`,
        0x6366f1
      );
    }
    return;
  }

  if (event === 'GUILD_SCHEDULED_EVENT_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'GUILD_SCHEDULED_EVENT_CREATE', undefined, '📅 Événement du Serveur Créé', `**Nom :** ${data.name || '—'}\n**ID :** \`${data.id}\``, 0x10b981);
    }
    return;
  }
  if (event === 'GUILD_SCHEDULED_EVENT_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'GUILD_SCHEDULED_EVENT_UPDATE', undefined, '📅 Événement du Serveur Mis à Jour', `**Nom :** ${data.name || '—'}\n**ID :** \`${data.id}\``, 0xf59e0b);
    }
    return;
  }
  if (event === 'GUILD_SCHEDULED_EVENT_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'GUILD_SCHEDULED_EVENT_DELETE', undefined, '📅 Événement du Serveur Supprimé', `**Nom :** ${data.name || '—'}\n**ID :** \`${data.id}\``, 0xef4444);
    }
    return;
  }

  if (event === 'APPLICATION_COMMAND_PERMISSIONS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'APPLICATION_COMMAND_PERMISSIONS_UPDATE', undefined, '🔑 Mise à jour des permissions de commande', `Permissions de commandes mises à jour.`, 0x6366f1);
    }
    return;
  }

  // ========== SALONS ==========
  if (event === 'CHANNEL_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'CHANNEL_CREATE', data.id, '📁 Salon Créé', `**Nom :** #${data.name || '—'}${idTag(data.id, showIds)}\n**Type :** ${data.type ?? '—'}`, 0x10b981);
    }
    return;
  }
  if (event === 'CHANNEL_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'CHANNEL_DELETE', data.id, '📁 Salon Supprimé', `**Nom :** #${data.name || '—'}${idTag(data.id, showIds)}`, 0xef4444);
    }
    return;
  }
  if (event === 'CHANNEL_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'CHANNEL_UPDATE', data.id, '📁 Salon Mis à Jour', `**Salon :** <#${data.id}>${idTag(data.id, showIds)}`, 0xf59e0b);
    }
    return;
  }

  // ========== RÔLES ==========
  if (event === 'GUILD_ROLE_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const role = data.role || data;
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'ROLE_CREATE', undefined, '🎭 Rôle Créé', `**Rôle :** ${role.name || '—'}${idTag(role.id, showIds)}`, 0x10b981);
    }
    return;
  }
  if (event === 'GUILD_ROLE_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const role = data.role || data;
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'ROLE_DELETE', undefined, '🎭 Rôle Supprimé', `**Rôle :** ${role.name || '—'}${idTag(role.id, showIds)}`, 0xef4444);
    }
    return;
  }
  if (event === 'GUILD_ROLE_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const role = data.role || data;
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'ROLE_UPDATE', undefined, '🎭 Rôle Mis à Jour', `**Rôle :** ${role.name || '—'}${idTag(role.id, showIds)}`, 0xf59e0b);
      // Réorganisation détectée via position change (approximatif)
      if (role.position !== undefined) {
        await dispatchServerLog(cfg, 'ROLE_REORDER', undefined, '🔀 Rôles Réorganisés', `Le rôle **${role.name || ''}** a changé de position.`, 0x8b5cf6);
      }
    }
    return;
  }

  // ========== EMOJIS & STICKERS ==========
  if (event === 'GUILD_EMOJIS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const current = new Set<string>((data.emojis || []).map((e: any) => String(e.id)));
      const prev = emojiCache.get(data.guild_id) || new Set<string>();
      for (const e of data.emojis || []) {
        if (!prev.has(String(e.id))) {
          await dispatchServerLog(cfg, 'EMOJI_CREATE', undefined, '😀 Émoji Créé', `**Nom :** :${e.name}:`, 0x10b981);
        }
      }
      for (const id of prev) {
        if (!current.has(id)) {
          await dispatchServerLog(cfg, 'EMOJI_DELETE', undefined, '😀 Émoji Supprimé', `Un émoji a été supprimé.`, 0xef4444);
        }
      }
      emojiCache.set(data.guild_id, current);
    }
    return;
  }

  if (event === 'GUILD_STICKERS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const current = new Set<string>((data.stickers || []).map((s: any) => String(s.id)));
      const prev = stickerCache.get(data.guild_id) || new Set<string>();
      for (const s of data.stickers || []) {
        if (!prev.has(String(s.id))) {
          await dispatchServerLog(cfg, 'STICKER_CREATE', undefined, '🏷️ Sticker Créé', `**Nom :** ${s.name}`, 0x10b981);
        }
      }
      for (const id of prev) {
        if (!current.has(id)) {
          await dispatchServerLog(cfg, 'STICKER_DELETE', undefined, '🏷️ Sticker Supprimé', `Un sticker a été supprimé.`, 0xef4444);
        }
      }
      stickerCache.set(data.guild_id, current);
    }
    return;
  }

  // ========== VOCAUX ==========
  if (event === 'VOICE_STATE_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (!cfg) return;

    const showIds = cfg.showIdsInLogs !== false;
    const userId = data.user_id || data.member?.user?.id;
    const cacheKey = `${data.guild_id}:${userId}`;
    const prev = memberCache.get(cacheKey) || { roles: data.member?.roles || [], nick: null, channelId: null, mute: false, deaf: false };
    const newChannelId = data.channel_id || null;
    const selfMute = !!(data.self_mute || data.mute);
    const selfDeaf = !!(data.self_deaf || data.deaf);

    if (!prev.channelId && newChannelId) {
      await dispatchServerLog(cfg, 'VOICE_JOIN', newChannelId, '🔊 Membre Rejoint un Vocal', `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Salon :** <#${newChannelId}>`, 0x10b981, prev.roles);
    } else if (prev.channelId && !newChannelId) {
      await dispatchServerLog(cfg, 'VOICE_LEAVE', prev.channelId, '🔇 Membre Parti d\'un Vocal', `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**Salon :** <#${prev.channelId}>`, 0xf97316, prev.roles);
    } else if (prev.channelId && newChannelId && prev.channelId !== newChannelId) {
      await dispatchServerLog(cfg, 'VOICE_MOVE', newChannelId, '↔️ Membre Déplacé', `**Membre :** <@${userId}>${idTag(userId, showIds)}\n**De :** <#${prev.channelId}>\n**Vers :** <#${newChannelId}>`, 0x6366f1, prev.roles);
    }

    if (selfMute && !prev.mute) {
      await dispatchServerLog(cfg, 'VOICE_MUTE', newChannelId || prev.channelId || undefined, '🔇 Membre Mis en Muet', `**Membre :** <@${userId}>${idTag(userId, showIds)}`, 0xf59e0b, prev.roles);
    }
    if (selfDeaf && !prev.deaf) {
      await dispatchServerLog(cfg, 'VOICE_DEAFEN', newChannelId || prev.channelId || undefined, '🔈 Membre mis en Sourdine', `**Membre :** <@${userId}>${idTag(userId, showIds)}`, 0xf59e0b, prev.roles);
    }

    memberCache.set(cacheKey, { ...prev, channelId: newChannelId, mute: selfMute, deaf: selfDeaf });
    return;
  }

  // ========== FILS ==========
  if (event === 'THREAD_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'THREAD_CREATE', data.id, '🧵 Fil Créé', `**Nom :** ${data.name || '—'}${idTag(data.id, showIds)}\n**Parent :** <#${data.parent_id}>`, 0x10b981);
    }
    return;
  }
  if (event === 'THREAD_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'THREAD_DELETE', data.id, '🧵 Fil Supprimé', `**Nom :** ${data.name || '—'}${idTag(data.id, showIds)}`, 0xef4444);
    }
    return;
  }
  if (event === 'THREAD_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(cfg, 'THREAD_UPDATE', data.id, '🧵 Fil Mis à Jour', `**Fil :** ${data.name || '—'}${idTag(data.id, showIds)}`, 0xf59e0b);
    }
    return;
  }

  // ========== WEBHOOKS ==========
  if (event === 'WEBHOOKS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      // Discord n'envoie qu'un channel_id ; on log générique
      await dispatchServerLog(cfg, 'WEBHOOK_UPDATE', data.channel_id, '🔗 Webhook Mis à Jour', `Webhooks modifiés dans <#${data.channel_id}>.`, 0x6366f1);
    }
    return;
  }

  // ========== INTÉGRATIONS ==========
  if (event === 'GUILD_INTEGRATIONS_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'INTEGRATION_UPDATE', undefined, '🔌 Intégration Mise à Jour', `Les intégrations du serveur ont été modifiées.`, 0x6366f1);
    }
    return;
  }

  // ========== INVITATIONS ==========
  if (event === 'INVITE_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const showIds = cfg.showIdsInLogs !== false;
      await dispatchServerLog(
        cfg,
        'INVITE_CREATE',
        data.channel_id,
        '📨 Invitation Créée',
        `**Code :** \`${data.code}\`\n**Salon :** <#${data.channel_id}>${idTag(data.channel_id, showIds)}\n**Par :** <@${data.inviter?.id}>`,
        0x10b981
      );
    }
    return;
  }
  if (event === 'INVITE_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'INVITE_DELETE', data.channel_id, '📨 Invitation Supprimée', `**Code :** \`${data.code}\`\n**Salon :** <#${data.channel_id}>`, 0xef4444);
    }
    return;
  }

  // ========== CONFÉRENCES (STAGE) ==========
  if (event === 'STAGE_INSTANCE_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'STAGE_CREATE', data.channel_id, '🎤 Conférence Créée', `**Sujet :** ${data.topic || '—'}\n**Salon :** <#${data.channel_id}>`, 0x10b981);
    }
    return;
  }
  if (event === 'STAGE_INSTANCE_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'STAGE_UPDATE', data.channel_id, '🎤 Conférence Mise à Jour', `**Sujet :** ${data.topic || '—'}\n**Salon :** <#${data.channel_id}>`, 0xf59e0b);
    }
    return;
  }
  if (event === 'STAGE_INSTANCE_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'STAGE_DELETE', data.channel_id, '🎤 Conférence Supprimée', `**Salon :** <#${data.channel_id}>`, 0xef4444);
    }
    return;
  }

  // ========== AUTOMOD ==========
  if (event === 'AUTO_MODERATION_RULE_CREATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'AUTOMOD_RULE_CREATE', undefined, '🛡️ Règle d\'AutoMod Créée', `**Nom :** ${data.name || '—'}`, 0x10b981);
    }
    return;
  }
  if (event === 'AUTO_MODERATION_RULE_DELETE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'AUTOMOD_RULE_DELETE', undefined, '🛡️ Règle d\'AutoMod Supprimée', `**Nom :** ${data.name || '—'}`, 0xef4444);
    }
    return;
  }
  if (event === 'AUTO_MODERATION_RULE_UPDATE' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      await dispatchServerLog(cfg, 'AUTOMOD_RULE_UPDATE', undefined, '🛡️ Règle d\'AutoMod Mise à Jour', `**Nom :** ${data.name || '—'}`, 0xf59e0b);
    }
    return;
  }
  if (event === 'AUTO_MODERATION_ACTION_EXECUTION' && data.guild_id) {
    const cfg = await getCfg(data.guild_id);
    if (cfg) {
      const actionType = data.action?.type;
      // 1 = block message, 2 = send alert, 3 = timeout
      if (actionType === 1) {
        await dispatchServerLog(cfg, 'AUTOMOD_BLOCK', data.channel_id, '🚫 AutoMod Message Bloqué', `**Utilisateur :** <@${data.user_id}>\n**Salon :** <#${data.channel_id}>\n**Règle :** ${data.rule_trigger_type ?? '—'}`, 0xdc2626);
      } else if (actionType === 2) {
        await dispatchServerLog(cfg, 'AUTOMOD_FLAG', data.channel_id, '🚩 AutoMod Message Signalé', `**Utilisateur :** <@${data.user_id}>\n**Salon :** <#${data.channel_id}>`, 0xf59e0b);
      } else if (actionType === 3) {
        await dispatchServerLog(cfg, 'AUTOMOD_TIMEOUT', data.channel_id, '⏱️ AutoMod Exclusion Temporaire', `**Utilisateur :** <@${data.user_id}>\n**Salon :** <#${data.channel_id}>`, 0xf97316);
      }
    }
    return;
  }

  // --- MESSAGES : AUTO-MOD, XP & COMMANDES ---
  if (event === 'MESSAGE_CREATE' && data.guild_id && !data.author?.bot) {
    const cfg = await prisma.guildConfig.upsert({
      where: { guildId: data.guild_id },
      update: {},
      create: { guildId: data.guild_id },
      include: { customCommands: true, roleRewards: true }
    });

    const content: string = data.content || '';
    const userId: string = data.author.id;
    const username: string = data.author.username;

    // Anti-Liens
    if (cfg.antiLinkEnabled && /(https?:\/\/|discord\.gg\/|fluxer\.gg\/)/i.test(content)) {
      await api.delete(`/channels/${data.channel_id}/messages/${data.id}`).catch(() => {});
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `🚫 <@${userId}>, les liens sont interdits sur ce serveur.`
      }).catch(() => {});
      await sendModLog(cfg.modLogChannelId, `Lien supprimé de <@${userId}> dans <#${data.channel_id}>.`);
      return;
    }

    // Anti-Spam
    if (cfg.antiSpamEnabled) {
      const key = `${data.guild_id}:${userId}`;
      const now = Date.now();
      const timestamps = (spamTracker.get(key) || []).filter((t) => now - t < 5000);
      timestamps.push(now);
      spamTracker.set(key, timestamps);
      if (timestamps.length >= 5) {
        await api.delete(`/channels/${data.channel_id}/messages/${data.id}`).catch(() => {});
        await sendModLog(cfg.modLogChannelId, `Spam détecté pour <@${userId}> dans <#${data.channel_id}>.`);
        return;
      }
    }

    // Attribution XP
    if (cfg.xpEnabled) {
      const cdKey = `${data.guild_id}:${userId}`;
      const now = Date.now();
      if (!xpCooldown.has(cdKey) || now - (xpCooldown.get(cdKey) || 0) > 30_000) {
        xpCooldown.set(cdKey, now);
        const xpGain = Math.floor((Math.random() * 10 + 15) * cfg.xpRate);
        const profile = await prisma.memberProfile.upsert({
          where: { guildId_userId: { guildId: data.guild_id, userId } },
          update: { xp: { increment: xpGain }, messages: { increment: 1 }, username },
          create: { guildId: data.guild_id, userId, username, xp: xpGain, messages: 1 }
        });

        const nextLevelXp = 5 * (profile.level ** 2) + 50 * profile.level + 100;
        if (profile.xp >= nextLevelXp) {
          const newLevel = profile.level + 1;
          await prisma.memberProfile.update({
            where: { id: profile.id },
            data: { level: newLevel }
          });

          const reward = cfg.roleRewards.find((r) => r.level === newLevel);
          if (reward) {
            await api.put(`/guilds/${data.guild_id}/members/${userId}/roles/${reward.roleId}`).catch(() => {});
          }

          const targetChannel = cfg.levelUpChannelId || data.channel_id;
          await api.post(`/channels/${targetChannel}/messages`, {
            content: `🎉 Félicitations <@${userId}>, tu atteins le **niveau ${newLevel}** !`
          }).catch(() => {});
        }
      }
    }

    // Commandes
    if (!content.startsWith(cfg.prefix)) return;
    const args = content.slice(cfg.prefix.length).trim().split(/\s+/);
    const cmd = args.shift()?.toLowerCase();
    if (!cmd) return;

    const custom = cfg.customCommands.find((c) => c.trigger.toLowerCase() === cmd);
    if (custom) {
      const reply = custom.response
        .replace(/\{user\}/g, `<@${userId}>`)
        .replace(/\{username\}/g, username);
      await api.post(`/channels/${data.channel_id}/messages`, { content: reply }).catch(() => {});
      return;
    }

    if (cmd === 'help' || cmd === 'aide') {
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: [
          `📘 **Commandes Koya pour Fluxer** (Préfixe : \`${cfg.prefix}\`)`,
          `• **Tickets** : \`ticket [sujet]\`, \`close\``,
          `• **Niveaux** : \`rank\`, \`leaderboard\``,
          `• **Économie** : \`balance\`, \`daily\`, \`work\`, \`pay @membre <montant>\``,
          `• **Modération** : \`warn @membre [raison]\`, \`kick @membre [raison]\`, \`ban @membre [raison]\``
        ].join('\n')
      });
    }

    // --- SYSTÈME DE TICKETS ---
    if (cmd === 'ticket') {
      if (!cfg.ticketEnabled) {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `❌ Le système de tickets est désactivé sur ce serveur.`
        });
        return;
      }

      const subject = args.join(' ') || 'Demande de support';
      try {
        const chRes = await api.post(`/guilds/${data.guild_id}/channels`, {
          name: `ticket-${username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || userId.slice(0, 6)}`,
          type: 0,
          parent_id: cfg.ticketCategoryId || undefined,
          topic: `Ticket de ${username} (${userId}) — ${subject}`
        });

        const createdChannel = chRes.data;
        await prisma.ticket.create({
          data: {
            guildId: data.guild_id,
            channelId: createdChannel.id,
            creatorId: userId,
            subject
          }
        });

        const supportMention = cfg.ticketSupportRoleId ? `<@&${cfg.ticketSupportRoleId}> ` : '';
        await api.post(`/channels/${createdChannel.id}/messages`, {
          content: `${supportMention}🎫 Bienvenue <@${userId}> !\n**Sujet :** ${subject}\nUn membre du staff va vous répondre. Tapez \`${cfg.prefix}close\` pour fermer ce ticket.`
        });

        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `✅ Ton ticket a été créé : <#${createdChannel.id}>`
        });
      } catch {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `❌ Impossible de créer le salon de ticket (vérifiez les permissions du bot).`
        });
      }
    }

    if (cmd === 'close') {
      const ticket = await prisma.ticket.findUnique({ where: { channelId: data.channel_id } });
      if (!ticket || ticket.status !== 'OPEN') return;

      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `🔒 Fermeture du ticket dans 3 secondes...`
      });
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'CLOSED', closedAt: new Date() }
      });
      setTimeout(() => {
        api.delete(`/channels/${data.channel_id}`).catch(() => {});
      }, 3000);
    }

    if (cmd === 'rank' || cmd === 'level') {
      const p = await prisma.memberProfile.findUnique({
        where: { guildId_userId: { guildId: data.guild_id, userId } }
      });
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `📊 **${username}** — Niveau **${p?.level ?? 0}** | **${p?.xp ?? 0} XP** | **${p?.messages ?? 0}** messages`
      });
    }

    if (cmd === 'leaderboard' || cmd === 'top') {
      const top = await prisma.memberProfile.findMany({
        where: { guildId: data.guild_id },
        orderBy: { xp: 'desc' },
        take: 10
      });
      const lines = top.map((m, i) => `**#${i + 1}** <@${m.userId}> — Niv. ${m.level} (${m.xp} XP)`);
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `🏆 **Classement XP du serveur**\n${lines.join('\n') || 'Aucune donnée.'}`
      });
    }

    if ((cmd === 'balance' || cmd === 'bal') && cfg.economyEnabled) {
      const p = await prisma.memberProfile.findUnique({
        where: { guildId_userId: { guildId: data.guild_id, userId } }
      });
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `💳 **Portefeuille de ${username}** : **${p?.balance ?? 0}** crédits`
      });
    }

    if (cmd === 'daily' && cfg.economyEnabled) {
      const p = await prisma.memberProfile.upsert({
        where: { guildId_userId: { guildId: data.guild_id, userId } },
        update: { username },
        create: { guildId: data.guild_id, userId, username }
      });
      const now = new Date();
      if (p.lastDaily && now.getTime() - p.lastDaily.getTime() < 86_400_000) {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `⏳ Tu as déjà récupéré ton \`daily\` aujourd'hui.`
        });
      } else {
        await prisma.memberProfile.update({
          where: { id: p.id },
          data: { balance: { increment: cfg.dailyAmount }, lastDaily: now }
        });
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `💰 Tu as reçu **${cfg.dailyAmount} crédits** !`
        });
      }
    }

    if (cmd === 'work' && cfg.economyEnabled) {
      const p = await prisma.memberProfile.upsert({
        where: { guildId_userId: { guildId: data.guild_id, userId } },
        update: { username },
        create: { guildId: data.guild_id, userId, username }
      });
      const now = new Date();
      if (p.lastWork && now.getTime() - p.lastWork.getTime() < 3_600_000) {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `⏳ Tu dois te reposer 1 heure entre deux sessions de travail.`
        });
      } else {
        const gain = Math.floor(Math.random() * 120) + 50;
        await prisma.memberProfile.update({
          where: { id: p.id },
          data: { balance: { increment: gain }, lastWork: now }
        });
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `🛠️ Tu as travaillé et gagné **${gain} crédits** !`
        });
      }
    }

    if (cmd === 'pay' && cfg.economyEnabled) {
      const targetId = (args[0] || '').replace(/[<@!>]/g, '');
      const amount = parseInt(args[1] || '0', 10);
      if (!targetId || isNaN(amount) || amount <= 0 || targetId === userId) {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `❌ Utilisation : \`${cfg.prefix}pay @membre <montant>\``
        });
        return;
      }
      const sender = await prisma.memberProfile.findUnique({
        where: { guildId_userId: { guildId: data.guild_id, userId } }
      });
      if (!sender || sender.balance < amount) {
        await api.post(`/channels/${data.channel_id}/messages`, { content: `❌ Solde insuffisant.` });
        return;
      }
      await prisma.$transaction([
        prisma.memberProfile.update({ where: { id: sender.id }, data: { balance: { decrement: amount } } }),
        prisma.memberProfile.upsert({
          where: { guildId_userId: { guildId: data.guild_id, userId: targetId } },
          update: { balance: { increment: amount } },
          create: { guildId: data.guild_id, userId: targetId, balance: amount }
        })
      ]);
      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `💸 <@${userId}> a transféré **${amount} crédits** à <@${targetId}> !`
      });
    }

    if (cmd === 'warn' || cmd === 'kick' || cmd === 'ban') {
      const targetId = (args[0] || '').replace(/[<@!>]/g, '');
      const reason = args.slice(1).join(' ') || 'Aucune raison spécifiée';
      if (!targetId) {
        await api.post(`/channels/${data.channel_id}/messages`, {
          content: `❌ Utilisation : \`${cfg.prefix}${cmd} @membre [raison]\``
        });
        return;
      }

      await prisma.infraction.create({
        data: { guildId: data.guild_id, targetId, moderatorId: userId, type: cmd.toUpperCase(), reason }
      });

      if (cmd === 'kick') {
        await api.delete(`/guilds/${data.guild_id}/members/${targetId}`).catch(() => {});
      } else if (cmd === 'ban') {
        await api.put(`/guilds/${data.guild_id}/bans/${targetId}`, { reason }).catch(() => {});
      }

      await api.post(`/channels/${data.channel_id}/messages`, {
        content: `⚖️ Action **${cmd.toUpperCase()}** appliquée à <@${targetId}> | Raison : *${reason}*`
      });
      await sendModLog(cfg.modLogChannelId, `**${cmd.toUpperCase()}** sur <@${targetId}> par <@${userId}> (${reason})`);
    }
  }
}


// ===================== SUIVI MULTI-PLATEFORMES =====================
const TRACK_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID || '';
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET || '';
let twitchAppToken: { token: string; expiresAt: number } | null = null;

async function postTrackEmbed(
  channelId: string,
  title: string,
  description: string,
  url?: string,
  color = 0x6366f1,
  thumbnail?: string
) {
  const embed: any = {
    title,
    description,
    color,
    timestamp: new Date().toISOString()
  };
  if (url) embed.url = url;
  if (thumbnail) embed.thumbnail = { url: thumbnail };
  await api.post(`/channels/${channelId}/messages`, { embeds: [embed] }).catch((e) => {
    console.warn('[Track] Échec envoi embed:', e?.message || e);
  });
}

async function getTwitchAppToken(): Promise<string | null> {
  if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) return null;
  if (twitchAppToken && Date.now() < twitchAppToken.expiresAt - 60_000) {
    return twitchAppToken.token;
  }
  try {
    const res = await axios.post(
      'https://id.twitch.tv/oauth2/token',
      null,
      {
        params: {
          client_id: TWITCH_CLIENT_ID,
          client_secret: TWITCH_CLIENT_SECRET,
          grant_type: 'client_credentials'
        }
      }
    );
    twitchAppToken = {
      token: res.data.access_token,
      expiresAt: Date.now() + (res.data.expires_in || 3600) * 1000
    };
    return twitchAppToken.token;
  } catch (e: any) {
    console.warn('[Track] Twitch token:', e?.message);
    return null;
  }
}

function normalizeGithubRepo(raw: string): { owner: string; repo: string } | null {
  let s = String(raw || '').trim();
  // URLs complètes
  s = s.replace(/^https?:\/\/(www\.)?github\.com\//i, '');
  s = s.replace(/\.git$/i, '');
  // enlever tree/blob/branch etc.
  const parts = s.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const owner = parts[0];
  // si path contient tree|blob|commits, le repo est le 2e segment
  const repo = parts[1];
  if (!owner || !repo || owner === 'tree' || repo === 'tree') return null;
  return { owner, repo };
}

async function checkGithub(source: any) {
  const parsed = normalizeGithubRepo(source.identifier);
  if (!parsed) {
    console.warn(`[Track] GitHub identifiant invalide: ${source.identifier}`);
    return null;
  }
  const { owner, repo } = parsed;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'koya-fluxer-bot'
  };
  if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`;

  const opts = (source.options || {}) as any;
  // commits activés par défaut sauf si explicitement false
  const watchCommits = opts.commits !== false;
  const watchReleases = opts.releases !== false;
  const state = (source.lastState || {}) as any;
  const notifications: Array<{ title: string; description: string; url?: string; color: number }> = [];

  // Releases
  if (watchReleases) {
    try {
      const { data } = await axios.get(`https://api.github.com/repos/${owner}/${repo}/releases?per_page=5`, {
        headers,
        timeout: 12000
      });
      const latest = Array.isArray(data) ? data[0] : null;
      if (latest && latest.id && String(latest.id) !== String(state.lastReleaseId)) {
        if (state.lastReleaseId) {
          notifications.push({
            title: `🐙 Nouvelle release — ${owner}/${repo}`,
            description: `**${latest.name || latest.tag_name}**\n${(latest.body || '').slice(0, 400)}`,
            url: latest.html_url,
            color: 0x238636
          });
        }
        state.lastReleaseId = latest.id;
      }
    } catch (e: any) {
      console.warn(
        `[Track] GitHub releases ${owner}/${repo}:`,
        e?.response?.status,
        e?.response?.data?.message || e?.message
      );
    }
  }

  // Commits (jusqu'à 10 nouveaux depuis le dernier SHA connu)
  if (watchCommits) {
    try {
      const { data } = await axios.get(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=10`, {
        headers,
        timeout: 12000
      });
      const list = Array.isArray(data) ? data : [];
      if (list.length > 0) {
        const newestSha = list[0]?.sha;
        if (!state.lastCommitSha) {
          // Premier passage : on mémorise sans notifier (évite le spam)
          state.lastCommitSha = newestSha;
          console.log(`[Track] GitHub ${owner}/${repo}: baseline commit ${String(newestSha).slice(0, 7)}`);
        } else if (newestSha && newestSha !== state.lastCommitSha) {
          const newOnes: any[] = [];
          for (const c of list) {
            if (c.sha === state.lastCommitSha) break;
            newOnes.push(c);
          }
          // du plus ancien au plus récent
          for (const c of newOnes.reverse()) {
            const msg = c.commit?.message?.split('\n')[0] || String(c.sha).slice(0, 7);
            const author = c.commit?.author?.name || c.author?.login || '—';
            notifications.push({
              title: `📝 Nouveau commit — ${owner}/${repo}`,
              description: `**${msg}**\npar ${author}\n\`${String(c.sha).slice(0, 7)}\``,
              url: c.html_url,
              color: 0x1f6feb
            });
          }
          state.lastCommitSha = newestSha;
        }
      }
    } catch (e: any) {
      console.warn(
        `[Track] GitHub commits ${owner}/${repo}:`,
        e?.response?.status,
        e?.response?.data?.message || e?.message
      );
    }
  }

  return { state, notifications };
}

async function checkYoutube(source: any) {
  const id = String(source.identifier).trim();
  // Supporte channel_id (UC...) ou @handle via RSS
  let feedUrl = '';
  if (id.startsWith('UC')) {
    feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`;
  } else {
    // Essai handle -> page channel RSS alternatif
    feedUrl = `https://www.youtube.com/feeds/videos.xml?user=${encodeURIComponent(id)}`;
  }

  const state = (source.lastState || {}) as any;
  const notifications: Array<{ title: string; description: string; url?: string; color: number; thumbnail?: string }> = [];

  try {
    const { data: xml } = await axios.get(feedUrl, {
      timeout: 12000,
      headers: { 'User-Agent': 'koya-fluxer-bot' },
      responseType: 'text'
    });
    // Parse minimal RSS
    const entryMatch = String(xml).match(/<entry>([\s\S]*?)<\/entry>/);
    if (entryMatch) {
      const entry = entryMatch[1];
      const videoId = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
      const title = (entry.match(/<title>([^<]+)<\/title>/) || [])[1] || 'Nouvelle vidéo';
      const link = (entry.match(/<link\s+rel="alternate"\s+href="([^"]+)"/) || entry.match(/<link href="([^"]+)"/) || [])[1]
        || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : undefined);
      const author = (entry.match(/<name>([^<]+)<\/name>/) || [])[1] || source.displayName || id;

      if (videoId && videoId !== state.lastVideoId) {
        if (state.lastVideoId) {
          notifications.push({
            title: `▶️ Nouvelle vidéo YouTube`,
            description: `**${title}**\npar **${author}**`,
            url: link,
            color: 0xff0000,
            thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : undefined
          });
        }
        state.lastVideoId = videoId;
      }
    }
  } catch (e: any) {
    // Si user feed échoue et ce n'est pas un UC, on ne spamme pas
    console.warn(`[Track] YouTube ${id}:`, e?.message);
  }

  return { state, notifications };
}

async function checkTwitch(source: any) {
  const login = String(source.identifier).toLowerCase();
  const token = await getTwitchAppToken();
  if (!token) {
    return null; // pas de credentials
  }
  const state = (source.lastState || {}) as any;
  const notifications: Array<{ title: string; description: string; url?: string; color: number; thumbnail?: string }> = [];

  try {
    const { data } = await axios.get('https://api.twitch.tv/helix/streams', {
      params: { user_login: login },
      headers: {
        'Client-ID': TWITCH_CLIENT_ID,
        Authorization: `Bearer ${token}`
      },
      timeout: 10000
    });
    const stream = data?.data?.[0];
    const isLive = !!stream;
    if (isLive && !state.wasLive) {
      notifications.push({
        title: `🟣 ${source.displayName || login} est en live sur Twitch !`,
        description: `**${stream.title || 'Live'}**\nJeu : ${stream.game_name || '—'}\n👥 ${stream.viewer_count ?? '?'} viewers`,
        url: `https://twitch.tv/${login}`,
        color: 0x9146ff,
        thumbnail: stream.thumbnail_url
          ? String(stream.thumbnail_url).replace('{width}', '440').replace('{height}', '248')
          : undefined
      });
    }
    state.wasLive = isLive;
    if (stream?.id) state.lastStreamId = stream.id;
  } catch (e: any) {
    console.warn(`[Track] Twitch ${login}:`, e?.message);
  }

  return { state, notifications };
}

async function checkKick(source: any) {
  const slug = String(source.identifier).toLowerCase();
  const state = (source.lastState || {}) as any;
  const notifications: Array<{ title: string; description: string; url?: string; color: number; thumbnail?: string }> = [];

  try {
    const { data } = await axios.get(`https://kick.com/api/v2/channels/${encodeURIComponent(slug)}`, {
      timeout: 12000,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; koya-fluxer-bot/1.0)'
      }
    });
    const isLive = !!(data?.livestream);
    const title = data?.livestream?.session_title || data?.user?.username || slug;
    const viewers = data?.livestream?.viewer_count;
    const thumb = data?.livestream?.thumbnail?.url || data?.user?.profile_pic;

    if (isLive && !state.wasLive) {
      notifications.push({
        title: `🟢 ${source.displayName || data?.user?.username || slug} est en live sur Kick !`,
        description: `**${title}**\n👥 ${viewers ?? '?'} viewers`,
        url: `https://kick.com/${slug}`,
        color: 0x53fc18,
        thumbnail: thumb
      });
    }
    state.wasLive = isLive;
  } catch (e: any) {
    console.warn(`[Track] Kick ${slug}:`, e?.message);
  }

  return { state, notifications };
}

async function checkTiktok(source: any) {
  // TikTok n'a pas d'API publique stable. On utilise un endpoint non officiel
  // et on échoue silencieusement si bloqué.
  const user = String(source.identifier).replace(/^@/, '');
  const state = (source.lastState || {}) as any;
  const notifications: Array<{ title: string; description: string; url?: string; color: number }> = [];

  try {
    // Approche légère via page utilisateur (peut casser)
    const { data: html } = await axios.get(`https://www.tiktok.com/@${encodeURIComponent(user)}`, {
      timeout: 12000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html'
      },
      responseType: 'text',
      maxRedirects: 5
    });

    // Cherche un video id récent dans le HTML / JSON embarqué
    const match =
      String(html).match(/"id":"(\d{15,})"/) ||
      String(html).match(/video\/(\d{15,})/);
    const videoId = match?.[1];
    if (videoId && videoId !== state.lastVideoId) {
      if (state.lastVideoId) {
        notifications.push({
          title: `🎵 Nouvelle vidéo TikTok`,
          description: `**@${user}** a posté une nouvelle vidéo`,
          url: `https://www.tiktok.com/@${user}/video/${videoId}`,
          color: 0x000000
        });
      }
      state.lastVideoId = videoId;
    }
  } catch (e: any) {
    console.warn(`[Track] TikTok @${user}:`, e?.message);
  }

  return { state, notifications };
}

async function processTrackedSource(source: any) {
  let result: { state: any; notifications: any[] } | null = null;
  switch (source.platform) {
    case 'GITHUB':
      result = await checkGithub(source);
      break;
    case 'YOUTUBE':
      result = await checkYoutube(source);
      break;
    case 'TWITCH':
      result = await checkTwitch(source);
      break;
    case 'KICK':
      result = await checkKick(source);
      break;
    case 'TIKTOK':
      result = await checkTiktok(source);
      break;
    default:
      return;
  }
  if (!result) return;

  for (const n of result.notifications) {
    await postTrackEmbed(source.channelId, n.title, n.description, n.url, n.color, n.thumbnail);
  }

  await prisma.trackedSource
    .update({
      where: { id: source.id },
      data: {
        lastState: result.state,
        lastCheckedAt: new Date()
      }
    })
    .catch(() => {});
}

async function runTrackers() {
  try {
    const sources = await prisma.trackedSource.findMany({ where: { enabled: true } });
    for (const source of sources) {
      try {
        await processTrackedSource(source);
      } catch (e: any) {
        console.warn(`[Track] Erreur source ${source.id}:`, e?.message);
      }
      // petit délai entre sources pour éviter le rate-limit
      await new Promise((r) => setTimeout(r, 800));
    }
  } catch (e: any) {
    console.warn('[Track] runTrackers:', e?.message);
  }
}

function startTrackers() {
  console.log('[Track] Démarrage du suivi multi-plateformes (intervalle 3 min)');
  // Premier passage après 20s (laisse le bot se connecter)
  setTimeout(() => {
    runTrackers();
    setInterval(runTrackers, TRACK_INTERVAL_MS);
  }, 20_000);
}


connectGateway();
startTrackers();
