import { Router } from 'express';
import { getStrategies, runStrategies } from '../controllers/strategyController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', authMiddleware, getStrategies);
router.post('/run', authMiddleware, runStrategies);

export default router;
