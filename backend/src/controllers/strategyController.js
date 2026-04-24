import { asyncHandler } from '../utils/apiError.js';
import { getRecentMarketData } from '../services/marketDataService.js';
import { evaluateStrategies, listStrategies } from '../services/strategyEngineService.js';

export const getStrategies = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: listStrategies() });
});

export const runStrategies = asyncHandler(async (req, res) => {
  const ticks = await getRecentMarketData(40);
  const output = evaluateStrategies(ticks);
  res.status(200).json({ success: true, data: output });
});
