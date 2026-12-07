import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { signUp, login, logout } from '../controllers/auth.controller.js';

const router = Router();
router.post('/sign-up', signUp);
router.post('/login', login);
router.post('/logout', requireAuth, logout);
export default router;