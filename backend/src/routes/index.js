import { Router } from 'express';
import authRoutes from './authRoutes.js';
import marketRoutes from './marketRoutes.js';
import strategyRoutes from './strategyRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import platformRoutes from './platformRoutes.js';
import backtestingRoutes from './backtestingRoutes.js';
import pipelineRoutes from './pipelineRoutes.js';
import { healthCheck } from '../controllers/healthController.js';

const router = Router();

router.get('/health', healthCheck);
router.use('/auth', authRoutes);
router.use('/market', marketRoutes);
router.use('/strategies', strategyRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/platforms', platformRoutes);
router.use('/backtesting', backtestingRoutes);
router.use('/pipeline', pipelineRoutes);

export default router;
