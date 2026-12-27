import { useState } from "react";

export default function JoinScreen({ onJoin }) {
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");
  const [group, setGroup] = useState(false);
  const ready = name.trim() && room.trim();

  function handleSubmit(e) {
    e.preventDefault();
    if (ready) onJoin(name.trim(), room.trim(), group);
  }

  return (
    <main className="join">
      <form className="join-card" onSubmit={handleSubmit}>
        <h1>Realtime chat</h1>
        <label htmlFor="name">Your name</label>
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
        <label htmlFor="room">Chat name</label>
        <input
          id="room"
          className="field"
          dir="auto"
          maxLength={50}
          autoComplete="off"
          aria-describedby="room-hint"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
        <p id="room-hint" className="hint">
          Share it only with people you want in. Pick one that is hard to guess.
        </p>
        <fieldset className="choices">
          <legend>Who can enter?</legend>
          <label>
            <input
              type="radio"
              name="type"
              checked={!group}
              onChange={() => setGroup(false)}
            />
            Only two people
          </label>
          <label>
            <input
              type="radio"
              name="type"
              checked={group}
              onChange={() => setGroup(true)}
            />
            A group, up to 20
          </label>
          <p className="hint">
            Joining a chat that already exists? Its own setting is used.
          </p>
        </fieldset>
        <button className="button" disabled={!ready}>
          Enter chat
        </button>
      </form>
    </main>
  );
}
