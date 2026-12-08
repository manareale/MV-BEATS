// services/songs.api.js

import api, {
    ApiError,
    isNotFoundError,
} from './apiClient';

// ==========================================
// 1. RÉCUPÉRER LE CATALOGUE MUSICAL
// ==========================================

export async function fetchSongs(options = {}) {
    // Compatibilité avec les anciens appels.
    const safeOptions =
        options && typeof options === 'object'
            ? options
            : { category: options };

    const {
        search = '',
        artistId = null,
        category = null,
    } = safeOptions;

    const query = {};

    // Recherche par titre ou artiste.
    if (typeof search === 'string' && search.trim()) {
        query.search = search.trim();
    }

    // Filtrage par artiste.
    if (artistId != null && artistId !== '') {
        const parsedArtistId = Number(artistId);

        if (
            !Number.isInteger(parsedArtistId) ||
            parsedArtistId <= 0
        ) {
            throw new ApiError(
                'Identifiant d’artiste invalide.',
                { code: 'INVALID_ARTIST_ID' }
            );
        }

        query.artistId = parsedArtistId;
    }

    // Filtrage par catégorie musicale.
    if (category && String(category).trim()) {
        query.category = String(category)
            .trim()
            .toLowerCase();
    }

    const songs = await api.get('/songs', {
        query,
    });

    // Vérifier le format retourné par le backend.
    if (!Array.isArray(songs)) {
        throw new ApiError(
            'Le catalogue musical retourné est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return songs;
}

// ==========================================
// 2. RÉCUPÉRER UNE CHANSON PAR SON ID
// ==========================================

export async function fetchSongById(id) {
    const songId = Number(id);

    if (
        !Number.isInteger(songId) ||
        songId <= 0
    ) {
        throw new ApiError(
            'Identifiant de chanson invalide.',
            { code: 'INVALID_SONG_ID' }
        );
    }

    try {
        const song = await api.get(
            `/songs/${encodeURIComponent(songId)}`
        );

        if (
            !song ||
            typeof song !== 'object' ||
            Array.isArray(song) ||
            song.id == null
        ) {
            throw new ApiError(
                'Les données de la chanson sont invalides.',
                { code: 'INVALID_RESPONSE' }
            );
        }

        return song;

    } catch (error) {
        // Conserver le comportement de l'ancien service.
        if (isNotFoundError(error)) {
            return null;
        }

        throw error;
    }
}

// ==========================================
// 3. RECHERCHER DES CHANSONS
// ==========================================

export async function searchSongs(search) {
    return fetchSongs({ search });
}

// ==========================================
// 4. CHANSONS PAR CATÉGORIE
// ==========================================

export async function fetchSongsByCategory(category) {
    return fetchSongs({ category });
}

// ==========================================
// 5. CHANSONS PAR ARTISTE
// ==========================================

export async function fetchSongsByArtist(artistId) {
    return fetchSongs({ artistId });
}