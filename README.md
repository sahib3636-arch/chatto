# Chatto — WhatsApp-style account-free chat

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

## Deploy
The app is a single Node.js process. It works on any host that supports WebSockets
(e.g. Render, Railway, Fly.io, Heroku, or the included e2b live preview).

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
