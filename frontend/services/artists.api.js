// services/artists.api.js

import api, {
    ApiError,
    isNotFoundError,
} from './apiClient';

import {
    normalizeApiSong,
} from './songs.api';

// ==========================================
// 1. FONCTIONS DE VALIDATION
// ==========================================

function normalizeText(value) {
    return typeof value === 'string'
        ? value.trim()
        : '';
}

function validateArtistId(value) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        throw new ApiError(
            'Identifiant d’artiste invalide.',
            { code: 'INVALID_ARTIST_ID' }
        );
    }

    const artistId = Number(value);

    if (
        !Number.isSafeInteger(artistId) ||
        artistId <= 0
    ) {
        throw new ApiError(
            'Identifiant d’artiste invalide.',
            { code: 'INVALID_ARTIST_ID' }
        );
    }

    return artistId;
}

function validateDate(value) {
    const date = normalizeText(value);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new ApiError(
            'La date doit respecter le format AAAA-MM-JJ.',
            { code: 'INVALID_DATE' }
        );
    }

    const parsedDate = new Date(
        `${date}T00:00:00.000Z`
    );

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        throw new ApiError(
            'La date est invalide.',
            { code: 'INVALID_DATE' }
        );
    }

    return date;
}

// ==========================================
// 2. NORMALISATION DES ARTISTES
// ==========================================

export function normalizeApiArtist(row) {
    if (
        !row ||
        typeof row !== 'object' ||
        Array.isArray(row)
    ) {
        throw new ApiError(
            'Les données de l’artiste sont invalides.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const id = Number(row.id);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            'L’artiste retourné possède un identifiant invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const name =
        normalizeText(row.name) ||
        'Artiste inconnu';

    const image =
        normalizeText(row.image) ||
        normalizeText(row.imageUri) ||
        normalizeText(row.image_uri) ||
        null;

    const artist = {
        ...row,

        id,

        artistId: id,

        externalId:
            row.externalId ??
            row.external_id ??
            null,

        source:
            normalizeText(row.source) ||
            'UNKNOWN',

        name,

        image,
        imageUri: image,
        coverUri: image,

        website:
            normalizeText(row.website) ||
            null,

        joinDate:
            row.joinDate ??
            row.joindate ??
            null,

        shortUrl:
            normalizeText(row.shortUrl) ||
            normalizeText(row.shorturl) ||
            null,

        shareUrl:
            normalizeText(row.shareUrl) ||
            normalizeText(row.shareurl) ||
            null,

        createdAt:
            row.createdAt ??
            row.created_at ??
            null,

        updatedAt:
            row.updatedAt ??
            row.updated_at ??
            null,
    };

    // Normaliser les chansons si elles sont
    // incluses dans la réponse de l'artiste.

    if (Array.isArray(row.songs)) {
        artist.songs = normalizeArtistSongs(
            row.songs,
            artist
        );
    }

    const rawCount =
        row.songsCount ??
        row.songCount ??
        row.songs_count ??
        artist.songs?.length ??
        null;

    const parsedCount = Number(rawCount);

    const songCount =
        rawCount !== null &&
        Number.isSafeInteger(parsedCount) &&
        parsedCount >= 0
            ? parsedCount
            : null;

    artist.songCount = songCount;
    artist.songsCount = songCount;

    return artist;
}

// ==========================================
// 3. NORMALISATION DES LISTES
// ==========================================

function normalizeArtistList(rows) {
    if (!Array.isArray(rows)) {
        throw new ApiError(
            'La liste des artistes retournée est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const artistsById = new Map();

    for (const row of rows) {
        const artist = normalizeApiArtist(row);

        artistsById.set(
            artist.id,
            artist
        );
    }

    return Array.from(
        artistsById.values()
    ).sort((a, b) =>
        a.name.localeCompare(b.name)
    );
}

function normalizeArtistSongs(
    rows,
    artist
) {
    if (!Array.isArray(rows)) {
        throw new ApiError(
            'La liste des chansons de l’artiste est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const songsById = new Map();

    for (const row of rows) {
        const song = normalizeApiSong(
            row,
            artist
        );

        // Ne pas afficher les chansons
        // désactivées dans le catalogue.

        if (song.isActive) {
            songsById.set(
                song.id,
                song
            );
        }
    }

    return Array.from(
        songsById.values()
    );
}

// ==========================================
// 4. RÉCUPÉRER TOUS LES ARTISTES
// ==========================================

export async function fetchArtists({
    search = '',
    hasImage = false,
    joinDateFrom = null,
    joinDateTo = null,
} = {}) {
    const query = {};

    const normalizedSearch =
        normalizeText(search);

    if (normalizedSearch) {
        query.search = normalizedSearch;
    }

    // Le backend utilise "hasimage"
    // en minuscules.

    if (hasImage === true) {
        query.hasimage = 'true';
    }

    if (joinDateFrom != null) {
        query.joinDateFrom =
            validateDate(joinDateFrom);
    }

    if (joinDateTo != null) {
        query.joinDateTo =
            validateDate(joinDateTo);
    }

    if (
        query.joinDateFrom &&
        query.joinDateTo &&
        query.joinDateFrom > query.joinDateTo
    ) {
        throw new ApiError(
            'La date de début doit précéder ou égaler la date de fin.',
            { code: 'INVALID_DATE_RANGE' }
        );
    }

    const rows = await api.get(
        '/artists',
        { query }
    );

    return normalizeArtistList(rows);
}

// ==========================================
// 5. RÉCUPÉRER UN ARTISTE PAR SON ID
// ==========================================

export async function fetchArtistById(id) {
    const artistId =
        validateArtistId(id);

    try {
        const row = await api.get(
            `/artists/${encodeURIComponent(artistId)}`
        );

        const artist =
            normalizeApiArtist(row);

        if (artist.id !== artistId) {
            throw new ApiError(
                'L’artiste retourné ne correspond pas à la demande.',
                { code: 'INVALID_RESPONSE' }
            );
        }

        return artist;

    } catch (error) {
        if (isNotFoundError(error)) {
            return null;
        }

        throw error;
    }
}

// ==========================================
// 6. RÉCUPÉRER LES CHANSONS D'UN ARTISTE
// ==========================================

export async function fetchArtistSongs(id) {
    const artistId =
        validateArtistId(id);

    // GET /artists/:id retourne déjà
    // les informations et les chansons.
    //
    // Cela permet également de récupérer
    // le nom de l'artiste, absent des
    // lignes SQL brutes de ses chansons.

    const artist =
        await fetchArtistById(artistId);

    if (!artist) {
        return null;
    }

    if (!Array.isArray(artist.songs)) {
        throw new ApiError(
            'Les chansons de l’artiste sont absentes de la réponse.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return artist.songs;
}

// ==========================================
// 7. RECHERCHER DES ARTISTES
// ==========================================

export async function searchArtists(search) {
    return fetchArtists({
        search,
    });
}

// ==========================================
// 8. ARTISTES AVEC UNE IMAGE
// ==========================================

export async function fetchArtistsWithImages() {
    return fetchArtists({
        hasImage: true,
    });
}
// ==========================================
// 9. VALIDATION ADMIN
// ==========================================

function validateAdminToken(token) {
    if (typeof token !== 'string' || !token.trim()) {
        throw new ApiError(
            'Vous devez être connecté.',
            {
                status: 401,
                code: 'AUTH_REQUIRED',
            }
        );
    }

    return token.trim();
}

// ==========================================
// 10. PRÉPARER LES DONNÉES D'UN ARTISTE
// ==========================================

function buildArtistPayload(data, partial = false) {
    const payload = {};

    if (!partial || data?.name !== undefined) {
        const name = normalizeText(data?.name);

        if (!name) {
            throw new ApiError(
                'Le nom de l’artiste est requis.',
                { code: 'INVALID_ARTIST_NAME' }
            );
        }

        payload.name = name;
    }

    const optionalFields = [
        'website',
        'image',
        'shorturl',
        'shareurl',
    ];

    for (const field of optionalFields) {
        if (data?.[field] !== undefined) {
            payload[field] =
                normalizeText(data[field]) || null;
        }
    }

    if (data?.joindate !== undefined) {
        payload.joindate = data.joindate
            ? validateDate(data.joindate)
            : null;
    }

    if (data?.source !== undefined) {
        payload.source =
            normalizeText(data.source) || 'manual';
    }

    if (data?.externalId !== undefined) {
        payload.externalId =
            data.externalId == null
                ? null
                : String(data.externalId).trim() || null;
    }

    return payload;
}

// ==========================================
// 11. AJOUTER UN ARTISTE — ADMIN
// ==========================================

export async function createArtist(data, options = {}) {
    const token = validateAdminToken(options.token);

    const payload = buildArtistPayload(data);

    return api.post(
        '/artists',
        payload,
        { token }
    );
}

// ==========================================
// 12. MODIFIER UN ARTISTE — ADMIN
// ==========================================

export async function updateArtist(
    id,
    data,
    options = {}
) {
    const token = validateAdminToken(options.token);
    const artistId = validateArtistId(id);

    const payload = buildArtistPayload(data, true);

    if (Object.keys(payload).length === 0) {
        throw new ApiError(
            'Aucune modification à enregistrer.',
            { code: 'EMPTY_UPDATE' }
        );
    }

    return api.put(
        `/artists/${encodeURIComponent(artistId)}`,
        payload,
        { token }
    );
}

// ==========================================
// 13. SUPPRIMER UN ARTISTE — ADMIN
// ==========================================

export async function deleteArtist(id, options = {}) {
    const token = validateAdminToken(options.token);
    const artistId = validateArtistId(id);

    return api.delete(
        `/artists/${encodeURIComponent(artistId)}`,
        { token }
    );
}