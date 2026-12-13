# Chatto — WhatsApp-style account-free chat

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/sahib3636-arch/chatto)

A lightweight, real-time chat app where **two people can talk and share photos & videos
without any account, phone number, or sign-up**. One person creates a room and shares a
link; the other opens it. That's it.

## Features
- 💬 Real-time 1-on-1 messaging (Socket.IO / WebSockets)
- 🖼️ Share **pictures** and 🎥 **videos** by uploading them directly
- 🔗 Join via a single shareable link or room code — no registration
- 👀 Live "online / waiting" presence + typing indicator
- 💾 Messages & media persist per room (saved on the server)

## How it works
1. Open the app → click **Start a new chat**.
2. Copy the link and send it to a friend.
3. When they open it, you're connected — chat and share media freely.

## Run it locally
```bash
npm install
npm start
# open http://localhost:3000
```

## Deploy (24/7, free)

GitHub Actions **cannot** host a public always-on WebSocket server (ephemeral
runners, 6h cap, no public URL). The app must run on real infrastructure; GitHub
is used as the control plane (auto-deploy on push + a keep-alive ping).

**Recommended: Render (free, no credit card, supports WebSockets)**

1. Sign up at https://render.com (free).
2. **New → Web Service → Connect GitHub → select this repo.**
   Render auto-detects `render.yaml` (Docker, free plan, auto-deploy on push).
3. Click **Create Web Service**. Within ~2 min your app is live at
   `https://chatto-xxxx.onrender.com`.
4. **Prevent sleep:** in this repo go to
   *Settings → Secrets and variables → Actions* and add:
   - `APP_URL` = your Render URL (e.g. `https://chatto-xxxx.onrender.com`)
   - `RENDER_DEPLOY_HOOK` = the Deploy Hook URL from
     *Render Service → Settings → Deploy Hook* (optional but makes push→deploy explicit).
   The `Keep Alive` workflow then pings the app every 10 min so the free tier
   never spins down → effective 24/7 uptime.

That's it — every `git push` to `main` now rebuilds and redeploys automatically,
and the app stays up around the clock.

**Other hosts** (all read the same `Dockerfile`):
- **Railway** — `railway.json` friendly; connect repo, deploy. (Free trial, then paid.)
- **Fly.io** — `fly launch` + `fly deploy`. (Free tier, needs payment method.)
- **Oracle Always-Free VM** — truly always-on, no sleep, needs a card for signup.
- **Heroku / Koyeb / DigitalOcean App Platform** — connect the GitHub repo and deploy.

> ⚠️ **Storage note:** uploaded media and chat history live on the server's local
> disk. On Render's free tier the filesystem is **ephemeral** (resets on each
> deploy/restart), so media won't survive redeploys. For durable media, point
> uploads at object storage (Cloudflare R2 / AWS S3 / Supabase) — happy to wire
> that up if you want it.

## Project structure
```
server.js          # Express + Socket.IO server, upload & room handling
public/index.html  # UI markup
public/style.css   # WhatsApp-like styling
public/client.js   # Real-time client logic
uploads/           # Uploaded media (served statically)
data/rooms.json    # Per-room message history
```

## Configuration
- `PORT` — server port (default `3000`)
- Upload size limit is 200 MB per file (edit `server.js` to change).

> Note: This is a simple, unmoderated peer-to-peer-style room. For production use,
> add authentication, rate limiting, and media scanning as needed.
