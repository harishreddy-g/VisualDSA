import express from 'express';
import { practiceCoach } from '../controllers/practiceCoach.js';
import { chat } from '../controllers/aiController.js';
import { homeTutorAccess, tutorAccess } from '../middleware/practiceLimits.js';

const router = express.Router();

router.post('/chat', tutorAccess, chat);
router.post('/practice/:slug', tutorAccess, practiceCoach);
router.post('/home', homeTutorAccess, (req, res) => {
  // The public tutor takes general questions only. Never forward exercise context.
  req.body = { messages: req.body?.messages, context: 'VisualDSA home. Help visitors explore the site and learn DSA concepts.' };
  return chat(req, res);
});

export default router;
