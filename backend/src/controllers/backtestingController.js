import { asyncHandler } from '../utils/apiError.js';
import { runBacktest } from '../services/backtestService.js';

export const runBacktesting = asyncHandler(async (req, res) => {
  const report = await runBacktest(req.body || {});
  res.status(200).json({ success: true, data: report });
});
