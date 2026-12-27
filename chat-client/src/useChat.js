import { useEffect, useRef, useState } from "react";

export function useChat(url) {
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState(0);
  const [typing, setTyping] = useState([]);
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
        setConnected(true);
      };

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        switch (data.type) {
          case "history":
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
      ws.onclose = () => {
        if (stopped) return;
        setConnected(false);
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
  }, [url]);

  function send(data) {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return false;
    wsRef.current.send(JSON.stringify(data));
    return true;
  }

  return { messages, connected, online, typing, send };
}
