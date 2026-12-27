import { useEffect, useRef, useState } from "react";

export function useChat(url, user) {
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState(0);
  const [typing, setTyping] = useState([]);
  const [group, setGroup] = useState(false);
  const [closedReason, setClosedReason] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    let stopped = false;
    let attempts = 0;
    let timer;

    const typingTimers = new Map();

    function stopTyping(name) {
      clearTimeout(typingTimers.get(name));
      typingTimers.delete(name);
      setTyping((prev) => prev.filter((n) => n !== name));
    }

    function connect() {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        attempts = 0;
        ws.send(
          JSON.stringify({
            type: "join",
            userId: user.id,
            name: user.name,
            room: user.room,
            group: user.group,
          }),
        );
      };

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        switch (data.type) {
          case "history":
            setConnected(true); // the server let us in
            setGroup(data.group);
            setMessages(data.messages);
            break;
          case "message":
            stopTyping(data.message.name);
            setMessages((prev) => [...prev, data.message]);
            break;
          case "typing":
            clearTimeout(typingTimers.get(data.name));
            typingTimers.set(
              data.name,
              setTimeout(() => stopTyping(data.name), 3000),
            );
            setTyping((prev) =>
              prev.includes(data.name) ? prev : [...prev, data.name],
            );
            break;
          case "online":
            setOnline(data.count);
            break;
        }
      };
      ws.onclose = (e) => {
        if (stopped) return;
        setConnected(false);
        if (e.code === 4001 || e.code === 4002) {
          setClosedReason(e.code === 4001 ? "full" : "replaced");
          return; // don't reconnect
        }
        const delay = Math.min(1000 * 2 ** attempts, 10000);
        attempts += 1;
        timer = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      wsRef.current?.close();
      typingTimers.forEach((t) => clearTimeout(t));
    };
  }, [url, user]);

  function send(data) {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return false;
    wsRef.current.send(JSON.stringify(data));
    return true;
  }

  return { messages, connected, online, typing, group, closedReason, send };
}
