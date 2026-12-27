import { useState } from "react";
import ChatRoom from "./ChatRoom";
import JoinScreen from "./JoinScreen";

function loadUser() {
  try {
    return JSON.parse(sessionStorage.getItem("chat-user"));
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadUser);

  function handleJoin(name) {
    const newUser = { id: crypto.randomUUID(), name };
    sessionStorage.setItem("chat-user", JSON.stringify(newUser));
    setUser(newUser);
  }

  function handleLeave() {
    sessionStorage.removeItem("chat-user");
    setUser(null);
  }

  return user ? (
    <ChatRoom user={user} onLeave={handleLeave} />
  ) : (
    <JoinScreen onJoin={handleJoin} />
  );
}
