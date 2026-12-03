import React, { useEffect, useState } from 'react';
import {
  Shield, Trophy, Coins, Sparkles, Settings, Users,
  LogOut, Plus, Trash2, CheckCircle2, Terminal,
  FileText, Ticket, LayoutTemplate, SmilePlus, Send, Radio
} from 'lucide-react';

const LOG_EVENT_CATALOG = [
  // Messages
  { key: 'MESSAGE_DELETE', label: 'Message Supprimé', group: 'Événements de Messages' },
  { key: 'MESSAGE_UPDATE', label: 'Message Modifié', group: 'Événements de Messages' },
  { key: 'MESSAGE_DELETE_BULK', label: 'Plusieurs Messages Supprimés', group: 'Événements de Messages' },
  { key: 'MESSAGE_PIN', label: 'Message Épinglé', group: 'Événements de Messages' },
  { key: 'MESSAGE_UNPIN', label: 'Message Désépinglé', group: 'Événements de Messages' },
  // Membres
  { key: 'MEMBER_JOIN', label: 'Membre Rejoint', group: 'Événements de Membres' },
  { key: 'MEMBER_LEAVE', label: 'Membre Parti', group: 'Événements de Membres' },
  { key: 'ROLE_GIVEN', label: 'Rôle Donné', group: 'Événements de Membres' },
  { key: 'ROLE_REMOVED', label: 'Rôle Enlevé', group: 'Événements de Membres' },
  { key: 'NICKNAME_UPDATE', label: 'Pseudo Modifié', group: 'Événements de Membres' },
  { key: 'MEMBER_BAN', label: 'Membre Banni', group: 'Événements de Membres' },
  { key: 'MEMBER_UNBAN', label: 'Membre Débanni', group: 'Événements de Membres' },
  { key: 'MEMBER_KICK', label: 'Membre Expulsé', group: 'Événements de Membres' },
  { key: 'MEMBER_TIMEOUT', label: 'Expulsion Temporaire', group: 'Événements de Membres' },
  // Serveur
  { key: 'GUILD_UPDATE', label: 'Serveur Mis à Jour', group: 'Événements de Serveur' },
  { key: 'GUILD_SCHEDULED_EVENT_CREATE', label: 'Événement du Serveur Créé', group: 'Événements de Serveur' },
  { key: 'GUILD_SCHEDULED_EVENT_UPDATE', label: 'Événement du Serveur Mis à Jour', group: 'Événements de Serveur' },
  { key: 'GUILD_SCHEDULED_EVENT_DELETE', label: 'Événement du Serveur Supprimé', group: 'Événements de Serveur' },
  { key: 'APPLICATION_COMMAND_PERMISSIONS_UPDATE', label: 'Mise à jour des permissions de commande', group: 'Événements de Serveur' },
  // Salons
  { key: 'CHANNEL_CREATE', label: 'Salon Créé', group: 'Événements de Salons' },
  { key: 'CHANNEL_DELETE', label: 'Salon Supprimé', group: 'Événements de Salons' },
  { key: 'CHANNEL_UPDATE', label: 'Salon Mis à Jour', group: 'Événements de Salons' },
  { key: 'CHANNEL_OVERWRITE_CREATE', label: 'Permission du Salon Créée', group: 'Événements de Salons' },
  { key: 'CHANNEL_OVERWRITE_UPDATE', label: 'Permission du Salon Mise à Jour', group: 'Événements de Salons' },
  { key: 'CHANNEL_OVERWRITE_DELETE', label: 'Permission du Salon Supprimée', group: 'Événements de Salons' },
  // Rôles
  { key: 'ROLE_CREATE', label: 'Rôle Créé', group: 'Événements de Rôles' },
  { key: 'ROLE_DELETE', label: 'Rôle Supprimé', group: 'Événements de Rôles' },
  { key: 'ROLE_UPDATE', label: 'Rôle Mis à Jour', group: 'Événements de Rôles' },
  { key: 'ROLE_REORDER', label: 'Rôles Réorganisés', group: 'Événements de Rôles' },
  // Emojis & Stickers
  { key: 'EMOJI_CREATE', label: 'Émoji Créé', group: "Événements d'Emojis et Stickers" },
  { key: 'EMOJI_DELETE', label: 'Émoji Supprimé', group: "Événements d'Emojis et Stickers" },
  { key: 'EMOJI_UPDATE', label: 'Émoji Mis à Jour', group: "Événements d'Emojis et Stickers" },
  { key: 'STICKER_CREATE', label: 'Sticker Créé', group: "Événements d'Emojis et Stickers" },
  { key: 'STICKER_DELETE', label: 'Sticker Supprimé', group: "Événements d'Emojis et Stickers" },
  { key: 'STICKER_UPDATE', label: 'Sticker Mis à Jour', group: "Événements d'Emojis et Stickers" },
  // Vocaux
  { key: 'VOICE_JOIN', label: 'Membre Rejoint un Vocal', group: 'Événements de Salons Vocaux' },
  { key: 'VOICE_LEAVE', label: 'Membre Parti d\'un Vocal', group: 'Événements de Salons Vocaux' },
  { key: 'VOICE_MOVE', label: 'Membre Déplacé', group: 'Événements de Salons Vocaux' },
  { key: 'VOICE_DISCONNECT', label: 'Membre Déconnecté', group: 'Événements de Salons Vocaux' },
  { key: 'VOICE_MUTE', label: 'Membre Mis en Muet', group: 'Événements de Salons Vocaux' },
  { key: 'VOICE_DEAFEN', label: 'Membre mis en Sourdine', group: 'Événements de Salons Vocaux' },
  // Fils
  { key: 'THREAD_CREATE', label: 'Fil Créé', group: 'Événements de Fils' },
  { key: 'THREAD_DELETE', label: 'Fil Supprimé', group: 'Événements de Fils' },
  { key: 'THREAD_UPDATE', label: 'Fil Mis à Jour', group: 'Événements de Fils' },
  // Webhooks
  { key: 'WEBHOOK_CREATE', label: 'Webhook Créé', group: 'Événements de Webhook' },
  { key: 'WEBHOOK_UPDATE', label: 'Webhook Mis à Jour', group: 'Événements de Webhook' },
  { key: 'WEBHOOK_DELETE', label: 'Webhook Supprimé', group: 'Événements de Webhook' },
  // Intégrations
  { key: 'INTEGRATION_CREATE', label: 'Intégration Créée', group: "Événements d'Intégration" },
  { key: 'INTEGRATION_UPDATE', label: 'Intégration Mise à Jour', group: "Événements d'Intégration" },
  { key: 'INTEGRATION_DELETE', label: 'Intégration Supprimée', group: "Événements d'Intégration" },
  // Invitations
  { key: 'INVITE_CREATE', label: 'Invitation Créée', group: "Événements d'Invitation" },
  { key: 'INVITE_UPDATE', label: 'Invitation Mise à Jour', group: "Événements d'Invitation" },
  { key: 'INVITE_DELETE', label: 'Invitation Supprimée', group: "Événements d'Invitation" },
  // Conférences (Stage)
  { key: 'STAGE_CREATE', label: 'Conférence Créée', group: 'Événements de Conférences' },
  { key: 'STAGE_UPDATE', label: 'Conférence Mise à Jour', group: 'Événements de Conférences' },
  { key: 'STAGE_DELETE', label: 'Conférence Supprimée', group: 'Événements de Conférences' },
  // AutoMod
  { key: 'AUTOMOD_RULE_CREATE', label: "Règle d'AutoMod Créée", group: "Événements de l'AutoMod" },
  { key: 'AUTOMOD_RULE_DELETE', label: "Règle d'AutoMod Supprimée", group: "Événements de l'AutoMod" },
  { key: 'AUTOMOD_RULE_UPDATE', label: "Règle d'AutoMod Mise à Jour", group: "Événements de l'AutoMod" },
  { key: 'AUTOMOD_BLOCK', label: 'AutoMod Message Bloqué', group: "Événements de l'AutoMod" },
  { key: 'AUTOMOD_FLAG', label: 'AutoMod Message Signalé', group: "Événements de l'AutoMod" },
  { key: 'AUTOMOD_TIMEOUT', label: 'AutoMod Exclusion Temporaire', group: "Événements de l'AutoMod" }
];

function ChannelSelect({
  channels,
  value,
  onChange,
  onBlurValue,
  placeholder = 'Sélectionner un salon...',
  categoriesOnly = false,
  className = ''
}: {
  channels: any[];
  value: string;
  onChange: (val: string) => void;
  onBlurValue?: (val: string) => void;
  placeholder?: string;
  categoriesOnly?: boolean;
  className?: string;
}) {
  const filtered = channels.filter((c) =>
    categoriesOnly ? c.type === 4 : c.type !== 4
  );
  const existsInList = !value || filtered.some((c) => String(c.id) === String(value));

  return (
    <select
      value={value || ''}
      onChange={(e) => {
        onChange(e.target.value);
        onBlurValue?.(e.target.value);
      }}
      className={`bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 ${className}`}
    >
      <option value="">{placeholder}</option>
      {!existsInList && value && (
        <option value={value}>Salon ID : {value}</option>
      )}
      {filtered.map((ch) => (
        <option key={ch.id} value={ch.id}>
          {categoriesOnly ? `📁 ${ch.name}` : `#${ch.name}`}
        </option>
      ))}
    </select>
  );
}

function RoleSelect({
  roles,
  value,
  onChange,
  onBlurValue,
  placeholder = 'Sélectionner un rôle...',
  className = ''
}: {
  roles: any[];
  value: string;
  onChange: (val: string) => void;
  onBlurValue?: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const existsInList = !value || roles.some((r) => String(r.id) === String(value));

  return (
    <select
      value={value || ''}
      onChange={(e) => {
        onChange(e.target.value);
        onBlurValue?.(e.target.value);
      }}
      className={`bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 ${className}`}
    >
      <option value="">{placeholder}</option>
      {!existsInList && value && (
        <option value={value}>Rôle ID : {value}</option>
      )}
      {roles.map((role) => (
        <option key={role.id} value={role.id}>
          @{role.name}
        </option>
      ))}
    </select>
  );
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('koya_token'));
  const [user, setUser] = useState<any>(null);
  const [guilds, setGuilds] = useState<any[]>([]);
  const [activeGuildId, setActiveGuildId] = useState<string>('');
  const [space, setSpace] = useState<'user' | 'admin'>('user');
  const [adminSection, setAdminSection] = useState<
    | 'general'
    | 'welcome'
    | 'logs'
    | 'tickets'
    | 'embeds'
    | 'reaction-roles'
    | 'levels'
    | 'economy'
    | 'moderation'
    | 'commands'
    | 'tracking'
  >('general');

  const [oauthCfg, setOauthCfg] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [guildConfig, setGuildConfig] = useState<any>(null);
  const [guildMeta, setGuildMeta] = useState<{ channels: any[]; roles: any[] }>({ channels: [], roles: [] });
  const [toast, setToast] = useState<string | null>(null);

  // Formulaires Admin
  const [newCmdTrigger, setNewCmdTrigger] = useState('');
  const [newCmdResponse, setNewCmdResponse] = useState('');

  const [srcChannelLog, setSrcChannelLog] = useState('');
  const [dstChannelLog, setDstChannelLog] = useState('');

  const [trackForm, setTrackForm] = useState({
    platform: 'GITHUB',
    identifier: '',
    displayName: '',
    channelId: '',
    commits: true,
    releases: true
  });

  const [embedForm, setEmbedForm] = useState({
    name: '',
    channelId: '',
    title: '',
    description: '',
    color: '#6366f1',
    footer: '',
    imageUrl: ''
  });

  const [rrForm, setRrForm] = useState({
    channelId: '',
    messageId: '',
    emoji: '⭐',
    roleId: ''
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetch('/api/auth/config').then((r) => r.json()).then(setOauthCfg).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      window.history.replaceState({}, '', '/');
      fetch('/api/auth/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.token) {
            localStorage.setItem('koya_token', data.token);
            setToken(data.token);
            setUser(data.user);
            setGuilds(data.guilds || []);
            if (data.guilds?.[0]?.id) setActiveGuildId(data.guilds[0].id);
          }
        });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => {
        setUser(data.user);
        setGuilds(data.guilds || []);
        if (!activeGuildId && data.guilds?.[0]?.id) {
          setActiveGuildId(data.guilds[0].id);
        }
      })
      .catch(() => {
        localStorage.removeItem('koya_token');
        setToken(null);
      });

    fetch('/api/users/me/profiles', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setProfiles)
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!activeGuildId) return;
    fetch(`/api/guilds/${activeGuildId}/leaderboard`)
      .then((r) => r.json())
      .then(setLeaderboard)
      .catch(() => {});

    const currentGuild = guilds.find((g) => g.id === activeGuildId);
    if (token && currentGuild?.isAdmin) {
      fetch(`/api/admin/guilds/${activeGuildId}/config`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(setGuildConfig)
        .catch(() => {});

      fetch(`/api/admin/guilds/${activeGuildId}/channels-and-roles`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((r) => (r.ok ? r.json() : { channels: [], roles: [] }))
        .then(setGuildMeta)
        .catch(() => {});
    } else {
      setGuildConfig(null);
      setGuildMeta({ channels: [], roles: [] });
      setSpace('user');
    }
  }, [activeGuildId, guilds, token]);

  const handleLogin = () => {
    if (!oauthCfg?.clientId) {
      notify('Configurez FLUXER_CLIENT_ID dans votre fichier .env');
      return;
    }
    const url = `${oauthCfg.fluxerBaseUrl}/oauth2/authorize?client_id=${encodeURIComponent(oauthCfg.clientId)}&redirect_uri=${encodeURIComponent(oauthCfg.redirectUri)}&response_type=code&scope=identify%20guilds`;
    window.location.href = url;
  };

  const handleInviteBot = () => {
    if (!oauthCfg?.clientId) {
      notify('Configuration OAuth2 indisponible');
      return;
    }
    const url = `${oauthCfg.fluxerBaseUrl}/oauth2/authorize?client_id=${encodeURIComponent(oauthCfg.clientId)}&scope=bot&permissions=8`;
    window.open(url, '_blank');
  };

  const handleClaimDaily = async () => {
    if (!token || !activeGuildId) return;
    const res = await fetch(`/api/users/me/guilds/${activeGuildId}/daily`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Impossible de réclamer le daily');
      return;
    }
    notify(`+${data.gained} crédits ajoutés à votre portefeuille !`);
    setProfiles((prev) => [...prev.filter((p) => p.guildId !== activeGuildId), data.profile]);
  };

  const updateConfig = async (patch: Record<string, any>) => {
    if (!token || !activeGuildId) return;
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch)
    });
    if (res.ok) {
      setGuildConfig(await res.json());
      notify('Configuration enregistrée');
    }
  };

  const getChannelLabel = (id: string) => {
    const ch = guildMeta.channels.find((c) => String(c.id) === String(id));
    return ch ? `#${ch.name}` : id;
  };

  const getRoleLabel = (id: string) => {
    const r = guildMeta.roles.find((role) => String(role.id) === String(id));
    return r ? `@${r.name}` : id;
  };

  const toggleAllLogEvents = (enabled: boolean) => {
    const next: Record<string, boolean> = {};
    for (const ev of LOG_EVENT_CATALOG) next[ev.key] = enabled;
    updateConfig({ logEvents: next });
  };

  const addSpecificChannelLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srcChannelLog.trim() || !dstChannelLog.trim()) return;
    const next = { ...(guildConfig.channelSpecificLogs || {}), [srcChannelLog.trim()]: dstChannelLog.trim() };
    updateConfig({ channelSpecificLogs: next });
    setSrcChannelLog('');
    setDstChannelLog('');
  };

  const removeSpecificChannelLog = (srcId: string) => {
    const next = { ...(guildConfig.channelSpecificLogs || {}) };
    delete next[srcId];
    updateConfig({ channelSpecificLogs: next });
  };

  const sendEmbed = async (sendNow: boolean) => {
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/embeds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...embedForm, sendNow })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erreur lors de la création de l’embed');
      return;
    }
    setGuildConfig((prev: any) => ({ ...prev, embeds: [data, ...(prev.embeds || [])] }));
    notify(sendNow ? 'Message Embed envoyé sur Fluxer !' : 'Modèle Embed sauvegardé');
  };

  const deleteEmbed = async (id: string) => {
    await fetch(`/api/admin/guilds/${activeGuildId}/embeds/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    setGuildConfig((prev: any) => ({
      ...prev,
      embeds: prev.embeds.filter((e: any) => e.id !== id)
    }));
    notify('Modèle supprimé');
  };

  const addReactionRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/reaction-roles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(rrForm)
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erreur ajout rôle réaction');
      return;
    }
    setGuildConfig((prev: any) => ({
      ...prev,
      reactionRoles: [data, ...(prev.reactionRoles || []).filter((r: any) => r.id !== data.id)]
    }));
    setRrForm({ ...rrForm, messageId: '', roleId: '' });
    notify('Rôle réaction ajouté');
  };

  const deleteReactionRole = async (id: string) => {
    await fetch(`/api/admin/guilds/${activeGuildId}/reaction-roles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    setGuildConfig((prev: any) => ({
      ...prev,
      reactionRoles: prev.reactionRoles.filter((r: any) => r.id !== id)
    }));
    notify('Rôle réaction supprimé');
  };

  const addTrackedSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackForm.identifier.trim() || !trackForm.channelId) {
      notify('Identifiant et salon requis');
      return;
    }
    const options: Record<string, boolean> = {};
    if (trackForm.platform === 'GITHUB') {
      options.releases = trackForm.releases;
      options.commits = trackForm.commits;
    }
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/tracked`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        platform: trackForm.platform,
        identifier: trackForm.identifier.trim(),
        displayName: trackForm.displayName.trim() || null,
        channelId: trackForm.channelId,
        options
      })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erreur ajout suivi');
      return;
    }
    setGuildConfig((prev: any) => ({
      ...prev,
      trackedSources: [data, ...(prev.trackedSources || [])]
    }));
    setTrackForm({
      platform: trackForm.platform,
      identifier: '',
      displayName: '',
      channelId: trackForm.channelId,
      commits: true,
      releases: true
    });
    notify('Source ajoutée au suivi');
  };

  const patchTrackedOptions = async (id: string, options: Record<string, any>) => {
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/tracked/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ options })
    });
    if (!res.ok) {
      notify('Impossible de mettre à jour les options');
      return;
    }
    const data = await res.json();
    setGuildConfig((prev: any) => ({
      ...prev,
      trackedSources: (prev.trackedSources || []).map((t: any) => (t.id === id ? data : t))
    }));
    notify('Options mises à jour');
  };

  const toggleTrackedSource = async (id: string, enabled: boolean) => {
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/tracked/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ enabled })
    });
    if (!res.ok) {
      notify('Impossible de mettre à jour');
      return;
    }
    const data = await res.json();
    setGuildConfig((prev: any) => ({
      ...prev,
      trackedSources: (prev.trackedSources || []).map((t: any) => (t.id === id ? data : t))
    }));
  };

  const deleteTrackedSource = async (id: string) => {
    await fetch(`/api/admin/guilds/${activeGuildId}/tracked/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    setGuildConfig((prev: any) => ({
      ...prev,
      trackedSources: (prev.trackedSources || []).filter((t: any) => t.id !== id)
    }));
    notify('Source retirée du suivi');
  };

  const publishTicketPanel = async () => {
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/tickets/panel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Échec envoi panneau');
      return;
    }
    notify('Panneau de tickets publié dans le salon !');
  };

  const closeTicketAdmin = async (ticketId: string) => {
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/tickets/${ticketId}/close`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      const updated = await res.json();
      setGuildConfig((prev: any) => ({
        ...prev,
        tickets: prev.tickets.map((t: any) => (t.id === ticketId ? updated : t))
      }));
      notify('Ticket fermé');
    }
  };

  const addCustomCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCmdTrigger.trim() || !newCmdResponse.trim()) return;
    const res = await fetch(`/api/admin/guilds/${activeGuildId}/commands`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ trigger: newCmdTrigger.trim(), response: newCmdResponse.trim() })
    });
    if (res.ok) {
      const created = await res.json();
      setGuildConfig((prev: any) => ({
        ...prev,
        customCommands: [...(prev.customCommands || []).filter((c: any) => c.id !== created.id), created]
      }));
      setNewCmdTrigger('');
      setNewCmdResponse('');
      notify('Commande personnalisée ajoutée');
    }
  };

  const deleteCustomCommand = async (id: string) => {
    await fetch(`/api/admin/guilds/${activeGuildId}/commands/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    setGuildConfig((prev: any) => ({
      ...prev,
      customCommands: prev.customCommands.filter((c: any) => c.id !== id)
    }));
    notify('Commande supprimée');
  };

  const currentGuild = guilds.find((g) => g.id === activeGuildId);
  const currentUserProfile = profiles.find((p) => p.guildId === activeGuildId);

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-sm">
            <Sparkles className="w-4 h-4" /> Édition complète pour Fluxer
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight">
            Koya <span className="text-indigo-400">Dashboard</span>
          </h1>
          <p className="text-slate-400 text-lg">
            Modération, Logs du Serveur, Tickets, Messages Embed, Rôles Réaction, Niveaux XP et Économie pour Fluxer.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <button
              onClick={handleLogin}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold transition shadow-lg shadow-indigo-600/25"
            >
              Se connecter avec Fluxer
            </button>
            <button
              onClick={handleInviteBot}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold transition border border-slate-700"
            >
              Ajouter Koya à un serveur
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="text-xl font-extrabold text-indigo-400 tracking-tight">Koya</span>
          <select
            value={activeGuildId}
            onChange={(e) => setActiveGuildId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500"
          >
            {guilds.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} {g.isAdmin ? '★' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setSpace('user')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition ${
              space === 'user' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" /> Espace Utilisateur
          </button>
          {currentGuild?.isAdmin && (
            <button
              onClick={() => setSpace('admin')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                space === 'admin' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" /> Administration
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleInviteBot}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            + Inviter le bot
          </button>
          <span className="text-sm text-slate-300 font-medium">{user.username}</span>
          <button
            onClick={() => {
              localStorage.removeItem('koya_token');
              setToken(null);
            }}
            className="p-2 text-slate-400 hover:text-rose-400 transition"
            title="Déconnexion"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* VUE UTILISATEUR */}
      {space === 'user' && (
        <main className="max-w-5xl w-full mx-auto p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="text-slate-400 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Niveau actuel
              </div>
              <div className="text-3xl font-bold mt-2">Niveau {currentUserProfile?.level ?? 0}</div>
              <div className="text-xs text-slate-400 mt-1">
                {currentUserProfile?.xp ?? 0} XP cumulés • {currentUserProfile?.messages ?? 0} messages
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="text-slate-400 text-sm flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-400" /> Portefeuille
              </div>
              <div className="text-3xl font-bold mt-2">
                {currentUserProfile?.balance ?? 0}{' '}
                <span className="text-base font-normal text-slate-400">crédits</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">Banque : {currentUserProfile?.bank ?? 0} crédits</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div className="text-slate-400 text-sm">Récompense quotidienne</div>
              <button
                onClick={handleClaimDaily}
                className="mt-3 w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition"
              >
                Réclamer mon Daily
              </button>
            </div>
          </div>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5 text-amber-400" /> Classement du serveur ({currentGuild?.name || 'Serveur'})
            </h2>
            {leaderboard.length === 0 ? (
              <p className="text-slate-400 text-sm">Aucun membre classé pour le moment.</p>
            ) : (
              <div className="divide-y divide-slate-800">
                {leaderboard.map((entry, idx) => (
                  <div key={entry.id} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-7 text-center font-bold text-indigo-400">#{idx + 1}</span>
                      <span className="font-medium">{entry.username || entry.userId}</span>
                    </div>
                    <div className="flex items-center gap-6 text-sm">
                      <span className="text-slate-300">
                        Niveau <strong>{entry.level}</strong>
                      </span>
                      <span className="text-slate-400">{entry.xp} XP</span>
                      <span className="text-amber-400 font-medium">{entry.balance} 💰</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      {/* VUE ADMINISTRATEUR */}
      {space === 'admin' && guildConfig && (
        <div className="max-w-7xl w-full mx-auto p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
          <aside className="space-y-1">
            {[
              { id: 'general', label: 'Général', icon: Settings },
              { id: 'welcome', label: 'Bienvenue & Départ', icon: Users },
              { id: 'logs', label: 'Logs du Serveur', icon: FileText },
              { id: 'tracking', label: 'Suivi (GH/YT/Live)', icon: Radio },
              { id: 'tickets', label: 'Système de Tickets', icon: Ticket },
              { id: 'embeds', label: 'Messages Embed', icon: LayoutTemplate },
              { id: 'reaction-roles', label: 'Rôles Réaction', icon: SmilePlus },
              { id: 'levels', label: 'Niveaux & XP', icon: Trophy },
              { id: 'economy', label: 'Économie', icon: Coins },
              { id: 'moderation', label: 'Modération', icon: Shield },
              { id: 'commands', label: 'Commandes Custom', icon: Terminal }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setAdminSection(item.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                    adminSection === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              );
            })}
          </aside>

          <section className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            {/* GÉNÉRAL */}
            {adminSection === 'general' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold">Paramètres Généraux</h2>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Préfixe des commandes</label>
                  <input
                    type="text"
                    value={guildConfig.prefix}
                    onChange={(e) => setGuildConfig({ ...guildConfig, prefix: e.target.value })}
                    onBlur={(e) => updateConfig({ prefix: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-40 text-sm"
                  />
                </div>
              </div>
            )}

            {/* BIENVENUE & DÉPART */}
            {adminSection === 'welcome' && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold">Bienvenue & Départ</h2>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.welcomeEnabled}
                    onChange={(e) => updateConfig({ welcomeEnabled: e.target.checked })}
                  />
                  <span>Activer le message de bienvenue</span>
                </label>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Salon de bienvenue</label>
                  <ChannelSelect
                    channels={guildMeta.channels}
                    value={guildConfig.welcomeChannelId || ''}
                    onChange={(val) => setGuildConfig({ ...guildConfig, welcomeChannelId: val })}
                    onBlurValue={(val) => updateConfig({ welcomeChannelId: val || null })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">
                    Message de bienvenue (variables : {'{user}'}, {'{server}'})
                  </label>
                  <textarea
                    rows={3}
                    value={guildConfig.welcomeMessage}
                    onChange={(e) => setGuildConfig({ ...guildConfig, welcomeMessage: e.target.value })}
                    onBlur={(e) => updateConfig({ welcomeMessage: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                  />
                </div>
              </div>
            )}

            {/* LOGS DU SERVEUR */}
            {adminSection === 'logs' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold">Logs du Serveur</h2>
                  <p className="text-sm text-slate-400">
                    Configurez quels événements du serveur enregistrer et vers quels salons les diriger.
                  </p>
                </div>

                <div className="bg-slate-800/50 border border-slate-800 rounded-xl p-4 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Salon des logs du serveur (par défaut)
                  </label>
                  <ChannelSelect
                    channels={guildMeta.channels}
                    value={guildConfig.serverLogChannelId || ''}
                    onChange={(val) => setGuildConfig({ ...guildConfig, serverLogChannelId: val })}
                    onBlurValue={(val) => updateConfig({ serverLogChannelId: val || null })}
                    className="w-full bg-slate-900"
                  />
                </div>

                <div className="bg-slate-800/50 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Logs spécifiques aux salons
                    </h3>
                    <p className="text-xs text-slate-400">
                      Les événements d’un salon source mappé seront envoyés uniquement vers son salon de logs dédié.
                    </p>
                  </div>
                  <form onSubmit={addSpecificChannelLog} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <ChannelSelect
                      channels={guildMeta.channels}
                      value={srcChannelLog}
                      onChange={setSrcChannelLog}
                      placeholder="Salon source..."
                      className="bg-slate-900"
                    />
                    <ChannelSelect
                      channels={guildMeta.channels}
                      value={dstChannelLog}
                      onChange={setDstChannelLog}
                      placeholder="Salon logs dédié..."
                      className="bg-slate-900"
                    />
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-3 py-2 text-sm font-medium"
                    >
                      Ajouter le mapping
                    </button>
                  </form>
                  <div className="space-y-1.5">
                    {Object.entries(guildConfig.channelSpecificLogs || {}).map(([src, dst]: any) => (
                      <div key={src} className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-lg text-xs">
                        <span>
                          Salon <strong className="text-indigo-400">{getChannelLabel(src)}</strong> → Logs{' '}
                          <strong className="text-emerald-400">{getChannelLabel(dst)}</strong>
                        </span>
                        <button
                          onClick={() => removeSpecificChannelLog(src)}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Événements</h3>
                      <p className="text-xs text-slate-400">
                        Activez chaque événement et définissez éventuellement un salon individuel.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => toggleAllLogEvents(true)}
                        className="text-xs px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        Tout activer
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAllLogEvents(false)}
                        className="text-xs px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600"
                      >
                        Tout désactiver
                      </button>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {Array.from(new Set(LOG_EVENT_CATALOG.map((e) => e.group))).map((group) => (
                      <div key={group}>
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                          {group}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                          {LOG_EVENT_CATALOG.filter((e) => e.group === group).map((ev) => {
                            const enabled = Boolean((guildConfig.logEvents || {})[ev.key]);
                            const customCh = (guildConfig.perEventChannels || {})[ev.key] || '';
                            return (
                              <div
                                key={ev.key}
                                className="flex flex-col gap-1.5 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2.5"
                              >
                                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={enabled}
                                    onChange={(e) =>
                                      updateConfig({
                                        logEvents: {
                                          ...(guildConfig.logEvents || {}),
                                          [ev.key]: e.target.checked
                                        }
                                      })
                                    }
                                  />
                                  <span>{ev.label}</span>
                                </label>
                                <ChannelSelect
                                  channels={guildMeta.channels}
                                  value={customCh}
                                  onChange={(val) => {
                                    const next = { ...(guildConfig.perEventChannels || {}) };
                                    if (val) next[ev.key] = val;
                                    else delete next[ev.key];
                                    updateConfig({ perEventChannels: next });
                                  }}
                                  placeholder="Salon dédié (optionnel)"
                                  className="bg-slate-950 py-1 text-xs w-full"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Salons & Rôles ignorés + options d'affichage */}
                <div className="bg-slate-800/50 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Salons Ignorés</h3>
                    <p className="text-xs text-slate-400 mb-2">
                      Les logs n&apos;afficheront rien lié à ces salons (ou à tous les salons de la catégorie).
                    </p>
                    <ChannelSelect
                      channels={guildMeta.channels}
                      value=""
                      onChange={(val) => {
                        if (!val) return;
                        const current: string[] = guildConfig.ignoredChannels || [];
                        if (current.includes(val)) return;
                        updateConfig({ ignoredChannels: [...current, val] });
                      }}
                      placeholder="Sélectionnez des salons"
                      className="w-full bg-slate-900"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(guildConfig.ignoredChannels || []).map((id: string) => (
                        <span key={id} className="inline-flex items-center gap-1 bg-slate-900 px-2 py-1 rounded text-xs">
                          {getChannelLabel(id)}
                          <button
                            type="button"
                            className="text-slate-400 hover:text-rose-400"
                            onClick={() =>
                              updateConfig({
                                ignoredChannels: (guildConfig.ignoredChannels || []).filter((c: string) => c !== id)
                              })
                            }
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Rôles Ignorés</h3>
                    <p className="text-xs text-slate-400 mb-2">
                      Les logs n&apos;afficheront pas les messages envoyés par un membre ayant ces rôles.
                    </p>
                    <RoleSelect
                      roles={guildMeta.roles}
                      value=""
                      onChange={(val) => {
                        if (!val) return;
                        const current: string[] = guildConfig.ignoredRoles || [];
                        if (current.includes(val)) return;
                        updateConfig({ ignoredRoles: [...current, val] });
                      }}
                      placeholder="Sélectionnez des rôles"
                      className="w-full bg-slate-900"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(guildConfig.ignoredRoles || []).map((id: string) => (
                        <span key={id} className="inline-flex items-center gap-1 bg-slate-900 px-2 py-1 rounded text-xs">
                          @{guildMeta.roles.find((r: any) => String(r.id) === String(id))?.name || id}
                          <button
                            type="button"
                            className="text-slate-400 hover:text-rose-400"
                            onClick={() =>
                              updateConfig({
                                ignoredRoles: (guildConfig.ignoredRoles || []).filter((r: string) => r !== id)
                              })
                            }
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-2 border-t border-slate-700">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <div className="text-sm font-medium">Afficher les anciens rôles des membres</div>
                        <div className="text-xs text-slate-400">
                          Affiche les rôles des anciens membres dans le message du log lorsqu&apos;ils quittent le serveur.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        className="w-5 h-5 accent-indigo-500"
                        checked={guildConfig.showPreviousRoles !== false}
                        onChange={(e) => updateConfig({ showPreviousRoles: e.target.checked })}
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <div className="text-sm font-medium">Afficher les identifiants</div>
                        <div className="text-xs text-slate-400">
                          Affiche les identifiants des utilisateurs, des salons et des rôles dans les messages de log.
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        className="w-5 h-5 accent-indigo-500"
                        checked={guildConfig.showIdsInLogs !== false}
                        onChange={(e) => updateConfig({ showIdsInLogs: e.target.checked })}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* SUIVI MULTI-PLATEFORMES */}
            {adminSection === 'tracking' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold">Suivi GitHub / YouTube / Lives</h2>
                  <p className="text-sm text-slate-400">
                    Recevez une notification dans un salon quand une source publie quelque chose de nouveau
                    (release GitHub, vidéo YouTube/TikTok, live Twitch/Kick).
                  </p>
                </div>

                <form
                  onSubmit={addTrackedSource}
                  className="bg-slate-800/50 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Plateforme</label>
                      <select
                        value={trackForm.platform}
                        onChange={(e) => setTrackForm({ ...trackForm, platform: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="GITHUB">GitHub (repo)</option>
                        <option value="YOUTUBE">YouTube</option>
                        <option value="TWITCH">Twitch</option>
                        <option value="KICK">Kick</option>
                        <option value="TIKTOK">TikTok</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        {trackForm.platform === 'GITHUB' && 'Dépôt (owner/repo)'}
                        {trackForm.platform === 'YOUTUBE' && 'Channel ID (UC…) ou username'}
                        {trackForm.platform === 'TWITCH' && 'Nom d’utilisateur Twitch'}
                        {trackForm.platform === 'KICK' && 'Slug Kick'}
                        {trackForm.platform === 'TIKTOK' && 'Nom d’utilisateur TikTok'}
                      </label>
                      <input
                        value={trackForm.identifier}
                        onChange={(e) => setTrackForm({ ...trackForm, identifier: e.target.value })}
                        placeholder={
                          trackForm.platform === 'GITHUB'
                            ? 'ex: vercel/next.js'
                            : trackForm.platform === 'YOUTUBE'
                              ? 'UCxxxxxx ou username'
                              : 'username'
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Nom affiché (optionnel)</label>
                      <input
                        value={trackForm.displayName}
                        onChange={(e) => setTrackForm({ ...trackForm, displayName: e.target.value })}
                        placeholder="Ex: Chaîne officielle"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Salon de notification</label>
                      <ChannelSelect
                        channels={guildMeta.channels}
                        value={trackForm.channelId}
                        onChange={(val) => setTrackForm({ ...trackForm, channelId: val })}
                        className="w-full bg-slate-900"
                      />
                    </div>
                  </div>

                  {trackForm.platform === 'GITHUB' && (
                    <div className="flex flex-wrap gap-4 text-sm">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={trackForm.releases}
                          onChange={(e) => setTrackForm({ ...trackForm, releases: e.target.checked })}
                        />
                        Releases
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={trackForm.commits}
                          onChange={(e) => setTrackForm({ ...trackForm, commits: e.target.checked })}
                        />
                        Commits
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm font-medium"
                  >
                    Ajouter au suivi
                  </button>

                  <p className="text-[11px] text-slate-500">
                    Twitch nécessite <code className="text-slate-400">TWITCH_CLIENT_ID</code> et{' '}
                    <code className="text-slate-400">TWITCH_CLIENT_SECRET</code> dans le .env.
                    GitHub peut utiliser <code className="text-slate-400">GITHUB_TOKEN</code> pour plus de quota.
                    TikTok repose sur un scraping fragile et peut échouer.
                  </p>
                </form>

                <div className="space-y-2">
                  {(guildConfig.trackedSources || []).length === 0 && (
                    <p className="text-sm text-slate-500">Aucune source suivie pour l’instant.</p>
                  )}
                  {(guildConfig.trackedSources || []).map((t: any) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-slate-800/50 border border-slate-800 rounded-xl px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-900 text-slate-300">
                            {t.platform}
                          </span>
                          <span className="truncate">{t.displayName || t.identifier}</span>
                          {!t.enabled && (
                            <span className="text-[10px] text-amber-400">désactivé</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {t.identifier} → salon{' '}
                          <span className="text-indigo-400">{getChannelLabel(t.channelId)}</span>
                          {t.lastCheckedAt && (
                            <> · dernier check {new Date(t.lastCheckedAt).toLocaleString('fr-FR')}</>
                          )}
                          {t.platform === 'GITHUB' && (
                            <>
                              {' '}· commits:{' '}
                              <span className={(t.options?.commits !== false) ? 'text-emerald-400' : 'text-rose-400'}>
                                {t.options?.commits !== false ? 'on' : 'off'}
                              </span>
                              {' '}· releases:{' '}
                              <span className={(t.options?.releases !== false) ? 'text-emerald-400' : 'text-rose-400'}>
                                {t.options?.releases !== false ? 'on' : 'off'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {t.platform === 'GITHUB' && (
                          <button
                            type="button"
                            onClick={() =>
                              patchTrackedOptions(t.id, {
                                ...(t.options || {}),
                                commits: t.options?.commits === false
                              })
                            }
                            className="text-xs px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600"
                          >
                            {t.options?.commits === false ? 'Activer commits' : 'Couper commits'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleTrackedSource(t.id, !t.enabled)}
                          className="text-xs px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600"
                        >
                          {t.enabled ? 'Désactiver' : 'Activer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTrackedSource(t.id)}
                          className="text-slate-400 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SYSTÈME DE TICKETS */}
            {adminSection === 'tickets' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">Système de Tickets</h2>
                  <button
                    type="button"
                    onClick={publishTicketPanel}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 rounded-lg text-sm font-medium"
                  >
                    <Send className="w-4 h-4" /> Publier le panneau
                  </button>
                </div>

                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.ticketEnabled}
                    onChange={(e) => updateConfig({ ticketEnabled: e.target.checked })}
                  />
                  <span>Activer la création de tickets ({guildConfig.prefix}ticket)</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Catégorie des tickets</label>
                    <ChannelSelect
                      channels={guildMeta.channels}
                      categoriesOnly
                      value={guildConfig.ticketCategoryId || ''}
                      onChange={(val) => setGuildConfig({ ...guildConfig, ticketCategoryId: val })}
                      onBlurValue={(val) => updateConfig({ ticketCategoryId: val || null })}
                      placeholder="Sélectionner une catégorie..."
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Rôle Support</label>
                    <RoleSelect
                      roles={guildMeta.roles}
                      value={guildConfig.ticketSupportRoleId || ''}
                      onChange={(val) => setGuildConfig({ ...guildConfig, ticketSupportRoleId: val })}
                      onBlurValue={(val) => updateConfig({ ticketSupportRoleId: val || null })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Salon du panneau</label>
                    <ChannelSelect
                      channels={guildMeta.channels}
                      value={guildConfig.ticketPanelChannelId || ''}
                      onChange={(val) => setGuildConfig({ ...guildConfig, ticketPanelChannelId: val })}
                      onBlurValue={(val) => updateConfig({ ticketPanelChannelId: val || null })}
                      className="w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Titre du panneau</label>
                  <input
                    type="text"
                    value={guildConfig.ticketPanelTitle || ''}
                    onChange={(e) => setGuildConfig({ ...guildConfig, ticketPanelTitle: e.target.value })}
                    onBlur={(e) => updateConfig({ ticketPanelTitle: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Description du panneau</label>
                  <textarea
                    rows={2}
                    value={guildConfig.ticketPanelDescription || ''}
                    onChange={(e) => setGuildConfig({ ...guildConfig, ticketPanelDescription: e.target.value })}
                    onBlur={(e) => updateConfig({ ticketPanelDescription: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                  />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-300 mb-2">Tickets récents</h3>
                  <div className="space-y-2 text-xs">
                    {(guildConfig.tickets || []).map((t: any) => (
                      <div key={t.id} className="bg-slate-800/70 px-3 py-2 rounded-lg flex items-center justify-between">
                        <span>
                          <strong className={t.status === 'OPEN' ? 'text-emerald-400' : 'text-slate-400'}>
                            [{t.status}]
                          </strong>{' '}
                          Salon <strong>{getChannelLabel(t.channelId)}</strong> — {t.subject || 'Support'} (par {t.creatorId})
                        </span>
                        {t.status === 'OPEN' && (
                          <button
                            onClick={() => closeTicketAdmin(t.id)}
                            className="px-2.5 py-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white"
                          >
                            Fermer
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* MESSAGES EMBED */}
            {adminSection === 'embeds' && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold">Créateur de Messages Embed</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Nom du modèle (ex: Règlement)"
                      value={embedForm.name}
                      onChange={(e) => setEmbedForm({ ...embedForm, name: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                    />
                    <ChannelSelect
                      channels={guildMeta.channels}
                      value={embedForm.channelId}
                      onChange={(val) => setEmbedForm({ ...embedForm, channelId: val })}
                      placeholder="Salon cible *"
                      className="w-full"
                    />
                    <input
                      type="text"
                      placeholder="Titre de l'embed"
                      value={embedForm.title}
                      onChange={(e) => setEmbedForm({ ...embedForm, title: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                    />
                    <textarea
                      rows={4}
                      placeholder="Description..."
                      value={embedForm.description}
                      onChange={(e) => setEmbedForm({ ...embedForm, description: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                    />
                    <div className="flex gap-3">
                      <input
                        type="color"
                        value={embedForm.color}
                        onChange={(e) => setEmbedForm({ ...embedForm, color: e.target.value })}
                        className="h-10 w-14 bg-slate-800 border border-slate-700 rounded-lg cursor-pointer"
                      />
                      <input
                        type="text"
                        placeholder="Pied de page (Footer)"
                        value={embedForm.footer}
                        onChange={(e) => setEmbedForm({ ...embedForm, footer: e.target.value })}
                        className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 flex-1 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="URL d'image (optionnel)"
                      value={embedForm.imageUrl}
                      onChange={(e) => setEmbedForm({ ...embedForm, imageUrl: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-full text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => sendEmbed(true)}
                        className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg py-2 text-sm font-semibold"
                      >
                        <Send className="w-4 h-4" /> Envoyer sur Fluxer
                      </button>
                      <button
                        type="button"
                        onClick={() => sendEmbed(false)}
                        className="px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm"
                      >
                        Sauvegarder
                      </button>
                    </div>
                  </div>

                  {/* Aperçu en direct */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400 mb-3">Aperçu en direct</div>
                    <div
                      className="bg-slate-900 rounded-lg p-4 border-l-4 space-y-2"
                      style={{ borderLeftColor: embedForm.color }}
                    >
                      {embedForm.title && <div className="font-bold text-white">{embedForm.title}</div>}
                      <div className="text-sm text-slate-300 whitespace-pre-wrap">
                        {embedForm.description || 'Votre contenu apparaîtra ici...'}
                      </div>
                      {embedForm.imageUrl && (
                        <img src={embedForm.imageUrl} alt="" className="rounded-lg max-h-40 object-cover" />
                      )}
                      {embedForm.footer && <div className="text-xs text-slate-500 pt-1">{embedForm.footer}</div>}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-800">
                  {(guildConfig.embeds || []).map((emb: any) => (
                    <div key={emb.id} className="py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold">{emb.name}</span>{' '}
                        <span className="text-xs text-slate-400">→ {getChannelLabel(emb.channelId)}</span>
                      </div>
                      <button onClick={() => deleteEmbed(emb.id)} className="text-slate-400 hover:text-rose-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* RÔLES RÉACTION */}
            {adminSection === 'reaction-roles' && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold">Rôles Réaction</h2>
                <form onSubmit={addReactionRole} className="grid grid-cols-1 md:grid-cols-5 gap-2">
                  <ChannelSelect
                    channels={guildMeta.channels}
                    value={rrForm.channelId}
                    onChange={(val) => setRrForm({ ...rrForm, channelId: val })}
                    placeholder="Salon..."
                  />
                  <input
                    type="text"
                    placeholder="ID Message"
                    value={rrForm.messageId}
                    onChange={(e) => setRrForm({ ...rrForm, messageId: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Emoji (ex: ⭐)"
                    value={rrForm.emoji}
                    onChange={(e) => setRrForm({ ...rrForm, emoji: e.target.value })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                  <RoleSelect
                    roles={guildMeta.roles}
                    value={rrForm.roleId}
                    onChange={(val) => setRrForm({ ...rrForm, roleId: val })}
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-500 rounded-lg px-3 py-2 text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" /> Ajouter
                  </button>
                </form>

                <div className="divide-y divide-slate-800">
                  {(guildConfig.reactionRoles || []).map((rr: any) => (
                    <div key={rr.id} className="py-3 flex items-center justify-between text-sm">
                      <span>
                        Réaction <strong className="text-lg">{rr.emoji}</strong> sur message{' '}
                        <code className="text-indigo-400">{rr.messageId}</code> ({getChannelLabel(rr.channelId)}) → Rôle{' '}
                        <strong className="text-emerald-400">{getRoleLabel(rr.roleId)}</strong>
                      </span>
                      <button onClick={() => deleteReactionRole(rr.id)} className="text-slate-400 hover:text-rose-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* NIVEAUX */}
            {adminSection === 'levels' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold">Système de Niveaux (XP)</h2>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.xpEnabled}
                    onChange={(e) => updateConfig({ xpEnabled: e.target.checked })}
                  />
                  <span>Activer le gain d'XP par message</span>
                </label>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Multiplicateur d'XP</label>
                  <input
                    type="number"
                    step="0.1"
                    value={guildConfig.xpRate}
                    onChange={(e) => setGuildConfig({ ...guildConfig, xpRate: parseFloat(e.target.value) })}
                    onBlur={(e) => updateConfig({ xpRate: parseFloat(e.target.value) || 1.0 })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-40 text-sm"
                  />
                </div>
              </div>
            )}

            {/* ÉCONOMIE */}
            {adminSection === 'economy' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold">Économie du serveur</h2>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.economyEnabled}
                    onChange={(e) => updateConfig({ economyEnabled: e.target.checked })}
                  />
                  <span>Activer le module économie</span>
                </label>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Montant du Daily</label>
                  <input
                    type="number"
                    value={guildConfig.dailyAmount}
                    onChange={(e) => setGuildConfig({ ...guildConfig, dailyAmount: parseInt(e.target.value, 10) })}
                    onBlur={(e) => updateConfig({ dailyAmount: parseInt(e.target.value, 10) || 250 })}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 w-40 text-sm"
                  />
                </div>
              </div>
            )}

            {/* MODÉRATION */}
            {adminSection === 'moderation' && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold">Modération & Auto-mod</h2>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.antiLinkEnabled}
                    onChange={(e) => updateConfig({ antiLinkEnabled: e.target.checked })}
                  />
                  <span>Suppression automatique des liens (Anti-Link)</span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={guildConfig.antiSpamEnabled}
                    onChange={(e) => updateConfig({ antiSpamEnabled: e.target.checked })}
                  />
                  <span>Protection Anti-Spam (5 messages / 5s)</span>
                </label>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Salon de logs de modération</label>
                  <ChannelSelect
                    channels={guildMeta.channels}
                    value={guildConfig.modLogChannelId || ''}
                    onChange={(val) => setGuildConfig({ ...guildConfig, modLogChannelId: val })}
                    onBlurValue={(val) => updateConfig({ modLogChannelId: val || null })}
                    className="w-full"
                  />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-slate-300 mb-2">Dernières sanctions</h3>
                  <div className="space-y-2 text-sm">
                    {(guildConfig.infractions || []).map((inf: any) => (
                      <div key={inf.id} className="bg-slate-800/70 px-3 py-2 rounded-lg flex justify-between">
                        <span>
                          <strong>[{inf.type}]</strong> Cible : {inf.targetId} — {inf.reason}
                        </span>
                        <span className="text-slate-400 text-xs">
                          {new Date(inf.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* COMMANDES PERSONNALISÉES */}
            {adminSection === 'commands' && (
              <div className="space-y-5">
                <h2 className="text-xl font-bold">Commandes Personnalisées</h2>
                <form onSubmit={addCustomCommand} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Déclencheur (ex: regles)"
                    value={newCmdTrigger}
                    onChange={(e) => setNewCmdTrigger(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Réponse du bot..."
                    value={newCmdResponse}
                    onChange={(e) => setNewCmdResponse(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" /> Ajouter
                  </button>
                </form>

                <div className="divide-y divide-slate-800">
                  {(guildConfig.customCommands || []).map((c: any) => (
                    <div key={c.id} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-indigo-400">
                          {guildConfig.prefix}
                          {c.trigger}
                        </span>
                        <p className="text-sm text-slate-300">{c.response}</p>
                      </div>
                      <button
                        onClick={() => deleteCustomCommand(c.id)}
                        className="p-2 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}