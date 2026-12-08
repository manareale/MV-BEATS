import * as songsService from '../services/songs.service.js';

export async function getSongs(req, res, next) {
    try {
        const { search, artistId, category } = req.query;
        const parsedArtistId = artistId ? Number(artistId) : null;

        if (artistId && (!Number.isInteger(parsedArtistId) || parsedArtistId <= 0)) {
            return res.status(400).json({ erreur: 'artistId invalide' });
        }

        const parsedCategory =
            typeof category === 'string' && category.trim()
                ? category.trim().toLowerCase()
                : null;

        const songs = await songsService.listSongs({
            search: typeof search === 'string' ? search : '',
            artistId: parsedArtistId,
            category: parsedCategory,
        });

        res.status(200).json(songs);
    } catch (e) {
        next(e);
    }
}

export async function getSong(req, res, next) {
    try {
        const songId = Number(req.params.id);
        if (!Number.isInteger(songId) || songId <= 0) {
            return res.status(400).json({ erreur: 'Identifiant de chanson invalide.' });
        }

        const song = await songsService.getSongById(songId);
        if (!song) {
            return res.status(404).json({ erreur: 'Chanson introuvable' });
        }

        res.status(200).json(song);
    } catch (e) {
        next(e);
    }
}