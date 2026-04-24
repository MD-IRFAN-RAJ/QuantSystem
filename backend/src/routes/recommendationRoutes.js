import { Router } from 'express';
import { latestRecommendation } from '../controllers/recommendationController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/latest', authMiddleware, latestRecommendation);

export default router;
