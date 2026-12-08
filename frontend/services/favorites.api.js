// services/favorites.api.js

import api, {
    ApiError,
    isNotFoundError,
} from './apiClient';

// ==========================================
// 1. VALIDATION DE L'AUTHENTIFICATION
// ==========================================

function validateSession(token, profileId) {
    if (typeof token !== 'string' || !token.trim()) {
        throw new ApiError(
            'Vous devez être connecté.',
            {
                status: 401,
                code: 'AUTH_REQUIRED',
            }
        );
    }

    const parsedProfileId = Number(profileId);

    if (
        !Number.isInteger(parsedProfileId) ||
        parsedProfileId <= 0
    ) {
        throw new ApiError(
            'Aucun profil valide sélectionné.',
            {
                code: 'INVALID_PROFILE_ID',
            }
        );
    }

    return {
        token: token.trim(),
        profileId: parsedProfileId,
    };
}

// ==========================================
// 2. VALIDATION D'UNE CHANSON
// ==========================================

function validateSongId(songId) {
    const parsedSongId = Number(songId);

    if (
        !Number.isInteger(parsedSongId) ||
        parsedSongId <= 0
    ) {
        throw new ApiError(
            'Identifiant de chanson invalide.',
            {
                code: 'INVALID_SONG_ID',
            }
        );
    }

    return parsedSongId;
}

// ==========================================
// 3. RÉCUPÉRER LES FAVORIS
// ==========================================

export async function fetchFavorites({
    token,
    profileId,
    lastSync,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const query = {};

    if (lastSync) {
        query.lastSync = lastSync;
    }

    const favorites = await api.get('/favorites', {
        ...session,
        query,
    });

    if (!Array.isArray(favorites)) {
        throw new ApiError(
            'Les favoris retournés sont invalides.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    return favorites;
}

// ==========================================
// 4. AJOUTER UN FAVORI
// ==========================================

export async function addFavoriteApi({
    songId,
    token,
    profileId,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const validSongId = validateSongId(songId);

    const favorite = await api.post(
        '/favorites',
        {
            songId: validSongId,
        },
        session
    );

    if (
        !favorite ||
        typeof favorite !== 'object' ||
        Array.isArray(favorite) ||
        favorite.songId == null
    ) {
        throw new ApiError(
            'La réponse du serveur est invalide.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    return favorite;
}

// ==========================================
// 5. RETIRER UN FAVORI
// ==========================================

export async function removeFavoriteApi({
    songId,
    token,
    profileId,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const validSongId = validateSongId(songId);

    try {
        await api.delete(
            `/favorites/${encodeURIComponent(validSongId)}`,
            session
        );

        return true;

    } catch (error) {
        // Si le favori n'existe déjà plus,
        // l'objectif de suppression est atteint.
        if (isNotFoundError(error)) {
            return true;
        }

        throw error;
    }
}