function Live({ id }) {
  const [v, setV] = useState(null);

  useEffect(() => {
    setV(null);
    const ws = new WebSocket(`wss://api.example/x/${id}`);

    ws.onmessage = (e) => {
      try {
        setV(JSON.parse(e.data).value);
      } catch {
        console.error("Invalid message");
      }
    };
    ws.onerror = () => console.error("WebSocket error");

    return () => {
      ws.onmessage = null;
      ws.close();
    };
  }, [id]);

  return <span>{v ?? "—"}</span>;
}
