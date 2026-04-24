import { redisClient } from '../config/redis.js';
import { asyncHandler } from '../utils/apiError.js';
import { getRecentMarketData } from '../services/marketDataService.js';
import { evaluateStrategies } from '../services/strategyEngineService.js';
import { buildRecommendation } from '../services/recommendationEngineService.js';

export const latestRecommendation = asyncHandler(async (req, res) => {
  if (redisClient.status === 'ready') {
    const cached = await redisClient.get('latest:recommendation');
    if (cached) {
      return res.status(200).json({ success: true, cache: true, data: JSON.parse(cached) });
    }
  }

  const recent = await getRecentMarketData(30);
  const strategies = evaluateStrategies(recent);
  const recommendation = buildRecommendation(strategies, { volatility: 0.21, drawdown: 0.14 });

  return res.status(200).json({ success: true, cache: false, data: recommendation });
});
