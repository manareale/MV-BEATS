import { Router } from 'express';
import {
    getArtists,
    getArtist,
    getArtistSongs,
    createArtist,
    updateArtist,
    deleteArtist,
} from './artists.controller.js';
import { requireAuth } from '../../middleware/auth.js'; 

const router = Router();

router.get('/', getArtists);
router.get('/:id', getArtist);
router.get('/:id/songs', getArtistSongs);

router.post('/', requireAuth, createArtist);
router.put('/:id', requireAuth, updateArtist);
router.patch('/:id', requireAuth, updateArtist);
router.delete('/:id', requireAuth, deleteArtist);

export default router;