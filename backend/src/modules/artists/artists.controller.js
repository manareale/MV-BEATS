import * as artistsService from './artists.service.js';

const isAdmin = (req) => String(req.user?.role ?? '').toUpperCase() === 'ADMIN';

const isValidDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

export async function getArtists(req, res, next) {
    try {
        const { search, name, namesearch, hasimage, joinDateFrom, joinDateTo } = req.query;
        const effectiveSearch =
            typeof search === 'string'
                ? search
                : typeof namesearch === 'string'
                  ? namesearch
                  : typeof name === 'string'
                    ? name
                    : '';

        if (joinDateFrom !== undefined && !isValidDate(String(joinDateFrom))) {
            return res.status(400).json({ erreur: 'joinDateFrom invalide (AAAA-MM-JJ).' });
        }

        if (joinDateTo !== undefined && !isValidDate(String(joinDateTo))) {
            return res.status(400).json({ erreur: 'joinDateTo invalide (AAAA-MM-JJ).' });
        }

        const hasImageBool =
            hasimage === 'true' || hasimage === '1' || hasimage === true;

        const artists = await artistsService.listArtists({
            search: effectiveSearch,
            hasImage: hasImageBool,
            joinDateFrom: typeof joinDateFrom === 'string' ? joinDateFrom : undefined,
            joinDateTo: typeof joinDateTo === 'string' ? joinDateTo : undefined,
        });

        res.status(200).json(artists);
    } catch (e) {
        next(e);
    }
}

export async function getArtist(req, res, next) {
    try {
        const artistId = Number(req.params.id);
        if (!Number.isInteger(artistId) || artistId <= 0) {
            return res.status(400).json({ erreur: "Identifiant d'artiste invalide." });
        }

        const artist = await artistsService.getArtistById(artistId, { includeSongs: true });
        if (!artist) {
            return res.status(404).json({ erreur: 'Artiste introuvable' });
        }

        res.status(200).json(artist);
    } catch (e) {
        next(e);
    }
}

export async function getArtistSongs(req, res, next) {
    try {
        const artistId = Number(req.params.id);
        if (!Number.isInteger(artistId) || artistId <= 0) {
            return res.status(400).json({ erreur: "Identifiant d'artiste invalide." });
        }

        const songs = await artistsService.getArtistSongs(artistId);
        if (!songs) {
            return res.status(404).json({ erreur: 'Artiste introuvable' });
        }

        res.status(200).json(songs);
    } catch (e) {
        next(e);
    }
}

export async function createArtist(req, res, next) {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ erreur: 'Accès réservé aux administrateurs.' });
        }

        const {
            externalId,
            source,
            name,
            website,
            joindate,
            imageUri,
            image_uri,
            image,
            shorturl,
            shareurl,
        } = req.body ?? {};

        const rawImage = imageUri ?? image_uri ?? image;

        if (typeof name !== 'string' || name.trim().length === 0) {
            return res.status(400).json({ erreur: 'Le nom est requis.' });
        }

        if (joindate !== undefined && joindate !== null && joindate !== '' && !isValidDate(String(joindate))) {
            return res.status(400).json({ erreur: 'joindate invalide (AAAA-MM-JJ).' });
        }

        const created = await artistsService.createArtist({
            externalId,
            source,
            name: name.trim(),
            website: typeof website === 'string' && website.trim() ? website.trim() : null,
            joindate: typeof joindate === 'string' && joindate.trim() ? joindate.trim() : null,
            imageUri: typeof rawImage === 'string' && rawImage.trim() ? rawImage.trim() : null,
            shorturl: typeof shorturl === 'string' && shorturl.trim() ? shorturl.trim() : null,
            shareurl: typeof shareurl === 'string' && shareurl.trim() ? shareurl.trim() : null,
        });

        res.status(201).json(created);
    } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erreur: 'Cet artiste existe déjà pour cette source.' });
        }
        next(e);
    }
}

export async function updateArtist(req, res, next) {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ erreur: 'Accès réservé aux administrateurs.' });
        }

        const artistId = Number(req.params.id);
        if (!Number.isInteger(artistId) || artistId <= 0) {
            return res.status(400).json({ erreur: "Identifiant d'artiste invalide." });
        }

        const {
            externalId,
            source,
            name,
            website,
            joindate,
            imageUri,
            image_uri,
            image,
            shorturl,
            shareurl,
        } = req.body ?? {};

        const rawImage = imageUri ?? image_uri ?? image;

        if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0)) {
            return res.status(400).json({ erreur: 'Le nom est invalide.' });
        }

        if (joindate !== undefined && joindate !== null && joindate !== '' && !isValidDate(String(joindate))) {
            return res.status(400).json({ erreur: 'joindate invalide (AAAA-MM-JJ).' });
        }

        const updated = await artistsService.updateArtistById(artistId, {
            externalId:
                externalId === undefined
                    ? undefined
                    : typeof externalId === 'string' && externalId.trim()
                      ? externalId.trim()
                      : null,
            source:
                source === undefined
                    ? undefined
                    : typeof source === 'string' && source.trim()
                      ? source.trim().toLowerCase()
                      : 'manual',
            name: name === undefined ? undefined : name.trim(),
            website:
                website === undefined
                    ? undefined
                    : typeof website === 'string' && website.trim()
                      ? website.trim()
                      : null,
            joindate:
                joindate === undefined
                    ? undefined
                    : typeof joindate === 'string' && joindate.trim()
                      ? joindate.trim()
                      : null,
            imageUri:
                rawImage === undefined
                    ? undefined
                    : typeof rawImage === 'string' && rawImage.trim()
                      ? rawImage.trim()
                      : null,
            shorturl:
                shorturl === undefined
                    ? undefined
                    : typeof shorturl === 'string' && shorturl.trim()
                      ? shorturl.trim()
                      : null,
            shareurl:
                shareurl === undefined
                    ? undefined
                    : typeof shareurl === 'string' && shareurl.trim()
                      ? shareurl.trim()
                      : null,
        });

        if (!updated) {
            return res.status(404).json({ erreur: 'Artiste introuvable' });
        }

        res.status(200).json(updated);
    } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ erreur: 'Cet artiste existe déjà pour cette source.' });
        }
        next(e);
    }
}

export async function deleteArtist(req, res, next) {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ erreur: 'Accès réservé aux administrateurs.' });
        }

        const artistId = Number(req.params.id);
        if (!Number.isInteger(artistId) || artistId <= 0) {
            return res.status(400).json({ erreur: "Identifiant d'artiste invalide." });
        }

        const deleted = await artistsService.deleteArtistById(artistId);
        if (!deleted) {
            return res.status(404).json({ erreur: 'Artiste introuvable' });
        }

        res.status(200).json(deleted);
    } catch (e) {
        next(e);
    }
}