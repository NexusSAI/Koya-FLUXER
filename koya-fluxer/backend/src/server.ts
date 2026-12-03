import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const FLUXER_API = process.env.FLUXER_API_URL || 'https://fluxer.s3r.space/api/v1';
const BOT_TOKEN = process.env.FLUXER_BOT_TOKEN || '';

const botApi = axios.create({
  baseURL: FLUXER_API,
  headers: { Authorization: `Bot ${BOT_TOKEN}` }
});

interface AuthRequest extends Request {
  auth?: {
    user: any;
    guilds: any[];
  };
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token manquant' });
  try {
    req.auth = jwt.verify(token, JWT_SECRET) as any;
    next();
  } catch {
    res.status(401).json({ error: 'Session expirée ou invalide' });
  }
}

function hasGuildAdminPerm(guild: any): boolean {
  if (!guild) return false;
  if (guild.owner) return true;
  try {
    const perms = BigInt(guild.permissions || 0);
    const ADMINISTRATOR = BigInt(0x8);
    const MANAGE_GUILD = BigInt(0x20);
    return (perms & ADMINISTRATOR) !== BigInt(0) || (perms & MANAGE_GUILD) !== BigInt(0);
  } catch {
    return false;
  }
}

function requireGuildAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const { guildId } = req.params;
  const guild = req.auth?.guilds?.find((g: any) => g.id === guildId);
  if (!hasGuildAdminPerm(guild)) {
    return res.status(403).json({ error: 'Permissions administrateur requises sur ce serveur' });
  }
  next();
}

const configIncludes = {
  customCommands: true,
  roleRewards: { orderBy: { level: 'asc' as const } },
  infractions: { take: 25, orderBy: { createdAt: 'desc' as const } },
  tickets: { take: 30, orderBy: { createdAt: 'desc' as const } },
  embeds: { orderBy: { id: 'desc' as const } },
  reactionRoles: { orderBy: { id: 'desc' as const } },
  trackedSources: { orderBy: { createdAt: 'desc' as const } }
};

// Config publique OAuth2
app.get('/api/auth/config', (_req, res) => {
  res.json({
    clientId: process.env.FLUXER_CLIENT_ID || '',
    redirectUri: process.env.OAUTH_REDIRECT_URI || '',
    fluxerBaseUrl: FLUXER_API.replace(/\/api\/v1$/, '')
  });
});

// Échange code OAuth2 -> Session JWT
app.post('/api/auth/callback', async (req, res) => {
  try {
    const { code } = req.body;
    const params = new URLSearchParams({
      client_id: process.env.FLUXER_CLIENT_ID || '',
      client_secret: process.env.FLUXER_CLIENT_SECRET || '',
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.OAUTH_REDIRECT_URI || ''
    });

    const tokenRes = await axios.post(`${FLUXER_API}/oauth2/token`, params.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const accessToken = tokenRes.data.access_token;
    const [userRes, guildsRes] = await Promise.all([
      axios.get(`${FLUXER_API}/users/@me`, { headers: { Authorization: `Bearer ${accessToken}` } }),
      axios.get(`${FLUXER_API}/users/@me/guilds`, { headers: { Authorization: `Bearer ${accessToken}` } })
    ]);

    const guildsWithFlags = (guildsRes.data || []).map((g: any) => ({
      ...g,
      isAdmin: hasGuildAdminPerm(g)
    }));

    const token = jwt.sign(
      { user: userRes.data, guilds: guildsWithFlags },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user: userRes.data, guilds: guildsWithFlags });
  } catch (err: any) {
    console.error('[OAuth2 Error]', err?.response?.data || err.message);
    res.status(400).json({ error: 'Échec authentification OAuth2 Fluxer' });
  }
});

// --- ESPACE UTILISATEUR ---
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json(req.auth);
});

app.get('/api/users/me/profiles', requireAuth, async (req: AuthRequest, res) => {
  const userId = req.auth!.user.id;
  const profiles = await prisma.memberProfile.findMany({ where: { userId } });
  res.json(profiles);
});

app.post('/api/users/me/guilds/:guildId/daily', requireAuth, async (req: AuthRequest, res) => {
  const userId = req.auth!.user.id;
  const username = req.auth!.user.username;
  const { guildId } = req.params;

  const cfg = await prisma.guildConfig.upsert({
    where: { guildId },
    update: {},
    create: { guildId }
  });

  if (!cfg.economyEnabled) {
    return res.status(400).json({ error: 'Économie désactivée sur ce serveur' });
  }

  const p = await prisma.memberProfile.upsert({
    where: { guildId_userId: { guildId, userId } },
    update: { username },
    create: { guildId, userId, username }
  });

  const now = new Date();
  if (p.lastDaily && now.getTime() - p.lastDaily.getTime() < 86_400_000) {
    return res.status(429).json({ error: 'Récompense quotidienne déjà réclamée aujourd’hui' });
  }

  const updated = await prisma.memberProfile.update({
    where: { id: p.id },
    data: { balance: { increment: cfg.dailyAmount }, lastDaily: now }
  });

  res.json({ profile: updated, gained: cfg.dailyAmount });
});

app.get('/api/guilds/:guildId/leaderboard', async (req, res) => {
  const top = await prisma.memberProfile.findMany({
    where: { guildId: req.params.guildId },
    orderBy: [{ xp: 'desc' }],
    take: 50
  });
  res.json(top);
});

// --- ESPACE ADMINISTRATEUR ---
app.get('/api/admin/guilds/:guildId/channels-and-roles', requireAuth, requireGuildAdmin, async (req, res) => {
  const { guildId } = req.params;
  try {
    const [channelsRes, rolesRes] = await Promise.all([
      botApi.get(`/guilds/${guildId}/channels`).catch(() => ({ data: [] })),
      botApi.get(`/guilds/${guildId}/roles`).catch(() => ({ data: [] }))
    ]);

    const channels = Array.isArray(channelsRes.data) ? channelsRes.data : [];
    const roles = Array.isArray(rolesRes.data) ? rolesRes.data : [];

    res.json({ channels, roles });
  } catch (err: any) {
    console.error('[Channels/Roles Error]', err?.response?.data || err.message);
    res.json({ channels: [], roles: [] });
  }
});

app.get('/api/admin/guilds/:guildId/config', requireAuth, requireGuildAdmin, async (req, res) => {
  const config = await prisma.guildConfig.upsert({
    where: { guildId: req.params.guildId },
    update: {},
    create: { guildId: req.params.guildId },
    include: configIncludes
  });
  res.json(config);
});

app.patch('/api/admin/guilds/:guildId/config', requireAuth, requireGuildAdmin, async (req, res) => {
  const allowedFields = [
    'prefix', 'language',
    'welcomeEnabled', 'welcomeChannelId', 'welcomeMessage',
    'goodbyeEnabled', 'goodbyeChannelId', 'goodbyeMessage', 'autoRoleIds',
    'modLogChannelId', 'antiSpamEnabled', 'antiLinkEnabled',
    'serverLogChannelId', 'perEventChannels', 'channelSpecificLogs', 'logEvents',
    'ignoredChannels', 'ignoredRoles', 'showPreviousRoles', 'showIdsInLogs',
    'ticketEnabled', 'ticketCategoryId', 'ticketSupportRoleId',
    'ticketPanelChannelId', 'ticketPanelTitle', 'ticketPanelDescription',
    'xpEnabled', 'xpRate', 'levelUpChannelId',
    'economyEnabled', 'dailyAmount'
  ];

  const data: Record<string, any> = {};
  for (const key of allowedFields) {
    if (key in req.body) data[key] = req.body[key];
  }

  const updated = await prisma.guildConfig.update({
    where: { guildId: req.params.guildId },
    data,
    include: configIncludes
  });
  res.json(updated);
});

// Commandes personnalisées
app.post('/api/admin/guilds/:guildId/commands', requireAuth, requireGuildAdmin, async (req, res) => {
  const { trigger, response } = req.body;
  if (!trigger || !response) return res.status(400).json({ error: 'Trigger et réponse requis' });
  const cmd = await prisma.customCommand.upsert({
    where: { guildId_trigger: { guildId: req.params.guildId, trigger: trigger.toLowerCase() } },
    update: { response },
    create: { guildId: req.params.guildId, trigger: trigger.toLowerCase(), response }
  });
  res.json(cmd);
});

app.delete('/api/admin/guilds/:guildId/commands/:id', requireAuth, requireGuildAdmin, async (req, res) => {
  await prisma.customCommand.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Messages Embed (sauvegarde + envoi via le bot)
app.post('/api/admin/guilds/:guildId/embeds', requireAuth, requireGuildAdmin, async (req, res) => {
  const { name, channelId, title, description, color, footer, imageUrl, sendNow } = req.body;
  if (!channelId || (!title && !description)) {
    return res.status(400).json({ error: 'Salon cible et titre/description requis' });
  }

  const hexColor = parseInt((color || '#6366f1').replace('#', ''), 16) || 0x6366f1;
  let sentAt: Date | null = null;

  if (sendNow) {
    try {
      await botApi.post(`/channels/${channelId}/messages`, {
        embeds: [
          {
            title: title || undefined,
            description: description || undefined,
            color: hexColor,
            footer: footer ? { text: footer } : undefined,
            image: imageUrl ? { url: imageUrl } : undefined,
            timestamp: new Date().toISOString()
          }
        ]
      });
      sentAt = new Date();
    } catch (err: any) {
      return res.status(400).json({
        error: err?.response?.data?.message || 'Impossible d’envoyer l’embed dans ce salon'
      });
    }
  }

  const embed = await prisma.embedTemplate.create({
    data: {
      guildId: req.params.guildId,
      name: name || title || 'Embed sans nom',
      channelId,
      title: title || null,
      description: description || null,
      color: color || '#6366f1',
      footer: footer || null,
      imageUrl: imageUrl || null,
      sentAt
    }
  });

  res.json(embed);
});

app.delete('/api/admin/guilds/:guildId/embeds/:id', requireAuth, requireGuildAdmin, async (req, res) => {
  await prisma.embedTemplate.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Rôles Réaction
app.post('/api/admin/guilds/:guildId/reaction-roles', requireAuth, requireGuildAdmin, async (req, res) => {
  const { channelId, messageId, emoji, roleId } = req.body;
  if (!channelId || !messageId || !emoji || !roleId) {
    return res.status(400).json({ error: 'Salon, ID message, emoji et ID rôle requis' });
  }

  const rr = await prisma.reactionRole.upsert({
    where: { messageId_emoji: { messageId, emoji } },
    update: { channelId, roleId },
    create: { guildId: req.params.guildId, channelId, messageId, emoji, roleId }
  });

  await botApi
    .put(`/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`)
    .catch(() => {});

  res.json(rr);
});

app.delete('/api/admin/guilds/:guildId/reaction-roles/:id', requireAuth, requireGuildAdmin, async (req, res) => {
  await prisma.reactionRole.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Panneau Ticket (publication dans le salon configuré)
app.post('/api/admin/guilds/:guildId/tickets/panel', requireAuth, requireGuildAdmin, async (req, res) => {
  const cfg = await prisma.guildConfig.findUnique({ where: { guildId: req.params.guildId } });
  if (!cfg?.ticketPanelChannelId) {
    return res.status(400).json({ error: 'Sélectionnez d’abord le salon du panneau de tickets' });
  }

  try {
    await botApi.post(`/channels/${cfg.ticketPanelChannelId}/messages`, {
      embeds: [
        {
          title: `🎫 ${cfg.ticketPanelTitle}`,
          description: `${cfg.ticketPanelDescription}\n\nCommande rapide : \`${cfg.prefix}ticket [sujet]\``,
          color: 0x6366f1
        }
      ]
    });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.response?.data?.message || 'Échec envoi panneau ticket' });
  }
});

// Fermer un ticket depuis le dashboard
app.post('/api/admin/guilds/:guildId/tickets/:ticketId/close', requireAuth, requireGuildAdmin, async (req, res) => {
  const ticket = await prisma.ticket.findUnique({ where: { id: req.params.ticketId } });
  if (!ticket) return res.status(404).json({ error: 'Ticket introuvable' });

  await botApi.delete(`/channels/${ticket.channelId}`).catch(() => {});
  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: { status: 'CLOSED', closedAt: new Date() }
  });
  res.json(updated);
});


// ========== SUIVI (GitHub / YouTube / Twitch / Kick / TikTok) ==========
const VALID_PLATFORMS = ['GITHUB', 'YOUTUBE', 'TWITCH', 'KICK', 'TIKTOK'] as const;

app.get('/api/admin/guilds/:guildId/tracked', requireAuth, requireGuildAdmin, async (req, res) => {
  const list = await prisma.trackedSource.findMany({
    where: { guildId: req.params.guildId },
    orderBy: { createdAt: 'desc' }
  });
  res.json(list);
});

app.post('/api/admin/guilds/:guildId/tracked', requireAuth, requireGuildAdmin, async (req, res) => {
  const { platform, identifier, channelId, displayName, options, enabled } = req.body;
  if (!platform || !identifier || !channelId) {
    return res.status(400).json({ error: 'platform, identifier et channelId sont requis' });
  }
  const p = String(platform).toUpperCase();
  if (!VALID_PLATFORMS.includes(p as any)) {
    return res.status(400).json({ error: `Plateforme invalide. Valeurs : ${VALID_PLATFORMS.join(', ')}` });
  }

  let cleanId = String(identifier).trim().replace(/^@/, '');
  // Normalise les URLs GitHub collées depuis le navigateur
  if (String(platform).toUpperCase() === 'GITHUB') {
    cleanId = cleanId
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '');
    const parts = cleanId.split('/').filter(Boolean);
    if (parts.length >= 2) cleanId = `${parts[0]}/${parts[1]}`;
  }
  try {
    const created = await prisma.trackedSource.create({
      data: {
        guildId: req.params.guildId,
        platform: p,
        identifier: cleanId,
        channelId: String(channelId),
        displayName: displayName ? String(displayName) : null,
        options: options || {},
        enabled: enabled !== false
      }
    });
    res.json(created);
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({ error: 'Cette source est déjà suivie sur ce serveur' });
    }
    throw err;
  }
});

app.patch('/api/admin/guilds/:guildId/tracked/:id', requireAuth, requireGuildAdmin, async (req, res) => {
  const { channelId, displayName, options, enabled } = req.body;
  const data: Record<string, any> = {};
  if (channelId !== undefined) data.channelId = String(channelId);
  if (displayName !== undefined) data.displayName = displayName ? String(displayName) : null;
  if (options !== undefined) data.options = options;
  if (enabled !== undefined) data.enabled = Boolean(enabled);

  const updated = await prisma.trackedSource.update({
    where: { id: req.params.id },
    data
  });
  res.json(updated);
});

app.delete('/api/admin/guilds/:guildId/tracked/:id', requireAuth, requireGuildAdmin, async (req, res) => {
  await prisma.trackedSource.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`[Backend] API Koya démarrée sur le port ${port}`));