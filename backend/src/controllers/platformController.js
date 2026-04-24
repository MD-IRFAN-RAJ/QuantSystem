import { redisClient } from '../config/redis.js';
import { asyncHandler } from '../utils/apiError.js';
import { computeBestExecution, simulatePlatformMetrics } from '../services/platformService.js';

export const comparePlatforms = asyncHandler(async (req, res) => {
  const metrics = simulatePlatformMetrics();
  const amount = Number(req.query.amount || 100000);
  const expectedReturnPct = Number(req.query.expectedReturnPct || 1.2);
  const result = computeBestExecution({ amount, expectedReturnPct }, metrics);

  if (redisClient.status === 'ready') {
    await redisClient.set('latest:execution', JSON.stringify(result), 'EX', 20);
  }

  res.status(200).json({ success: true, data: result });
});
