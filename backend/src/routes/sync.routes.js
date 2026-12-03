import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireProfile } from '../middleware/profile.js';
import { pushSync, pullSync } from '../controllers/sync.controller.js';

const router = Router();

router.use(requireAuth, requireProfile);

router.post('/push', pushSync);
router.get('/pull', pullSync);

export default router;