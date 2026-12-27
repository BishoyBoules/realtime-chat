import { useEffect, useRef, useState } from "react";
import { useChat } from "./useChat";

export default function App() {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const bottomRef = useRef(null);
  const { messages, connected, online, typing, send } = useChat(
    "ws://localhost:8080",
  );
  const lastTypingRef = useRef(0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleTextChange(e) {
    setText(e.target.value);
    const now = Date.now();
    if (e.target.value && now - lastTypingRef.current > 1500) {
      lastTypingRef.current = now;
      send({ type: "typing", name });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (send({ name, text })) setText("");
  }

  return (
    <main style={{ maxWidth: 480, margin: "24px auto", padding: 16 }}>
      <h2>Chat {connected ? `🟢 ${online} online` : "🔴"}</h2>

      <input
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <ul
        style={{
          height: 320,
          overflowY: "auto",
          padding: 0,
          listStyle: "none",
        }}
      >
        {messages.map((m) => (
          <li key={m.id} dir="auto" style={{ marginBottom: 8 }}>
            <strong>{m.name}</strong>{" "}
            <small>{new Date(m.time).toLocaleTimeString()}</small>
            <div>{m.text}</div>
          </li>
        ))}
        <li ref={bottomRef} />
      </ul>
      <small style={{ display: "block", minHeight: 20 }}>
        {typing.length > 0 && `${typing.join(", ")} typing...`}
      </small>

      <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8 }}>
        <input
          dir="auto"
          style={{ flex: 1 }}
          placeholder="Type a message"
          value={text}
          onChange={handleTextChange}
        />
        <button disabled={!connected}>Send</button>
      </form>
    </main>
  );
}
