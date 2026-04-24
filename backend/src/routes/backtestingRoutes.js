import { Router } from 'express';
import { runBacktesting } from '../controllers/backtestingController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/run', authMiddleware, runBacktesting);

export default router;
