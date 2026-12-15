import express from 'express';
import { listUsers, updateUserRole } from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { checkInboxAccess, listContacts, updateContact } from '../controllers/contactController.js';

const router = express.Router();
const inboxAccess = [protect, requireAdmin, checkInboxAccess];
router.get('/contact', inboxAccess, listContacts);
router.patch('/contact/:id', inboxAccess, updateContact);
router.get('/users', protect, requireAdmin, listUsers);
router.put('/users/:id', protect, requireAdmin, updateUserRole);
router.put('/users/:id/role', protect, requireAdmin, updateUserRole);

export default router;
