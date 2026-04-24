import { asyncHandler } from '../utils/apiError.js';
import { getPipelineTelemetry } from '../services/pipelineTelemetryService.js';

export const getTelemetry = asyncHandler(async (req, res) => {
  const data = await getPipelineTelemetry();
  res.status(200).json({ success: true, data });
});
