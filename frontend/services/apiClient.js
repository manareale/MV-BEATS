// services/apiClient.js

/**
 * MV Beats - Client HTTP centralisé.
 *
 * Responsabilités :
 * - Configuration de l'adresse du backend.
 * - Construction des requêtes HTTP.
 * - Transmission du token JWT.
 * - Transmission du profil actif.
 * - Gestion des réponses JSON.
 * - Gestion des erreurs HTTP et réseau.
 * - Gestion des délais d'attente.
 */

// ==========================================
// 1. CONFIGURATION
// ==========================================

export const API_BASE_URL = (
    process.env.EXPO_PUBLIC_API_URL ||
    'http://localhost:3000'
).trim().replace(/\/+$/, '');

const DEFAULT_TIMEOUT = 15000;

// ==========================================
// 2. CLASSE D'ERREUR PERSONNALISÉE
// ==========================================

export class ApiError extends Error {
    constructor(
        message,
        {
            status = null,
            code = 'API_ERROR',
            data = null,
        } = {}
    ) {
        super(message);

        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.data = data;
    }
}

// ==========================================
// 3. CONSTRUCTION DE L'URL
// ==========================================

function buildUrl(path, query = {}) {
    const normalizedPath = path.startsWith('/')
        ? path
        : `/${path}`;

    const params = new URLSearchParams();

    Object.entries(query ?? {}).forEach(
        ([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                value !== ''
            ) {
                params.set(key, String(value));
            }
        }
    );

    const queryString = params.toString();

    return (
        `${API_BASE_URL}${normalizedPath}` +
        (queryString ? `?${queryString}` : '')
    );
}

// ==========================================
// 4. MESSAGES D'ERREUR HTTP
// ==========================================

function getHttpErrorMessage(status, data) {
    // Le backend MV Beats utilise "erreur".
    if (
        typeof data?.erreur === 'string' &&
        data.erreur.trim()
    ) {
        return data.erreur;
    }

    if (
        typeof data?.message === 'string' &&
        data.message.trim()
    ) {
        return data.message;
    }

    switch (status) {
        case 400:
            return 'Les données envoyées sont invalides.';

        case 401:
            return 'Authentification requise ou session expirée.';

        case 403:
            return 'Vous ne disposez pas des autorisations nécessaires.';

        case 404:
            return 'La ressource demandée est introuvable.';

        case 409:
            return 'Un conflit est survenu avec les données existantes.';

        case 429:
            return 'Trop de requêtes. Veuillez réessayer plus tard.';

        case 500:
            return 'Une erreur est survenue sur le serveur.';

        case 503:
            return 'Le serveur est temporairement indisponible.';

        default:
            return `Erreur HTTP ${status}.`;
    }
}

// ==========================================
// 5. REQUÊTE HTTP PRINCIPALE
// ==========================================

export async function apiRequest(
    path,
    {
        method = 'GET',
        token = null,
        profileId = null,
        body = undefined,
        query = {},
        timeout = DEFAULT_TIMEOUT,
    } = {}
) {
    const url = buildUrl(path, query);

    const headers = {
        Accept: 'application/json',
    };

    // Ajouter le type JSON uniquement si nécessaire.
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    // Authentification JWT.
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    // Identification du profil actif.
    if (
        profileId !== null &&
        profileId !== undefined
    ) {
        headers['X-Profile-Id'] = String(profileId);
    }

    const controller = new AbortController();

    let didTimeout = false;

    // Annuler la requête si le serveur ne répond pas.
    const timeoutId = setTimeout(() => {
        didTimeout = true;
        controller.abort();
    }, timeout);

    try {
        const response = await fetch(url, {
            method,
            headers,
            signal: controller.signal,

            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {}),
        });

        // Certaines routes retournent HTTP 204.
        // Exemple : suppression ou déconnexion.
        if (response.status === 204) {
            return null;
        }

        const responseText = await response.text();

        let data = null;
        let invalidJson = false;

        if (responseText.trim()) {
            try {
                data = JSON.parse(responseText);
            } catch {
                invalidJson = true;
            }
        }

        // Traiter les erreurs retournées par Express.
        if (!response.ok) {
            throw new ApiError(
                getHttpErrorMessage(
                    response.status,
                    data
                ),
                {
                    status: response.status,
                    code: `HTTP_${response.status}`,
                    data,
                }
            );
        }

        // Une réponse non JSON inattendue peut
        // indiquer une mauvaise URL du serveur.
        if (invalidJson) {
            throw new ApiError(
                'Le serveur a retourné une réponse invalide.',
                {
                    status: response.status,
                    code: 'INVALID_RESPONSE',
                }
            );
        }

        return data;

    } catch (error) {
        // Préserver les erreurs HTTP déjà traitées.
        if (error instanceof ApiError) {
            throw error;
        }

        // Délai d'attente dépassé.
        if (didTimeout) {
            throw new ApiError(
                'Le serveur met trop de temps à répondre.',
                {
                    code: 'TIMEOUT',
                }
            );
        }

        // Requête annulée.
        if (error?.name === 'AbortError') {
            throw new ApiError(
                'La requête a été annulée.',
                {
                    code: 'REQUEST_ABORTED',
                }
            );
        }

        // Serveur inaccessible ou problème réseau.
        if (error instanceof TypeError) {
            throw new ApiError(
                'Impossible de communiquer avec le serveur. Vérifiez votre connexion.',
                {
                    code: 'NETWORK_ERROR',
                }
            );
        }

        // Autre erreur inattendue.
        throw new ApiError(
            error?.message ||
                'Une erreur inattendue est survenue.',
            {
                code: 'UNKNOWN_ERROR',
            }
        );

    } finally {
        clearTimeout(timeoutId);
    }
}

// ==========================================
// 6. MÉTHODES HTTP SIMPLIFIÉES
// ==========================================

export const api = {
    get(path, options = {}) {
        return apiRequest(path, {
            ...options,
            method: 'GET',
        });
    },

    post(path, body, options = {}) {
        return apiRequest(path, {
            ...options,
            method: 'POST',
            body,
        });
    },

    put(path, body, options = {}) {
        return apiRequest(path, {
            ...options,
            method: 'PUT',
            body,
        });
    },

    patch(path, body, options = {}) {
        return apiRequest(path, {
            ...options,
            method: 'PATCH',
            body,
        });
    },

    delete(path, options = {}) {
        return apiRequest(path, {
            ...options,
            method: 'DELETE',
        });
    },
};

// ==========================================
// 7. IDENTIFICATION DES ERREURS
// ==========================================

export function isNetworkError(error) {
    return (
        error?.code === 'NETWORK_ERROR' ||
        error?.code === 'TIMEOUT'
    );
}

export function isUnauthorizedError(error) {
    return error?.status === 401;
}

export function isForbiddenError(error) {
    return error?.status === 403;
}

export function isNotFoundError(error) {
    return error?.status === 404;
}

export default api;