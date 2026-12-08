import * as songsService from './songs.service.js';

const isAdmin = (req) => String(req.user?.role ?? '').toUpperCase() === 'ADMIN';

const VALID_CATEGORIES = new Set([
    'hiphop',
    'jazz',
    'rock',
    'pop',
    'electronic',
    'ambient',
    'classical',
    'reggae',
]);

export async function getSongs(req, res, next) {
    try {
        const { search, artistId, category } = req.query;

        const parsedArtistId =
            artistId !== undefined ? Number(artistId) : null;

        if (
            artistId !== undefined &&
            (!Number.isInteger(parsedArtistId) || parsedArtistId <= 0)
        ) {
            return res.status(400).json({
                erreur: 'artistId invalide',
            });
        }

        const normalizedCategory =
            typeof category === 'string'
                ? category.trim().toLowerCase()
                : null;

        if (
            category !== undefined &&
            !VALID_CATEGORIES.has(normalizedCategory)
        ) {
            return res.status(400).json({
                erreur: 'Catégorie invalide.',
            });
        }

        const songs = await songsService.listSongs({
            search: typeof search === 'string' ? search : '',
            artistId: parsedArtistId,
            category: normalizedCategory,
        });

        res.status(200).json(songs);
    } catch (e) {
        next(e);
    }
}

export async function filterSongs(req, res, next) {
    try {
        const {
            title,
            artistId,
            category,
            source,
            releaseDate,
            durationMax,
        } = req.query;

        const parsedArtistId =
            artistId !== undefined ? Number(artistId) : null;

        if (
            artistId !== undefined &&
            (!Number.isInteger(parsedArtistId) || parsedArtistId <= 0)
        ) {
            return res.status(400).json({
                erreur: 'artistId invalide',
            });
        }

        const parsedDurationMax =
            durationMax !== undefined ? Number(durationMax) : null;

        if (
            durationMax !== undefined &&
            (!Number.isInteger(parsedDurationMax) || parsedDurationMax <= 0)
        ) {
            return res.status(400).json({
                erreur: 'durationMax invalide',
            });
        }

        if (
            releaseDate !== undefined &&
            !/^\d{4}-\d{2}-\d{2}$/.test(String(releaseDate))
        ) {
            return res.status(400).json({
                erreur: 'releaseDate invalide (AAAA-MM-JJ)',
            });
        }

        const normalizedCategory =
            typeof category === 'string'
                ? category.trim().toLowerCase()
                : null;

        if (
            category !== undefined &&
            !VALID_CATEGORIES.has(normalizedCategory)
        ) {
            return res.status(400).json({
                erreur: 'Catégorie invalide.',
            });
        }

        const songs = await songsService.filterSongs({
            title: typeof title === 'string'
                ? title.trim()
                : undefined,

            artistId: parsedArtistId,

            category: normalizedCategory,

            source: typeof source === 'string'
                ? source.trim()
                : undefined,

            releaseDate: typeof releaseDate === 'string'
                ? releaseDate
                : undefined,

            durationMax: parsedDurationMax,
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

export async function createSong(req, res, next) {
    try {
        // Vérifier les permissions
        if (!isAdmin(req)) {
            return res.status(403).json({
                erreur: 'Accès réservé aux administrateurs.',
            });
        }

        const {
            externalId,
            source,
            artistId,
            category,
            title,
            duration,
            coverUri,
            audioUrl,
            releaseDate,
        } = req.body ?? {};

        // Valider le titre
        if (
            typeof title !== 'string' ||
            title.trim().length === 0 ||
            title.trim().length > 255
        ) {
            return res.status(400).json({
                erreur: 'Le titre doit contenir entre 1 et 255 caractères.',
            });
        }

        // Valider l'identifiant de l'artiste
        const parsedArtistId = Number(artistId);

        if (
            !Number.isSafeInteger(parsedArtistId) ||
            parsedArtistId <= 0
        ) {
            return res.status(400).json({
                erreur: 'artistId invalide.',
            });
        }

        // Valider la catégorie
        const normalizedCategory =
            typeof category === 'string'
                ? category.trim().toLowerCase()
                : null;

        if (
            category !== undefined &&
            category !== null &&
            !VALID_CATEGORIES.has(normalizedCategory)
        ) {
            return res.status(400).json({
                erreur: 'Catégorie invalide.',
            });
        }

        // Valider la durée
        const parsedDuration =
            duration !== undefined && duration !== null
                ? Number(duration)
                : null;

        if (
            parsedDuration !== null &&
            (
                !Number.isInteger(parsedDuration) ||
                parsedDuration < 0 ||
                parsedDuration > 4294967295
            )
        ) {
            return res.status(400).json({
                erreur: 'duration invalide.',
            });
        }

        // Valider la date de sortie
        let normalizedReleaseDate = null;

        if (
            releaseDate !== undefined &&
            releaseDate !== null &&
            releaseDate !== ''
        ) {
            if (
                typeof releaseDate !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate.trim())
            ) {
                return res.status(400).json({
                    erreur: 'releaseDate invalide (AAAA-MM-JJ).',
                });
            }

            normalizedReleaseDate = releaseDate.trim();

            const date = new Date(
                `${normalizedReleaseDate}T00:00:00Z`
            );

            if (
                Number.isNaN(date.getTime()) ||
                date.toISOString().slice(0, 10) !== normalizedReleaseDate ||
                Number(normalizedReleaseDate.slice(0, 4)) < 1000
            ) {
                return res.status(400).json({
                    erreur: 'Date de sortie invalide.',
                });
            }
        }

        // Créer la chanson
        const created = await songsService.createSong({
            externalId,
            source,
            artistId: parsedArtistId,
            category: normalizedCategory,
            title: title.trim(),
            duration: parsedDuration,

            coverUri:
                typeof coverUri === 'string'
                    ? coverUri.trim() || null
                    : null,

            audioUrl:
                typeof audioUrl === 'string'
                    ? audioUrl.trim() || null
                    : null,

            releaseDate: normalizedReleaseDate,
        });

        return res.status(201).json(created);

    } catch (e) {
        if (e.statusCode === 404) {
            return res.status(404).json({
                erreur: e.message,
            });
        }

        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                erreur: 'Cette chanson existe déjà pour cette source.',
            });
        }

        next(e);
    }
}

export async function playSong(req, res, next) {
    try {
        const rawId = req.query.songId ?? req.query.id;
        let songId = null;

        if (rawId !== undefined) {
            songId = Number(rawId);
            if (!Number.isInteger(songId) || songId <= 0) {
                return res.status(400).json({ erreur: 'Identifiant de chanson invalide.' });
            }
        }

        const profileId = req.query.profileId ? Number(req.query.profileId) : null;
        if (req.query.profileId !== undefined && (!Number.isInteger(profileId) || profileId <= 0)) {
            return res.status(400).json({ erreur: 'profileId invalide.' });
        }

        const state = await songsService.playSong({
            userId: req.user?.id,
            profileId,
            songId,
            durationPlayed: req.query.durationPlayed,
        });

        if (!state) {
            return res.status(404).json({ erreur: 'Chanson introuvable' });
        }

        res.status(200).json(state);
    } catch (e) {
        next(e);
    }
}

export async function pauseSong(req, res, next) {
    try {
        const profileId = req.query.profileId ? Number(req.query.profileId) : null;
        if (req.query.profileId !== undefined && (!Number.isInteger(profileId) || profileId <= 0)) {
            return res.status(400).json({ erreur: 'profileId invalide.' });
        }

        const state = await songsService.pauseSong({
            userId: req.user?.id,
            profileId,
        });

        res.status(200).json(state);
    } catch (e) {
        next(e);
    }
}

export async function deleteAllSongs(req, res, next) {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ erreur: 'Accès réservé aux administrateurs.' });
        }

        if (req.query.confirm !== 'true' && req.body?.confirm !== true) {
            return res.status(400).json({
                erreur: 'Confirmation requise pour supprimer toutes les musiques (confirm=true).',
            });
        }

        const result = await songsService.deleteAllSongs();
        res.status(200).json(result);
    } catch (e) {
        next(e);
    }
}

export async function deleteSong(req, res, next) {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ erreur: 'Accès réservé aux administrateurs.' });
        }

        const songId = Number(req.params.id);
        if (!Number.isInteger(songId) || songId <= 0) {
            return res.status(400).json({ erreur: 'Identifiant de chanson invalide.' });
        }

        const deleted = await songsService.deleteSongById(songId);
        if (!deleted) {
            return res.status(404).json({ erreur: 'Chanson introuvable' });
        }

        res.status(200).json(deleted);
    } catch (e) {
        next(e);
    }
}