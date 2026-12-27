import { useState } from "react";
import ChatRoom from "./ChatRoom";
import JoinScreen from "./JoinScreen";

function loadUser() {
  try {
    const user = JSON.parse(sessionStorage.getItem("chat-user"));
    return user?.room ? user : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadUser);

  function handleJoin(name, room, group) {
    const newUser = { id: crypto.randomUUID(), name, room, group };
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
