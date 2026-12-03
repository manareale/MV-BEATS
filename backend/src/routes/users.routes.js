import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getUsers, updateUser } from '../controllers/users.controller.js';

const router = Router();
router.get('/', requireAuth, requireRole('admin'), getUsers);
router.put('/:id', requireAuth, updateUser);
export default router;