import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { redisClient } from '../config/redis.js';
import { eventBus, TOPICS } from '../events/eventBus.js';
import { broadcast } from '../websocket/socketServer.js';
import { generateMarketTick, persistMarketTick, getRecentMarketData } from './marketDataService.js';
import { evaluateStrategies } from './strategyEngineService.js';
import { buildRecommendation, persistRecommendation } from './recommendationEngineService.js';
import { simulatePlatformMetrics, computeBestExecution } from './platformService.js';

let timer;

function computeVolatility(values) {
  if (values.length < 2) return 0;
  const returns = [];
  for (let i = 1; i < values.length; i += 1) {
    returns.push((values[i] - values[i - 1]) / values[i - 1]);
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

function computeDrawdown(values) {
  let peak = values[0] || 1;
  let maxDd = 0;
  values.forEach((v) => {
    peak = Math.max(peak, v);
    maxDd = Math.max(maxDd, (peak - v) / peak);
  });
  return maxDd;
}

async function publishCycle() {
  const tick = generateMarketTick();
  await persistMarketTick(tick);
  eventBus.publish(TOPICS.MARKET_TICK, tick);

  const recent = await getRecentMarketData(30);
  const strategies = evaluateStrategies(recent);
  eventBus.publish(TOPICS.STRATEGY_SIGNAL, strategies);

  const prices = recent.map((r) => Number(r.price)).reverse();
  const rec = buildRecommendation(strategies, {
    volatility: computeVolatility(prices),
    drawdown: computeDrawdown(prices)
  });

  const saved = await persistRecommendation({
    userId: null,
    action: rec.action,
    confidence: rec.confidence,
    riskScore: rec.riskScore,
    reason: 'Composite strategy + risk model'
  });

  const platformMetrics = simulatePlatformMetrics();
  const execution = computeBestExecution({ amount: 100000, expectedReturnPct: 1.2 }, platformMetrics);

  if (redisClient.status === 'ready') {
    await redisClient.set('latest:recommendation', JSON.stringify(saved), 'EX', 20);
    await redisClient.set('latest:execution', JSON.stringify(execution), 'EX', 20);
  }

  eventBus.publish(TOPICS.RECOMMENDATION, { recommendation: saved, execution });

  broadcast('market.tick', tick);
  broadcast('strategy.signals', strategies);
  broadcast('recommendation.update', { recommendation: saved, execution });
}

export function startOrchestrator() {
  timer = setInterval(async () => {
    try {
      await publishCycle();
    } catch (err) {
      logger.error('Orchestrator cycle failed', { message: err.message });
    }
  }, env.marketTickMs);

  logger.info('Realtime orchestrator started', { intervalMs: env.marketTickMs });
}

export function stopOrchestrator() {
  if (timer) clearInterval(timer);
}
