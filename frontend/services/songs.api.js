// services/songs.api.js

import api, {
    ApiError,
    isNotFoundError,
} from './apiClient';

// ==========================================
// 1. FONCTIONS DE VALIDATION
// ==========================================

function validateToken(token) {
    if (
        typeof token !== 'string' ||
        !token.trim()
    ) {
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

function validateId(value, label, code) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        throw new ApiError(
            `${label} invalide.`,
            { code }
        );
    }

    const id = Number(value);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            `${label} invalide.`,
            { code }
        );
    }

    return id;
}

function validateSongId(value) {
    return validateId(
        value,
        'Identifiant de chanson',
        'INVALID_SONG_ID'
    );
}

function validateArtistId(value) {
    return validateId(
        value,
        'Identifiant d’artiste',
        'INVALID_ARTIST_ID'
    );
}

function normalizeText(value) {
    return typeof value === 'string'
        ? value.trim()
        : '';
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
// 2. NORMALISATION DES CHANSONS
// ==========================================

export function normalizeApiSong(
    song,
    fallbackArtist = null
) {
    if (
        !song ||
        typeof song !== 'object' ||
        Array.isArray(song)
    ) {
        throw new ApiError(
            'Les données de la chanson sont invalides.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const id = Number(song.id);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            'La chanson retournée possède un identifiant invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const rawArtistId =
        song.artistId ??
        song.artist_id ??
        fallbackArtist?.id ??
        null;

    const parsedArtistId = Number(rawArtistId);

    const artistId =
        Number.isSafeInteger(parsedArtistId) &&
        parsedArtistId > 0
            ? parsedArtistId
            : null;

    const artist =
        normalizeText(song.artist) ||
        normalizeText(song.artistName) ||
        normalizeText(song.artist_name) ||
        normalizeText(fallbackArtist?.name) ||
        'Artiste inconnu';

    const coverUri =
        normalizeText(song.coverUri) ||
        normalizeText(song.cover_uri) ||
        normalizeText(song.cover) ||
        normalizeText(song.image) ||
        null;

    const audioUrl =
        normalizeText(song.audioUrl) ||
        normalizeText(song.audio_url) ||
        null;

    const rawDuration = Number(song.duration);

    const duration =
        Number.isFinite(rawDuration) &&
        rawDuration >= 0
            ? rawDuration
            : 0;

    const category =
        normalizeText(song.category)
            .toLowerCase() || null;

    const rawIsActive =
        song.isActive ??
        song.is_active ??
        true;

    const isActive = ![
        false,
        0,
        '0',
        'false',
    ].includes(rawIsActive);

    return {
        ...song,

        id,

        externalId:
            song.externalId ??
            song.external_id ??
            null,

        source:
            normalizeText(song.source) ||
            'UNKNOWN',

        artistId,
        artist,
        artistName: artist,

        title:
            normalizeText(song.title) ||
            'Titre inconnu',

        duration,

        coverUri,
        cover: coverUri,
        image: coverUri,

        audioUrl,

        category,

        releaseDate:
            song.releaseDate ??
            song.release_date ??
            null,

        createdAt:
            song.createdAt ??
            song.created_at ??
            null,

        isActive,
    };
}

function normalizeSongList(rows) {
    if (!Array.isArray(rows)) {
        throw new ApiError(
            'Le catalogue musical retourné est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const songsById = new Map();

    for (const row of rows) {
        const song = normalizeApiSong(row);

        if (song.isActive) {
            songsById.set(song.id, song);
        }
    }

    return Array.from(songsById.values());
}

// ==========================================
// 3. RÉCUPÉRER LE CATALOGUE MUSICAL
// ==========================================

export async function fetchSongs(options = {}) {
    const safeOptions =
        options &&
        typeof options === 'object' &&
        !Array.isArray(options)
            ? options
            : { category: options };

    const {
        token,
        search = '',
        artistId = null,
        category = null,
    } = safeOptions;

    const validToken = validateToken(token);

    const query = {};

    const normalizedSearch =
        normalizeText(search);

    if (normalizedSearch) {
        query.search = normalizedSearch;
    }

    if (
        artistId !== null &&
        artistId !== undefined &&
        artistId !== ''
    ) {
        query.artistId =
            validateArtistId(artistId);
    }

    const rows = await api.get('/songs', {
        token: validToken,
        query,
    });

    let songs = normalizeSongList(rows);

    // Le backend actuel ne supporte plus
    // le paramètre category.
    //
    // Si des catégories sont retournées
    // ultérieurement, le filtrage local
    // fonctionnera automatiquement.

    const normalizedCategory =
        normalizeText(category).toLowerCase();

    if (
        normalizedCategory &&
        normalizedCategory !== 'all' &&
        normalizedCategory !== 'toutes'
    ) {
        songs = songs.filter(
            (song) =>
                song.category === normalizedCategory
        );
    }

    return songs;
}

// ==========================================
// 4. RÉCUPÉRER UNE CHANSON PAR SON ID
// ==========================================

export async function fetchSongById(
    id,
    options = {}
) {
    const songId = validateSongId(id);

    const token = validateToken(
        typeof options === 'string'
            ? options
            : options?.token
    );

    try {
        const row = await api.get(
            `/songs/${encodeURIComponent(songId)}`,
            { token }
        );

        const song = normalizeApiSong(row);

        if (song.id !== songId) {
            throw new ApiError(
                'La chanson retournée ne correspond pas à la demande.',
                { code: 'INVALID_RESPONSE' }
            );
        }

        return song.isActive
            ? song
            : null;

    } catch (error) {
        if (isNotFoundError(error)) {
            return null;
        }

        throw error;
    }
}

// ==========================================
// 5. RECHERCHER DES CHANSONS
// ==========================================

export async function searchSongs(
    search,
    options = {}
) {
    return fetchSongs({
        ...options,
        search,
    });
}

// ==========================================
// 6. CHANSONS PAR CATÉGORIE
// ==========================================

export async function fetchSongsByCategory(
    category,
    options = {}
) {
    return fetchSongs({
        ...options,
        category,
    });
}

// ==========================================
// 7. CHANSONS PAR ARTISTE
// ==========================================

export async function fetchSongsByArtist(
    artistId,
    options = {}
) {
    return fetchSongs({
        ...options,
        artistId,
    });
}

// ==========================================
// 8. FILTRES AVANCÉS
// ==========================================

export async function filterSongs({
    token,
    title = '',
    artistId = null,
    source = '',
    releaseDate = null,
    durationMax = null,
} = {}) {
    const validToken = validateToken(token);

    const query = {};

    const normalizedTitle =
        normalizeText(title);

    if (normalizedTitle) {
        query.title = normalizedTitle;
    }

    if (
        artistId !== null &&
        artistId !== undefined &&
        artistId !== ''
    ) {
        query.artistId =
            validateArtistId(artistId);
    }

    const normalizedSource =
        normalizeText(source).toUpperCase();

    if (normalizedSource) {
        query.source = normalizedSource;
    }

    if (
        releaseDate !== null &&
        releaseDate !== undefined &&
        releaseDate !== ''
    ) {
        query.releaseDate =
            validateDate(releaseDate);
    }

    if (
        durationMax !== null &&
        durationMax !== undefined &&
        durationMax !== ''
    ) {
        query.durationMax = validateId(
            durationMax,
            'Durée maximale',
            'INVALID_DURATION'
        );
    }

    const rows = await api.get(
        '/songs/filter',
        {
            token: validToken,
            query,
        }
    );

    return normalizeSongList(rows);
}
// ==========================================
// 9. CATÉGORIES AUTORISÉES
// ==========================================

export const SONG_CATEGORIES = [
    'hiphop',
    'jazz',
    'rock',
    'pop',
    'electronic',
    'ambient',
    'classical',
    'reggae',
];

// ==========================================
// 10. AJOUTER UNE CHANSON — ADMIN
// ==========================================

export async function createSong(data, options = {}) {
    const token = validateToken(options.token);

    const title = normalizeText(data?.title);

    if (!title || title.length > 255) {
        throw new ApiError(
            'Le titre doit contenir entre 1 et 255 caractères.',
            { code: 'INVALID_TITLE' }
        );
    }

    const artistId = validateArtistId(data?.artistId);

    const category =
        normalizeText(data?.category).toLowerCase() || null;

    if (category && !SONG_CATEGORIES.includes(category)) {
        throw new ApiError(
            'Catégorie invalide.',
            { code: 'INVALID_CATEGORY' }
        );
    }

    let duration = null;

    if (
        data?.duration !== undefined &&
        data?.duration !== null &&
        data?.duration !== ''
    ) {
        duration = Number(data.duration);

        if (
            !Number.isInteger(duration) ||
            duration < 0 ||
            duration > 4294967295
        ) {
            throw new ApiError(
                'La durée doit être un nombre entier positif ou nul.',
                { code: 'INVALID_DURATION' }
            );
        }
    }

    const releaseDate = data?.releaseDate
        ? validateDate(data.releaseDate)
        : null;

    if (releaseDate && Number(releaseDate.slice(0, 4)) < 1000) {
        throw new ApiError(
            'Date de sortie invalide.',
            { code: 'INVALID_DATE' }
        );
    }

    const payload = {
        title,
        artistId,
        category,
        duration,

        coverUri:
            normalizeText(data?.coverUri) || null,

        audioUrl:
            normalizeText(data?.audioUrl) || null,

        releaseDate,
    };

    if (data?.source) {
        payload.source = normalizeText(data.source);
    }

    if (data?.externalId) {
        payload.externalId = String(data.externalId);
    }

    return api.post('/songs', payload, { token });
}

// ==========================================
// 11. SUPPRIMER UNE CHANSON — ADMIN
// ==========================================

export async function deleteSong(id, options = {}) {
    const token = validateToken(options.token);
    const songId = validateSongId(id);

    return api.delete(
        `/songs/${encodeURIComponent(songId)}`,
        { token }
    );
}