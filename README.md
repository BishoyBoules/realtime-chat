# Realtime chat

A chat app where each conversation has a name. Share the name with one person for a private chat, or with a group of up to 20.

**Live demo:** https://realtime-chat-seven-dun.vercel.app/

> The server runs on a free plan and sleeps when idle, so the first connection can take about a minute.

![A group chat](./screenshot.png)

## Features

- Private chats for two people, or groups of up to 20
- Reconnects by itself and restores recent messages
- Shows who is typing and who is online
- Holds messages with a countdown when someone sends too fast
- Arabic and English messages, each in the right direction
- Dark mode, and a layout that works on phones

## Built with

- **Client:** React, Vite, plain CSS
- **Server:** Node.js with [`ws`](https://github.com/websockets/ws), no framework
- **Hosting:** Vercel (client), Render (server)

## How it works

The client opens one WebSocket and sends a `join` event with a chat name. After that, both sides exchange small JSON events, each with a `type`.

| Event | From | Purpose |
| --- | --- | --- |
| `join` | Client | Enter a chat by name |
| `leave` | Client | Give up the place right away |
| `typing` | Both | Show that someone is typing |
| `history` | Server | Recent messages, sent after joining |
| `message` | Server | A new message |
| `online` | Server | How many people are connected |
| `closed` | Server | Why the connection was refused |

## Decisions worth explaining

**Reconnecting.** Browsers don't reopen a closed WebSocket. The `useChat` hook retries with exponential backoff, from 1 to 10 seconds. The server keeps a dropped person's place for a minute, so a refresh doesn't lock them out.

**Privacy between visitors.** When someone leaves a private chat, the server clears its history. The next person to use that name can't read the old messages.

**Rate limiting in two places.** The client holds the sixth message in five seconds and shows a countdown, so nothing is lost. The server has its own higher limit, because anyone can skip the page and talk to it directly.

**A bug that only appeared in production.** The server first reported "chat is full" with a WebSocket close code. It worked locally, but the deployed client never acted on it and kept reconnecting. The server now sends the reason as a normal message before closing.

## Limits

- Messages live in memory. They are lost when the server restarts or sleeps.
- There are no accounts. Anyone who knows a chat name can join while there is a free place.
- Messages are encrypted in transit, but not end to end.

## Run it locally

You need a recent version of Node.js.

```bash
git clone https://github.com/BishoyBoules/realtime-chat.git
cd realtime-chat/server
npm install
npm run dev
```

In a second terminal:

```bash
cd realtime-chat/chat-client
npm install
npm run dev
```

The client connects to `ws://localhost:8080` by default. Set `VITE_WS_URL` to use another server.
