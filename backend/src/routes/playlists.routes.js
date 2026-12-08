import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireProfile } from '../middleware/profile.js';
import {
  getPlaylists,
  getPlaylist,
  createPlaylist,
  updatePlaylist,
  deletePlaylist,
  addSong,
  removeSong,
} from '../controllers/playlists.controller.js';

const router = Router();

router.use(requireAuth, requireProfile);

router.get('/', getPlaylists);
router.get('/:id', getPlaylist);
router.post('/', createPlaylist);
router.patch('/:id', updatePlaylist);
router.delete('/:id', deletePlaylist);

router.post('/:id/songs', addSong);
router.delete('/:id/songs/:songId', removeSong);

export default router;