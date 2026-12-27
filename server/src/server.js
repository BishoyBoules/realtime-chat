// import movieRoutes from "./routes/movieRoutes.js";
// import express from "express";

// // import routes

// const app = express();

// app.use("/movies", movieRoutes);

// app.get("/hello", (req, res) => {
//   res.json({ message: "hello y kwkb" });
// });

// const port = 5001;

// const server = app.listen(port, () => {
//   console.log(`server is running on ${port}`);
// }); connection.send("ay 7aga")

import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const server = http.createServer((req, res) => {
  res.end("server is running");
});

const wsServer = new WebSocketServer({ server });

function broadcast(data, except) {
  const text = JSON.stringify(data);
  wsServer.clients.forEach((client) => {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(text);
    }
  });
}

const history = [];

function broadcastOnline() {
  broadcast({ type: "online", count: wsServer.clients.size });
}

wsServer.on("connection", (socket) => {
  socket.send(JSON.stringify({ type: "history", messages: history }));
  broadcastOnline();

  socket.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg?.type === "typing") {
      const name = String(msg.name || "Guest").slice(0, 30);
      broadcast({ type: "typing", name }, socket);
      return;
    }
    if (typeof msg?.text !== "string" || !msg.text.trim()) return;

    const message = {
      id: crypto.randomUUID(),
      name: String(msg.name || "Guest").slice(0, 30),
      text: msg.text.trim().slice(0, 500),
      time: Date.now(),
    };

    history.push(message);
    if (history.length > 50) history.shift();
    broadcast({ type: "message", message });
  });

  socket.on("close", broadcastOnline);
  socket.on("error", console.error);
});

server.listen(8080, () => console.log("listening on 8080"));
