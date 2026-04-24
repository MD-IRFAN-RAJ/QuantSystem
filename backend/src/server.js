import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { dbPool } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { initSocketServer } from './websocket/socketServer.js';
import { startOrchestrator, stopOrchestrator } from './services/orchestratorService.js';

const httpServer = http.createServer(app);

async function start() {
  try {
    await dbPool.query('SELECT 1');
    logger.info('PostgreSQL connected');
  } catch (err) {
    logger.warn('PostgreSQL unavailable at startup', { message: err.message });
  }

  try {
    await connectRedis();
  } catch (err) {
    logger.warn('Redis unavailable at startup', { message: err.message });
  }

  initSocketServer(httpServer);
  startOrchestrator();

  httpServer.listen(env.port, () => {
    logger.info(`QuantSystem backend listening on ${env.port}`);
  });
}

function shutdown() {
  stopOrchestrator();
  httpServer.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
