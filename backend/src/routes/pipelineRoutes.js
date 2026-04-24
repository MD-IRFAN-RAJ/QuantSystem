import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { getTelemetry } from '../controllers/pipelineController.js';

const router = Router();

router.get('/telemetry', authMiddleware, getTelemetry);

export default router;
