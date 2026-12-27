import { useEffect, useRef, useState } from "react";
import { useChat } from "./useChat";

const MAX_MESSAGES = 5; // per window
const WINDOW = 5000;

// How many seconds until another message is allowed (0 = send now).
function secondsToWait(sentTimes) {
  const now = Date.now();
  const recent = sentTimes.filter((time) => now - time < WINDOW);
  if (recent.length < MAX_MESSAGES) return 0;
  return Math.ceil((recent[0] + WINDOW - now) / 1000);
}

function formatTime(time) {
  return new Date(time).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ChatRoom({ user, onLeave }) {
  const [text, setText] = useState("");
  const [wait, setWait] = useState(0); // seconds until the held message goes out
  const bottomRef = useRef(null);
  const lastTypingRef = useRef(0);
  const sentTimesRef = useRef([]);
  const countdownRef = useRef(null);
  const { messages, connected, online, typing, group, closedReason, send } =
    useChat(import.meta.env.VITE_WS_URL || "ws://localhost:8080", user);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => clearInterval(countdownRef.current), []);

  function handleTextChange(e) {
    setText(e.target.value);
    const now = Date.now();
    if (e.target.value && now - lastTypingRef.current > 1500) {
      lastTypingRef.current = now;
      send({ type: "typing" });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() || wait > 0) return;

    let left = secondsToWait(sentTimesRef.current);
    if (left === 0) {
      sendNow();
      return;
    }

    // Too fast: hold this message, count down, then send it.
    setWait(left);
    countdownRef.current = setInterval(() => {
      left -= 1;
      setWait(left);
      if (left === 0) {
        clearInterval(countdownRef.current);
        sendNow();
      }
    }, 1000);
  }

  function sendNow() {
    if (!send({ text })) return; // offline: the text stays in the box
    sentTimesRef.current = [...sentTimesRef.current, Date.now()].slice(
      -MAX_MESSAGES,
    );
    lastTypingRef.current = 0;
    setText("");
  }

  function handleLeave() {
    send({ type: "leave" });
    onLeave();
  }

  if (closedReason) {
    return (
      <main className="join">
        <div className="join-card">
          <h1>
            {closedReason === "full" ? "This chat is full" : "Chat moved"}
          </h1>
          <p>
            {closedReason === "full"
              ? "No places are left in this chat. Try another chat name."
              : "You opened this chat in another tab."}
          </p>
          <button className="button" onClick={onLeave}>
            Back
          </button>
        </div>
      </main>
    );
  }

  let status = "Connecting, this can take a minute...";
  if (connected && group) {
    status = `${online} online`;
  } else if (connected) {
    status =
      online > 1 ? "Both of you are here" : "Waiting for the other person";
  }

  return (
    <main className="chat">
      <header className="chat-header">
        <div>
          <h1 dir="auto">{user.room}</h1>
          <p
            className={online > 1 && connected ? "status status-on" : "status"}
          >
            {status}
          </p>
        </div>
        <button className="link-button" onClick={handleLeave}>
          Leave
        </button>
      </header>

      <ul className="messages">
        {messages.length === 0 && (
          <li className="empty">
            No messages yet. Share the chat name to start.
          </li>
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
        {wait > 0
          ? `Slow down a little. Your message will be sent in ${wait}s.`
          : typing.length > 0 && `${typing.join(", ")} typing...`}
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
          readOnly={wait > 0}
        />
        <button className="button" disabled={!connected || !text.trim() || wait > 0}>
          Send
        </button>
      </form>
    </main>
  );
}
