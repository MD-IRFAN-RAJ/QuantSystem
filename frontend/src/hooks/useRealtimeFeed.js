import { useEffect, useRef, useState } from 'react';

export function useRealtimeFeed() {
  const [connected, setConnected] = useState(false);
  const [marketTicks, setMarketTicks] = useState([]);
  const [signals, setSignals] = useState([]);
  const [recommendationPayload, setRecommendationPayload] = useState(null);
  const [socketError, setSocketError] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => setConnected(true);

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'market.tick') {
          setMarketTicks((prev) => [message.payload, ...prev].slice(0, 80));
        }
        if (message.type === 'strategy.signals') {
          setSignals(message.payload);
        }
        if (message.type === 'recommendation.update') {
          setRecommendationPayload(message.payload);
        }
      } catch {
        setSocketError('Realtime payload parsing failed');
      }
    };

    ws.onerror = () => setSocketError('WebSocket connection failed');
    ws.onclose = () => setConnected(false);

    return () => ws.close();
  }, []);

  return {
    connected,
    marketTicks,
    signals,
    recommendationPayload,
    socketError
  };
}
