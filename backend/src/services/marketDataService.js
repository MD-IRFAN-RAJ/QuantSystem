import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

let lastPrice = 64000;

function randomWalk(current) {
  const changePercent = (Math.random() - 0.5) * 0.012;
  return Number((current * (1 + changePercent)).toFixed(2));
}

export function generateMarketTick() {
  lastPrice = randomWalk(lastPrice);

  return {
    id: uuidv4(),
    symbol: env.marketSymbol,
    price: lastPrice,
    volume: Number((Math.random() * 10 + 1).toFixed(4)),
    ts: new Date().toISOString()
  };
}

export async function persistMarketTick(tick) {
  await query(
    'INSERT INTO market_data (id, symbol, price, volume, recorded_at) VALUES ($1, $2, $3, $4, $5)',
    [tick.id, tick.symbol, tick.price, tick.volume, tick.ts]
  );
}

export async function getRecentMarketData(limit = 100) {
  const result = await query(
    'SELECT id, symbol, price, volume, recorded_at FROM market_data ORDER BY recorded_at DESC LIMIT $1',
    [limit]
  );

  return result.rows;
}
