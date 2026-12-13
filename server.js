const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const socketIO = require('socket.io');
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  // Allow the e2b live-preview proxy (and any origin) to upgrade websockets
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---- Persistence: keeps messages/media references per room across restarts ----
let roomsData = {};
try {
  if (fs.existsSync(ROOMS_FILE)) {
    roomsData = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
  }
} catch (e) {
  roomsData = {};
}

function saveRooms() {
  try {
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(roomsData));
  } catch (e) {
    console.error('save error', e);
  }
}

function getRoom(id) {
  if (!roomsData[id]) roomsData[id] = { messages: [] };
  return roomsData[id];
}

// ---- Static files ----
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// ---- Create a new chat room ----
app.get('/api/new-room', (req, res) => {
  const id = crypto.randomBytes(5).toString('hex');
  getRoom(id);
  saveRooms();
  res.json({ room: id });
});

// ---- Chat history for a room ----
app.get('/api/history', (req, res) => {
  const room = req.query.room;
  if (!room) return res.status(400).json({ error: 'room required' });
  res.json({ messages: getRoom(room).messages || [] });
});

// ---- Media upload (pictures & videos) ----
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 12);
    cb(null, crypto.randomBytes(16).toString('hex') + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 } // up to 200 MB per file
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no file' });
  const mime = req.file.mimetype || '';
  let type = 'file';
  if (mime.startsWith('image/')) type = 'image';
  else if (mime.startsWith('video/')) type = 'video';
  else if (mime.startsWith('audio/')) type = 'audio';

  res.json({
    url: '/uploads/' + req.file.filename,
    type,
    name: req.file.originalname || 'file',
    size: req.file.size
  });
});

// ---- Real-time chat ----
io.on('connection', (socket) => {
  let currentRoom = null;

  socket.on('join', (roomId, cb) => {
    if (!roomId) return;
    currentRoom = String(roomId);
    const room = getRoom(currentRoom);
    socket.join(currentRoom);

    const size = io.sockets.adapter.rooms.get(currentRoom)?.size || 0;
    io.to(currentRoom).emit('presence', { count: size });
    if (size === 2) {
      socket.to(currentRoom).emit('system', {
        text: 'Your friend joined. Say hi! 👋',
        ts: Date.now()
      });
    }
    if (typeof cb === 'function') cb({ messages: room.messages || [] });
  });

  socket.on('message', (msg) => {
    if (!currentRoom) return;
    const full = Object.assign(
      { id: crypto.randomBytes(8).toString('hex'), ts: Date.now() },
      msg
    );
    const room = getRoom(currentRoom);
    room.messages.push(full);
    if (room.messages.length > 1000) room.messages.shift(); // cap history
    saveRooms();
    socket.to(currentRoom).emit('message', full);
  });

  socket.on('typing', (isTyping) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit('typing', !!isTyping);
  });

  socket.on('disconnect', () => {
    if (currentRoom) {
      const size = io.sockets.adapter.rooms.get(currentRoom)?.size || 0;
      io.to(currentRoom).emit('presence', { count: size });
      socket.to(currentRoom).emit('system', {
        text: 'The other person left the chat.',
        ts: Date.now()
      });
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('WhatsApp-style chat server running on port ' + PORT);
});
