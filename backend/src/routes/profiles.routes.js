import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getProfiles, createProfile } from '../controllers/profiles.controller.js';

const router = Router();
router.get('/', requireAuth, getProfiles);
router.post('/', requireAuth, createProfile);
export default router;