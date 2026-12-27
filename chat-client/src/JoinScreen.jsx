import { useState } from "react";

export default function JoinScreen({ onJoin }) {
  const [name, setName] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (name.trim()) onJoin(name.trim());
  }

  return (
    <main className="join">
      <form className="join-card" onSubmit={handleSubmit}>
        <h1>Realtime chat</h1>
        <label htmlFor="name">What should people call you?</label>
        <input
          id="name"
          className="field"
          dir="auto"
          maxLength={30}
          autoComplete="nickname"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="button" disabled={!name.trim()}>
          Join chat
        </button>
      </form>
    </main>
  );
}
