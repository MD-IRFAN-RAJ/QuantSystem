import { asyncHandler } from '../utils/apiError.js';
import { getRecentMarketData } from '../services/marketDataService.js';

export const getMarketFeed = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 50);
  const data = await getRecentMarketData(limit);
  res.status(200).json({ success: true, data });
});
