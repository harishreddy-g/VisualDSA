import express from 'express';
import { createProblem, getProblemBySlug, getProblems, runProblem } from '../controllers/problemController.js';
import { getSubmissions, submitSolution } from '../controllers/submissionController.js';
import { getHint, getAnalysis } from '../controllers/aiController.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { tutorAccess, limitRuns } from '../middleware/practiceLimits.js';

const router = express.Router();

router.get('/', getProblems);
router.get('/:slug', getProblemBySlug);
router.post('/', protect, requireAdmin, createProblem);
router.post('/:slug/run', limitRuns, runProblem);
router.post('/:slug/submit', protect, limitRuns, submitSolution);
router.get('/:slug/submissions', protect, getSubmissions);
router.post('/:slug/hint', tutorAccess, getHint);
router.post('/:slug/analyze', tutorAccess, getAnalysis);

export default router;
