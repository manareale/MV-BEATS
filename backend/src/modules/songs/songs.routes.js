import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware.js'; // adapte le chemin
import {
    getSongs,
    filterSongs,
    getSong,
    createSong,
    playSong,
    pauseSong,
    deleteAllSongs,
    deleteSong,
} from './songs.controller.js';

const router = Router();

router.get('/', requireAuth, getSongs);
router.get('/filter', requireAuth, filterSongs);
router.get('/play', requireAuth, playSong);
router.get('/pause', requireAuth, pauseSong);

router.post('/', requireAuth, requireRole('ADMIN'), createSong);
router.delete('/', requireAuth, requireRole('ADMIN'), deleteAllSongs);
router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteSong);

router.get('/:id', requireAuth, getSong);

export default router;