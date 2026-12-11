import express from 'express';
import { completeLesson, completeStackLesson, getMyProgress, getProgress, upsertProgress } from '../controllers/progressController.js';
import { protect, protectSelfOrAdmin } from '../middleware/auth.js';

const router = express.Router();
router.get('/me', protect, getMyProgress);
router.put('/me/stack-lesson', protect, completeStackLesson);
router.put('/me/lessons/:lessonId', protect, completeLesson);
router.get('/:userId', protect, protectSelfOrAdmin, getProgress);
router.put('/:userId', protect, protectSelfOrAdmin, upsertProgress);

export default router;
