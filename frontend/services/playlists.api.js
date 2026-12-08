// services/playlists.api.js

import api, {
    ApiError,
    isNotFoundError,
} from './apiClient';

// ==========================================
// 1. VALIDATION DE LA SESSION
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

    return {
        token: token.trim(),
        profileId: validateId(profileId, 'profil'),
    };
}

// ==========================================
// 2. VALIDATION DES IDENTIFIANTS
// ==========================================

function validateId(value, entity) {
    const id = Number(value);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            `Identifiant de ${entity} invalide.`,
            { code: 'INVALID_ID' }
        );
    }

    return id;
}

// ==========================================
// 3. VALIDATION DU NOM
// ==========================================

function validateName(name) {
    const normalizedName =
        typeof name === 'string'
            ? name.trim()
            : '';

    if (!normalizedName) {
        throw new ApiError(
            'Veuillez entrer un nom de playlist.',
            { code: 'INVALID_PLAYLIST_NAME' }
        );
    }

    if (normalizedName.length > 150) {
        throw new ApiError(
            'Le nom ne peut pas dépasser 150 caractères.',
            { code: 'INVALID_PLAYLIST_NAME' }
        );
    }

    return normalizedName;
}

// ==========================================
// 4. NORMALISATION DE LA COUVERTURE
// ==========================================

function normalizeCoverUri(coverUri) {
    return typeof coverUri === 'string' &&
        coverUri.trim()
        ? coverUri.trim()
        : null;
}

// ==========================================
// 5. VALIDATION DE L'OPÉRATION CLIENT
// ==========================================

function validateOperationId(operationId) {
    if (operationId == null) {
        return null;
    }

    if (
        typeof operationId !== 'string' ||
        !operationId.trim() ||
        operationId.trim().length > 64
    ) {
        throw new ApiError(
            'Identifiant d’opération invalide.',
            { code: 'INVALID_OPERATION_ID' }
        );
    }

    return operationId.trim();
}

// ==========================================
// 6. VALIDATION DES RÉPONSES
// ==========================================

function validatePlaylistResponse(playlist) {
    if (
        !playlist ||
        typeof playlist !== 'object' ||
        Array.isArray(playlist) ||
        !Number.isSafeInteger(Number(playlist.id)) ||
        Number(playlist.id) <= 0
    ) {
        throw new ApiError(
            'Les données de la playlist sont invalides.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return playlist;
}

// ==========================================
// 7. RÉCUPÉRER LES PLAYLISTS
// ==========================================

export async function fetchPlaylists({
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

    const playlists = await api.get(
        '/playlists',
        {
            ...session,
            query,
        }
    );

    if (!Array.isArray(playlists)) {
        throw new ApiError(
            'La liste des playlists est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return playlists.map(validatePlaylistResponse);
}

// ==========================================
// 8. RÉCUPÉRER UNE PLAYLIST PAR SON ID
// ==========================================

export async function fetchPlaylistById({
    token,
    profileId,
    playlistId,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const id = validateId(
        playlistId,
        'playlist'
    );

    try {
        const playlist = await api.get(
            `/playlists/${id}`,
            session
        );

        validatePlaylistResponse(playlist);

        if (!Array.isArray(playlist.songs)) {
            throw new ApiError(
                'Les chansons de la playlist sont invalides.',
                { code: 'INVALID_RESPONSE' }
            );
        }

        return playlist;

    } catch (error) {
        if (isNotFoundError(error)) {
            return null;
        }

        throw error;
    }
}

// ==========================================
// 9. CRÉER UNE PLAYLIST
// ==========================================

export async function createPlaylistApi({
    token,
    profileId,
    name,
    coverUri = null,
    clientOperationId = null,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const validName = validateName(name);

    const operationId = validateOperationId(
        clientOperationId
    );

    const playlist = await api.post(
        '/playlists',
        {
            name: validName,
            coverUri: normalizeCoverUri(coverUri),
            clientOperationId: operationId,
        },
        session
    );

    return validatePlaylistResponse(playlist);
}

// ==========================================
// 10. MODIFIER UNE PLAYLIST
// ==========================================

export async function updatePlaylistApi({
    token,
    profileId,
    playlistId,
    name,
    coverUri,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const id = validateId(
        playlistId,
        'playlist'
    );

    const body = {};

    // Modifier uniquement les champs fournis.
    if (name !== undefined) {
        body.name = validateName(name);
    }

    if (coverUri !== undefined) {
        body.coverUri = normalizeCoverUri(
            coverUri
        );
    }

    if (Object.keys(body).length === 0) {
        throw new ApiError(
            'Aucune modification à enregistrer.',
            { code: 'EMPTY_UPDATE' }
        );
    }

    const playlist = await api.patch(
        `/playlists/${id}`,
        body,
        session
    );

    return validatePlaylistResponse(playlist);
}

// ==========================================
// 11. SUPPRIMER UNE PLAYLIST
// ==========================================

export async function deletePlaylistApi({
    token,
    profileId,
    playlistId,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const id = validateId(
        playlistId,
        'playlist'
    );

    try {
        await api.delete(
            `/playlists/${id}`,
            session
        );

        return true;

    } catch (error) {
        // La playlist n'existe déjà plus.
        if (isNotFoundError(error)) {
            return true;
        }

        throw error;
    }
}

// ==========================================
// 12. AJOUTER UNE CHANSON À UNE PLAYLIST
// ==========================================

export async function addSongToPlaylistApi({
    token,
    profileId,
    playlistId,
    songId,
    position,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const validPlaylistId = validateId(
        playlistId,
        'playlist'
    );

    const validSongId = validateId(
        songId,
        'chanson'
    );

    const body = {
        songId: validSongId,
    };

    // Si aucune position n'est fournie,
    // le backend place la chanson à la fin.
    if (position != null) {
        const parsedPosition = Number(position);

        if (
            !Number.isSafeInteger(parsedPosition) ||
            parsedPosition < 0
        ) {
            throw new ApiError(
                'Position de chanson invalide.',
                { code: 'INVALID_POSITION' }
            );
        }

        body.position = parsedPosition;
    }

    const result = await api.post(
        `/playlists/${validPlaylistId}/songs`,
        body,
        session
    );

    if (
        !result ||
        typeof result !== 'object' ||
        Number(result.songId) !== validSongId ||
        Number(result.playlistId) !== validPlaylistId
    ) {
        throw new ApiError(
            'La réponse du serveur est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return result;
}

// ==========================================
// 13. RETIRER UNE CHANSON D'UNE PLAYLIST
// ==========================================

export async function removeSongFromPlaylistApi({
    token,
    profileId,
    playlistId,
    songId,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const validPlaylistId = validateId(
        playlistId,
        'playlist'
    );

    const validSongId = validateId(
        songId,
        'chanson'
    );

    try {
        await api.delete(
            `/playlists/${validPlaylistId}/songs/${validSongId}`,
            session
        );

        return true;

    } catch (error) {
        // La relation n'existe déjà plus.
        if (isNotFoundError(error)) {
            return true;
        }

        throw error;
    }
}