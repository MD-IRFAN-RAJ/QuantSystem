import { Router } from 'express';
import { comparePlatforms } from '../controllers/platformController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/compare', authMiddleware, comparePlatforms);

export default router;
