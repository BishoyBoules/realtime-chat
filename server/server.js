import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const PRIVATE_LIMIT = 2;
const GROUP_LIMIT = 20;
const MAX_HISTORY = 50;
// Hard limit for every event, typing included. The client slows people down
// well before this, so only someone bypassing the page reaches it.
const RATE_LIMIT = 15;
const RATE_WINDOW = 5_000;
const RECONNECT_GRACE = 60_000; // keep a dropped person's place for 1 minute

const server = http.createServer((req, res) => {
  res.end("server is running");
});

const wsServer = new WebSocketServer({ server });

// room name -> { group, members: Map(userId -> { socket, timer }), history: [] }
const rooms = new Map();

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function send(socket, data) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}

// Tell the client why before closing. Proxies can drop WebSocket close codes.
function closeWithReason(socket, reason) {
  send(socket, { type: "closed", reason });
  socket.close();
}

function broadcast(room, data, exceptId) {
  room.members.forEach((member, id) => {
    if (id !== exceptId) send(member.socket, data);
  });
}

function broadcastOnline(room) {
  const count = [...room.members.values()].filter((m) => !m.timer).length;
  broadcast(room, { type: "online", count });
}

function removeMember(roomName, userId) {
  const room = rooms.get(roomName);
  if (!room) return;
  clearTimeout(room.members.get(userId)?.timer);
  room.members.delete(userId);
  // In a private chat, whoever takes this place must not read the old messages.
  if (!room.group) room.history = [];
  if (room.members.size === 0) rooms.delete(roomName);
  else broadcastOnline(room);
}

wsServer.on("connection", (socket) => {
  let me = null; // { id, name, roomName } after joining
  let recent = []; // times of this connection's recent events

  function tooFast() {
    const now = Date.now();
    recent = recent.filter((time) => now - time < RATE_WINDOW);
    if (recent.length >= RATE_LIMIT) return true;
    recent.push(now);
    return false;
  }

  function join(msg) {
    const id = clean(msg.userId, 64);
    const name = clean(msg.name, 30);
    const roomName = clean(msg.room, 50).toLowerCase();
    if (!id || !name || !roomName) return;

    // The first person in decides the type. Everyone after them gets that type.
    const room = rooms.get(roomName) ?? {
      group: msg.group === true,
      members: new Map(),
      history: [],
    };
    const limit = room.group ? GROUP_LIMIT : PRIVATE_LIMIT;
    const previous = room.members.get(id);

    if (!previous && room.members.size >= limit) {
      closeWithReason(socket, "full");
      return;
    }

    rooms.set(roomName, room);
    clearTimeout(previous?.timer);
    room.members.set(id, { socket, timer: null });
    if (previous) closeWithReason(previous.socket, "replaced");
    me = { id, name, roomName };

    send(socket, {
      type: "history",
      group: room.group,
      messages: room.history,
    });
    broadcastOnline(room);
  }

  socket.on("message", (raw) => {
    if (tooFast()) return;

    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (!me) {
      if (msg?.type === "join") join(msg);
      return;
    }

    const room = rooms.get(me.roomName);
    if (room?.members.get(me.id)?.socket !== socket) return;

    if (msg?.type === "leave") {
      removeMember(me.roomName, me.id);
      return;
    }

    if (msg?.type === "typing") {
      broadcast(room, { type: "typing", name: me.name }, me.id);
      return;
    }

    const text = clean(msg?.text, 500);
    if (!text) return;

    const message = {
      id: crypto.randomUUID(),
      senderId: me.id,
      name: me.name,
      text,
      time: Date.now(),
    };
    room.history.push(message);
    if (room.history.length > MAX_HISTORY) room.history.shift();
    broadcast(room, { type: "message", message });
  });

  socket.on("close", () => {
    if (!me) return;
    const { id, roomName } = me;
    const room = rooms.get(roomName);
    const member = room?.members.get(id);
    if (member?.socket !== socket) return; // left, or already reconnected
    member.timer = setTimeout(
      () => removeMember(roomName, id),
      RECONNECT_GRACE,
    );
    broadcastOnline(room);
  });

  socket.on("error", console.error);
});

const port = process.env.PORT || 8080;
server.listen(port, () => console.log(`listening on ${port}`));
