import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireProfile } from '../middleware/profile.js';
import { getFavorites, addFavorite, removeFavorite } from '../controllers/favorites.controller.js';

const router = Router();
router.use(requireAuth, requireProfile);
router.get('/', getFavorites);
router.post('/', addFavorite);
router.delete('/:songId', removeFavorite);
export default router;