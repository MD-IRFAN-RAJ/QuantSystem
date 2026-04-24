import winston from 'winston';
import { env } from './env.js';

const level = env.nodeEnv === 'production' ? 'info' : 'debug';

export const logger = winston.createLogger({
  level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'quantsystem-backend' },
  transports: [new winston.transports.Console()]
});
