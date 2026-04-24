import { Router } from 'express';
import { getMarketFeed } from '../controllers/marketController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', authMiddleware, getMarketFeed);

export default router;
