/* global io */
(function () {
  const socket = io();
  let roomId = null;
  const myId = Math.random().toString(36).slice(2);
  let typingTimer = null;
  let peerTyping = false;

  // --- Elements ---
  const $ = (id) => document.getElementById(id);
  const startScreen = $('startScreen');
  const chatScreen = $('chatScreen');
  const messagesEl = $('messages');
  const textInput = $('textInput');
  const sendBtn = $('sendBtn');
  const attachBtn = $('attachBtn');
  const fileInput = $('fileInput');
  const peerStatus = $('peerStatus');
  const typingIndicator = $('typingIndicator');
  const shareToast = $('shareToast');
  const shareLink = $('shareLink');
  const codeInput = $('codeInput');

  function getRoom() {
    return new URLSearchParams(location.search).get('room');
  }

  function fmtTime(ts) {
    const d = new Date(ts || Date.now());
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function scrollDown() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // --- Render a message bubble ---
  function appendMessage(m) {
    const wrap = document.createElement('div');
    const mine = m.senderId === myId;
    wrap.className = 'msg ' + (mine ? 'me' : 'them');

    if (m.type === 'image' || m.type === 'video') {
      const media = document.createElement(m.type);
      media.src = m.url;
      media.controls = m.type === 'video';
      media.autoplay = false;
      wrap.appendChild(media);
    } else if (m.type === 'file') {
      const a = document.createElement('a');
      a.href = m.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = '📎 ' + (m.name || 'file');
      wrap.appendChild(a);
    } else {
      const t = document.createElement('div');
      t.textContent = m.text || '';
      wrap.appendChild(t);
    }

    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = fmtTime(m.ts);
    wrap.appendChild(time);

    messagesEl.appendChild(wrap);
    scrollDown();
  }

  function appendSystem(text) {
    const el = document.createElement('div');
    el.className = 'system';
    el.textContent = text;
    messagesEl.appendChild(el);
    scrollDown();
  }

  // --- Send helpers ---
  function sendText() {
    const text = textInput.value.trim();
    if (!text) return;
    textInput.value = '';
    socket.emit('typing', false);
    const msg = { type: 'text', text, senderId: myId };
    appendMessage(Object.assign({ ts: Date.now() }, msg));
    socket.emit('message', msg);
  }

  async function sendFile(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    appendSystem('Uploading ' + file.name + '…');
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      const msg = {
        type: data.type,
        url: data.url,
        name: data.name,
        senderId: myId
      };
      appendMessage(Object.assign({ ts: Date.now() }, msg));
      socket.emit('message', msg);
    } catch (e) {
      appendSystem('Upload failed 😕');
    }
  }

  // --- Socket events ---
  socket.on('message', (m) => appendMessage(m));
  socket.on('system', (m) => appendSystem(m.text));
  socket.on('presence', ({ count }) => {
    if (count >= 2) {
      peerStatus.textContent = 'online';
    } else {
      peerStatus.textContent = 'waiting for your friend to join…';
    }
  });
  socket.on('typing', (isTyping) => {
    peerTyping = !!isTyping;
    typingIndicator.classList.toggle('hidden', !peerTyping);
    if (peerTyping) scrollDown();
  });

  // --- Wire up UI ---
  sendBtn.addEventListener('click', sendText);
  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendText();
    if (e.key !== 'Enter') {
      socket.emit('typing', true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => socket.emit('typing', false), 1500);
    }
  });

  attachBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) sendFile(file);
    fileInput.value = '';
  });

  // --- Start screen actions ---
  async function startNewChat() {
    const res = await fetch('/api/new-room');
    const { room } = await res.json();
    const url = location.origin + location.pathname + '?room=' + room;
    history.replaceState(null, '', '?room=' + room);
    roomId = room;
    enterChat();
    openShare(url);
  }

  function joinByCode() {
    let val = (codeInput.value || '').trim();
    if (!val) return;
    // accept full link or raw code
    const match = val.match(/room=([a-f0-9]+)/i);
    const code = match ? match[1] : val.replace(/[^a-f0-9]/gi, '');
    if (code) {
      history.replaceState(null, '', '?room=' + code);
      roomId = code;
      enterChat();
    }
  }

  $('createBtn').addEventListener('click', startNewChat);
  $('joinBtn').addEventListener('click', joinByCode);
  codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinByCode(); });
  $('backBtn').addEventListener('click', () => {
    location.href = location.pathname;
  });

  // --- Share toast ---
  function openShare(url) {
    shareLink.textContent = url;
    shareToast.classList.remove('hidden');
  }
  $('shareBtn').addEventListener('click', () => {
    if (roomId) openShare(location.origin + location.pathname + '?room=' + roomId);
  });
  $('copyLinkBtn').addEventListener('click', () => {
    navigator.clipboard?.writeText(shareLink.textContent).then(
      () => { $('copyLinkBtn').textContent = 'Copied!'; setTimeout(() => ($('copyLinkBtn').textContent = 'Copy link'), 1500); },
      () => {}
    );
  });
  $('closeToastBtn').addEventListener('click', () => shareToast.classList.add('hidden'));

  // --- Enter chat mode ---
  function enterChat() {
    startScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');
    messagesEl.innerHTML = '';
    appendSystem('Share the link so your friend can join this private room.');
    socket.emit('join', roomId, (data) => {
      (data.messages || []).forEach(appendMessage);
    });
  }

  // --- Boot ---
  const existing = getRoom();
  if (existing) {
    roomId = existing;
    enterChat();
  } else {
    startScreen.classList.remove('hidden');
  }
})();
