# Koya pour Fluxer (Bot + Dashboard Web Admin & Utilisateurs)

Clone complet de Koya adapté à une instance **Fluxer** (`fluxer.s3r.space`), incluant :
- **Bot Worker** (Node.js / TypeScript) connecté au Gateway WebSocket et à l'API REST Fluxer :
  - Système de niveaux & XP automatique + récompenses de rôles
  - Économie complète (`daily`, `balance`, `pay`, `work`, `leaderboard`)
  - Modération (`warn`, `mute`, `kick`, `ban`, anti-liens, anti-spam, logs)
  - Messages de bienvenue / départ personnalisables + auto-rôles
  - Commandes personnalisées par serveur
- **Backend API** (Express + Prisma + PostgreSQL) avec authentification OAuth2 Fluxer et contrôle strict des permissions Admin (`MANAGE_GUILD` / `ADMINISTRATOR`)
- **Interface Web React + TailwindCSS** :
  - **Espace Utilisateur** : profil global & par serveur, récompense quotidienne en 1 clic, classement XP & richesse
  - **Espace Administrateur** : configuration complète de chaque serveur (préfixe, bienvenue, auto-rôles, XP, économie, modération, commandes personnalisées, historique des sanctions)

## Installation rapide sur votre serveur

1. Décompressez l'archive dans `/root/koya-fluxer` :
   ```bash
   unzip koya-fluxer-v2.zip -d /root/koya-fluxer
   cd /root/koya-fluxer/koya-fluxer
   cp .env.example .env
   nano .env
   ```
2. Renseignez `FLUXER_BOT_TOKEN`, `FLUXER_CLIENT_ID`, `FLUXER_CLIENT_SECRET`, et modifiez les mots de passe dans `.env`.
3. Lancez la stack Docker :
   ```bash
   docker compose up -d --build
   ```
4. Dans **Plesk**, créez le sous-domaine `koya.s3r.space` (avec SSL Let's Encrypt) et ajoutez dans **Directives supplémentaires d'Apache** :
   ```apache
   ProxyPreserveHost On
   ProxyRequests Off
   RequestHeader set X-Forwarded-Proto "https"
   RequestHeader set X-Forwarded-Port "443"
   RequestHeader set X-Real-IP %{REMOTE_ADDR}s

   ProxyPass / http://127.0.0.1:8085/
   ProxyPassReverse / http://127.0.0.1:8085/
   ```

## Suivi GitHub / YouTube / Twitch / Kick / TikTok

Section dashboard **Suivi (GH/YT/Live)** pour ajouter des sources. Le bot interroge les sources toutes les ~3 minutes.

Variables d'environnement optionnelles (dans `.env`) :

```env
GITHUB_TOKEN=ghp_xxx                 # quota API GitHub plus élevé
TWITCH_CLIENT_ID=xxx
TWITCH_CLIENT_SECRET=xxx             # requis pour les alertes live Twitch
```

Identifiants attendus :
- **GitHub** : `owner/repo` (options releases / commits)
- **YouTube** : Channel ID `UCxxxx` (préféré) ou username
- **Twitch** : login (ex: `xqc`)
- **Kick** : slug (ex: `xqc`)
- **TikTok** : username (scraping non officiel, peut échouer)
