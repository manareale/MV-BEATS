import * as favoritesService from '../services/favorites.service.js';

export async function getFavorites(req, res, next) {
  try {
    res.json(await favoritesService.listFavorites(req.profileId, req.query.lastSync));
  } catch (e) { next(e); }
}

export async function addFavorite(req, res, next) {
  try {
    const songId = Number(req.body?.songId);
    if (!songId) return res.status(400).json({ erreur: 'songId requis' });
    const fav = await favoritesService.addFavorite(req.profileId, songId);
    if (!fav) return res.status(404).json({ erreur: 'Chanson introuvable' });
    res.status(201).json(fav);
  } catch (e) { next(e); }
}

export async function removeFavorite(req, res, next) {
  try {
    const songId = Number(req.params.songId);
    if (!songId) return res.status(400).json({ erreur: 'Identifiant invalide' });
    const ok = await favoritesService.removeFavorite(req.profileId, songId);
    if (!ok) return res.status(404).json({ erreur: 'Non trouvé' });
    res.status(204).send();
  } catch (e) { next(e); }
}