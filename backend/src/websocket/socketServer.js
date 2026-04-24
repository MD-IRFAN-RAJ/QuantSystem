import { WebSocketServer } from 'ws';
import { logger } from '../config/logger.js';

let wss;

export function initSocketServer(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (socket) => {
    logger.info('WebSocket client connected');

    socket.send(
      JSON.stringify({
        type: 'connection.ack',
        payload: { status: 'connected', ts: new Date().toISOString() }
      })
    );

    socket.on('close', () => logger.info('WebSocket client disconnected'));
  });

  return wss;
}

export function broadcast(type, payload) {
  if (!wss) return;

  const serialized = JSON.stringify({ type, payload, ts: new Date().toISOString() });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(serialized);
    }
  });
}
