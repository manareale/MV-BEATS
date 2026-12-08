// services/sync.api.js

import api, { ApiError } from './apiClient';

// ==========================================
// 1. TYPES D'OPÉRATIONS
// ==========================================

export const SYNC_TYPES = Object.freeze({
    FAVORITE_ADD: 'FAVORITE_ADD',
    FAVORITE_REMOVE: 'FAVORITE_REMOVE',

    PLAYLIST_CREATE: 'PLAYLIST_CREATE',
    PLAYLIST_UPDATE: 'PLAYLIST_UPDATE',
    PLAYLIST_DELETE: 'PLAYLIST_DELETE',

    PLAYLIST_SONG_ADD: 'PLAYLIST_SONG_ADD',
    PLAYLIST_SONG_REMOVE: 'PLAYLIST_SONG_REMOVE',
});

// ==========================================
// 2. STATUTS DE SYNCHRONISATION
// ==========================================

export const SYNC_STATUS = Object.freeze({
    OK: 'OK',
    ERROR: 'ERROR',
    NOT_FOUND: 'NOT_FOUND',
    UNKNOWN_OPERATION: 'UNKNOWN_OPERATION',
    PLAYLIST_NOT_FOUND: 'PLAYLIST_NOT_FOUND',
    SONG_NOT_FOUND: 'SONG_NOT_FOUND',
});

// ==========================================
// 3. VALIDATION DE LA SESSION
// ==========================================

function validateSession(token, profileId) {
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

    return {
        token: token.trim(),
        profileId: validateId(profileId, 'profil'),
    };
}

// ==========================================
// 4. VALIDATION DES IDENTIFIANTS
// ==========================================

function validateId(value, entity) {
    const validType =
        typeof value === 'number' ||
        typeof value === 'string';

    const id = Number(value);

    if (
        !validType ||
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            `Identifiant de ${entity} invalide.`,
            {
                code: 'INVALID_ID',
            }
        );
    }

    return id;
}

// ==========================================
// 5. VALIDATION DE L'IDENTIFIANT D'OPÉRATION
// ==========================================

function validateOperationId(operationId) {
    if (
        typeof operationId !== 'string' ||
        !operationId.trim() ||
        operationId.trim().length > 64
    ) {
        throw new ApiError(
            'Identifiant d’opération invalide.',
            {
                code: 'INVALID_OPERATION_ID',
            }
        );
    }

    return operationId.trim();
}

// ==========================================
// 6. VALIDATION DU NOM DE PLAYLIST
// ==========================================

function validatePlaylistName(name) {
    const normalizedName =
        typeof name === 'string'
            ? name.trim()
            : '';

    if (
        !normalizedName ||
        normalizedName.length > 150
    ) {
        throw new ApiError(
            'Le nom de la playlist est invalide.',
            {
                code: 'INVALID_PLAYLIST_NAME',
            }
        );
    }

    return normalizedName;
}

// ==========================================
// 7. NORMALISATION DE LA COUVERTURE
// ==========================================

function normalizeCoverUri(coverUri) {
    return typeof coverUri === 'string' &&
        coverUri.trim()
        ? coverUri.trim()
        : null;
}

// ==========================================
// 8. VALIDATION DE LA POSITION
// ==========================================

function validatePosition(position) {
    if (position == null) {
        return null;
    }

    const validType =
        typeof position === 'number' ||
        (
            typeof position === 'string' &&
            position.trim() !== ''
        );

    const parsedPosition = Number(position);

    if (
        !validType ||
        !Number.isSafeInteger(parsedPosition) ||
        parsedPosition < 0
    ) {
        throw new ApiError(
            'Position de chanson invalide.',
            {
                code: 'INVALID_POSITION',
            }
        );
    }

    return parsedPosition;
}

// ==========================================
// 9. NORMALISATION DU PAYLOAD
// ==========================================

function normalizePayload(type, payload = {}) {
    if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw new ApiError(
            'Les données de l’opération sont invalides.',
            {
                code: 'INVALID_PAYLOAD',
            }
        );
    }

    switch (type) {

        // Ajouter ou retirer un favori.
        case SYNC_TYPES.FAVORITE_ADD:
        case SYNC_TYPES.FAVORITE_REMOVE:
            return {
                songId: validateId(
                    payload.songId,
                    'chanson'
                ),
            };

        // Créer une playlist.
        case SYNC_TYPES.PLAYLIST_CREATE:
            return {
                name: validatePlaylistName(
                    payload.name
                ),

                coverUri: normalizeCoverUri(
                    payload.coverUri
                ),
            };

        // Modifier une playlist.
        case SYNC_TYPES.PLAYLIST_UPDATE: {
            const result = {
                playlistId: validateId(
                    payload.playlistId,
                    'playlist'
                ),
            };

            if (payload.name !== undefined) {
                result.name = validatePlaylistName(
                    payload.name
                );
            }

            if (payload.coverUri !== undefined) {
                result.coverUri = normalizeCoverUri(
                    payload.coverUri
                );
            }

            if (
                result.name === undefined &&
                result.coverUri === undefined
            ) {
                throw new ApiError(
                    'Aucune modification à synchroniser.',
                    {
                        code: 'EMPTY_UPDATE',
                    }
                );
            }

            return result;
        }

        // Supprimer une playlist.
        case SYNC_TYPES.PLAYLIST_DELETE:
            return {
                playlistId: validateId(
                    payload.playlistId,
                    'playlist'
                ),
            };

        // Ajouter une chanson à une playlist.
        case SYNC_TYPES.PLAYLIST_SONG_ADD: {
            const result = {
                playlistId: validateId(
                    payload.playlistId,
                    'playlist'
                ),

                songId: validateId(
                    payload.songId,
                    'chanson'
                ),
            };

            if (payload.position != null) {
                result.position = validatePosition(
                    payload.position
                );
            }

            return result;
        }

        // Retirer une chanson d'une playlist.
        case SYNC_TYPES.PLAYLIST_SONG_REMOVE:
            return {
                playlistId: validateId(
                    payload.playlistId,
                    'playlist'
                ),

                songId: validateId(
                    payload.songId,
                    'chanson'
                ),
            };

        default:
            throw new ApiError(
                `Type d’opération inconnu : ${type}`,
                {
                    code: 'UNKNOWN_OPERATION',
                }
            );
    }
}

// ==========================================
// 10. NORMALISATION D'UNE OPÉRATION
// ==========================================

export function normalizeSyncOperation(operation) {
    if (
        !operation ||
        typeof operation !== 'object' ||
        Array.isArray(operation)
    ) {
        throw new ApiError(
            'Opération de synchronisation invalide.',
            {
                code: 'INVALID_OPERATION',
            }
        );
    }

    const operationId = validateOperationId(
        operation.operationId
    );

    const type = operation.type;

    if (!Object.values(SYNC_TYPES).includes(type)) {
        throw new ApiError(
            'Type de synchronisation invalide.',
            {
                code: 'UNKNOWN_OPERATION',
            }
        );
    }

    return {
        operationId,
        type,

        payload: normalizePayload(
            type,
            operation.payload
        ),
    };
}

// ==========================================
// 11. VALIDATION DE L'HEURE SERVEUR
// ==========================================

function validateServerTime(serverTime) {
    if (
        typeof serverTime !== 'string' ||
        !serverTime.trim()
    ) {
        throw new ApiError(
            'L’heure retournée par le serveur est invalide.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    // Conserver le format original du backend.
    return serverTime;
}

// ==========================================
// 12. PUSH : ENVOYER LES OPÉRATIONS LOCALES
// ==========================================

export async function pushSyncOperations({
    token,
    profileId,
    operations = [],
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    if (!Array.isArray(operations)) {
        throw new ApiError(
            'Les opérations doivent former un tableau.',
            {
                code: 'INVALID_OPERATIONS',
            }
        );
    }

    // Rien à synchroniser.
    if (operations.length === 0) {
        return {
            serverTime: null,
            results: [],
        };
    }

    const normalizedOperations = operations.map(
        normalizeSyncOperation
    );

    // Empêcher les doublons dans une même requête.
    const operationIds = new Set();

    for (const operation of normalizedOperations) {
        if (operationIds.has(operation.operationId)) {
            throw new ApiError(
                'Une opération apparaît plusieurs fois.',
                {
                    code: 'DUPLICATE_OPERATION',
                }
            );
        }

        operationIds.add(operation.operationId);
    }

    const response = await api.post(
        '/sync/push',
        {
            operations: normalizedOperations,
        },
        {
            ...session,
            timeout: 30000,
        }
    );

    if (
        !response ||
        typeof response !== 'object' ||
        !Array.isArray(response.results)
    ) {
        throw new ApiError(
            'La réponse de synchronisation est invalide.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    const serverTime = validateServerTime(
        response.serverTime
    );

    // Vérifier que chaque opération possède
    // exactement un résultat correspondant.
    const receivedIds = new Set();

    for (const result of response.results) {
        if (
            !result ||
            typeof result.operationId !== 'string' ||
            !operationIds.has(result.operationId) ||
            receivedIds.has(result.operationId) ||
            typeof result.status !== 'string' ||
            !result.status.trim()
        ) {
            throw new ApiError(
                'Un résultat de synchronisation est invalide.',
                {
                    code: 'INVALID_RESPONSE',
                }
            );
        }

        receivedIds.add(result.operationId);
    }

    if (receivedIds.size !== operationIds.size) {
        throw new ApiError(
            'Certains résultats de synchronisation sont manquants.',
            {
                code: 'INCOMPLETE_SYNC_RESPONSE',
            }
        );
    }

    return {
        serverTime,
        results: response.results,
    };
}

// ==========================================
// 13. PULL : RÉCUPÉRER LES DONNÉES SERVEUR
// ==========================================

export async function pullSyncChanges({
    token,
    profileId,
    lastSync = null,
} = {}) {
    const session = validateSession(
        token,
        profileId
    );

    const query = {};

    if (lastSync != null) {
        if (
            typeof lastSync !== 'string' ||
            !lastSync.trim()
        ) {
            throw new ApiError(
                'La date de synchronisation est invalide.',
                {
                    code: 'INVALID_LAST_SYNC',
                }
            );
        }

        query.lastSync = lastSync.trim();
    }

    const response = await api.get(
        '/sync/pull',
        {
            ...session,
            query,
            timeout: 30000,
        }
    );

    if (
        !response ||
        typeof response !== 'object' ||
        !Array.isArray(response.favorites) ||
        !Array.isArray(response.playlists) ||
        !Array.isArray(response.playlistSongs)
    ) {
        throw new ApiError(
            'Les données de synchronisation sont invalides.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    return {
        serverTime: validateServerTime(
            response.serverTime
        ),

        favorites: response.favorites,

        playlists: response.playlists,

        playlistSongs: response.playlistSongs,
    };
}

// ==========================================
// 14. IDENTIFIER UNE OPÉRATION RÉUSSIE
// ==========================================

export function isSyncOperationSuccessful(result) {
    return result?.status === SYNC_STATUS.OK;
}

// ==========================================
// 15. SÉPARER LES RÉSULTATS
// ==========================================

export function summarizeSyncResults(results = []) {
    if (!Array.isArray(results)) {
        throw new ApiError(
            'Les résultats doivent former un tableau.',
            {
                code: 'INVALID_RESPONSE',
            }
        );
    }

    const successful = [];
    const failed = [];

    for (const result of results) {
        if (isSyncOperationSuccessful(result)) {
            successful.push(result);
        } else {
            failed.push(result);
        }
    }

    return {
        total: results.length,

        successCount: successful.length,

        failureCount: failed.length,

        successful,

        failed,

        allSuccessful: failed.length === 0,
    };
}