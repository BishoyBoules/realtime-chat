import { useEffect, useRef, useState } from "react";
import { useChat } from "./useChat";

function formatTime(time) {
  return new Date(time).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ChatRoom({ user, onLeave }) {
  const [text, setText] = useState("");
  const bottomRef = useRef(null);
  const lastTypingRef = useRef(0);
  const { messages, connected, online, typing, send } = useChat(
    import.meta.env.VITE_WS_URL || "ws://localhost:8080",
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleTextChange(e) {
    setText(e.target.value);
    const now = Date.now();
    if (e.target.value && now - lastTypingRef.current > 1500) {
      lastTypingRef.current = now;
      send({ type: "typing", name: user.name });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (send({ senderId: user.id, name: user.name, text })) {
      setText("");
      lastTypingRef.current = 0;
    }
  }

  return (
    <main className="chat">
      <header className="chat-header">
        <div>
          <h1>Realtime chat</h1>
          <p className={connected ? "status status-on" : "status"}>
            {connected
              ? `${online} online`
              : "Connecting, this can take a minute..."}
          </p>
        </div>
        <button className="link-button" onClick={onLeave}>
          Leave
        </button>
      </header>

      <ul className="messages">
        {messages.length === 0 && (
          <li className="empty">No messages yet. Say hello.</li>
        )}
        {messages.map((m, i) => {
          const mine = m.senderId === user.id;
          const startsGroup = messages[i - 1]?.senderId !== m.senderId;
          return (
            <li
              key={m.id}
              className={`message ${mine ? "mine" : ""} ${startsGroup ? "starts-group" : ""}`}
            >
              {!mine && startsGroup && (
                <span className="author" dir="auto">
                  {m.name}
                </span>
              )}
              <div className="bubble">
                <p dir="auto">{m.text}</p>
                <time dateTime={new Date(m.time).toISOString()}>
                  {formatTime(m.time)}
                </time>
              </div>
            </li>
          );
        })}
        <li ref={bottomRef} />
      </ul>

      <p className="typing" aria-live="polite">
        {typing.length > 0 && `${typing.join(", ")} typing...`}
      </p>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          className="field"
          dir="auto"
          maxLength={500}
          placeholder="Type a message"
          aria-label="Message"
          value={text}
          onChange={handleTextChange}
        />
        <button className="button" disabled={!connected || !text.trim()}>
          Send
        </button>
      </form>
    </main>
  );
}
