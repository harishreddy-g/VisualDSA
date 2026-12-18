import { perMinute } from '../middleware/practiceLimits.js';
import express from 'express';
import { protect } from '../middleware/auth.js';
import { forgotPassword, login, logout, register, resendVerification, resetPassword, verifySignup } from '../controllers/authController.js';

const router = express.Router();
router.get('/session', protect, (req, res) => {
  res.set('Cache-Control', 'no-store').json({ expiresAt: req.user.exp * 1000 });
});
router.use(perMinute(20,600));
router.post('/register', register);
router.post('/verify-signup', perMinute(6,200), verifySignup);
router.post('/resend-verification', resendVerification);
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
