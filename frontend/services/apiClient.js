// services/apiClient.js

/**
 * MV Beats - Client HTTP centralisé.
 *
 * Responsabilités :
 * - Configuration du serveur.
 * - Communication HTTP.
 * - Authentification JWT.
 * - Identification du profil actif.
 * - Gestion des réponses JSON.
 * - Gestion des erreurs réseau et HTTP.
 * - Gestion des délais d'attente.
 */

// ==========================================
// 1. CONFIGURATION
// ==========================================

export const API_BASE_URL = (
    process.env.EXPO_PUBLIC_API_URL ?? ''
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
// 3. VALIDATION DE LA CONFIGURATION
// ==========================================

function validateBaseUrl() {
    if (!API_BASE_URL) {
        throw new ApiError(
            "L'adresse du serveur est manquante. Vérifiez EXPO_PUBLIC_API_URL dans le fichier .env.",
            {
                code: 'API_CONFIG_ERROR',
            }
        );
    }

    try {
        const url = new URL(API_BASE_URL);

        if (
            !['http:', 'https:'].includes(url.protocol) ||
            !url.hostname ||
            url.username ||
            url.password ||
            url.search ||
            url.hash
        ) {
            throw new Error('URL invalide');
        }

    } catch {
        throw new ApiError(
            "L'adresse du serveur est invalide. Vérifiez la configuration de l'application.",
            {
                code: 'API_CONFIG_ERROR',
            }
        );
    }

    return API_BASE_URL;
}

// ==========================================
// 4. CONSTRUCTION DE L'URL
// ==========================================

function buildUrl(path, query = {}) {
    const baseUrl = validateBaseUrl();

    if (
        typeof path !== 'string' ||
        !path.trim() ||
        /^https?:\/\//i.test(path) ||
        path.startsWith('//')
    ) {
        throw new ApiError(
            'Le chemin de la requête est invalide.',
            {
                code: 'INVALID_PATH',
            }
        );
    }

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

    const separator = normalizedPath.includes('?')
        ? '&'
        : '?';

    return (
        `${baseUrl}${normalizedPath}` +
        (
            queryString
                ? `${separator}${queryString}`
                : ''
        )
    );
}

// ==========================================
// 5. VALIDATION DU TOKEN
// ==========================================

function normalizeToken(token) {
    // Certaines routes sont publiques.
    if (token === null || token === undefined) {
        return null;
    }

    if (
        typeof token !== 'string' ||
        !token.trim() ||
        /\s/.test(token.trim())
    ) {
        throw new ApiError(
            "Le jeton d'authentification est invalide.",
            {
                status: 401,
                code: 'INVALID_TOKEN',
            }
        );
    }

    return token.trim();
}

// ==========================================
// 6. VALIDATION DU PROFIL
// ==========================================

function normalizeProfileId(profileId) {
    // Toutes les routes ne nécessitent pas un profil.
    if (
        profileId === null ||
        profileId === undefined
    ) {
        return null;
    }

    if (
        typeof profileId !== 'number' &&
        typeof profileId !== 'string'
    ) {
        throw new ApiError(
            'Identifiant de profil invalide.',
            {
                code: 'INVALID_PROFILE_ID',
            }
        );
    }

    if (
        typeof profileId === 'string' &&
        !/^\d+$/.test(profileId.trim())
    ) {
        throw new ApiError(
            'Identifiant de profil invalide.',
            {
                code: 'INVALID_PROFILE_ID',
            }
        );
    }

    const id = Number(profileId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(
            'Identifiant de profil invalide.',
            {
                code: 'INVALID_PROFILE_ID',
            }
        );
    }

    return id;
}

// ==========================================
// 7. VALIDATION DU TIMEOUT
// ==========================================

function normalizeTimeout(timeout) {
    const value = Number(timeout);

    if (
        !Number.isFinite(value) ||
        value <= 0 ||
        value > 2147483647
    ) {
        return DEFAULT_TIMEOUT;
    }

    return value;
}

// ==========================================
// 8. MESSAGES D'ERREUR HTTP
// ==========================================

function getHttpErrorMessage(status, data) {
    // Le backend utilise principalement "erreur".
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

    if (
        typeof data?.error === 'string' &&
        data.error.trim()
    ) {
        return data.error;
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

        case 405:
            return 'Cette opération est interdite sur cette ressource.';

        case 408:
            return 'Le délai de la requête est dépassé.';

        case 409:
            return 'Un conflit est survenu avec les données existantes.';

        case 413:
            return 'Les données envoyées sont trop volumineuses.';

        case 422:
            return 'Les données envoyées ne peuvent pas être traitées.';

        case 429:
            return 'Trop de requêtes. Veuillez réessayer plus tard.';

        case 500:
            return 'Une erreur est survenue sur le serveur.';

        case 502:
            return 'Le serveur distant a retourné une réponse invalide.';

        case 503:
            return 'Le serveur est temporairement indisponible.';

        case 504:
            return 'Le serveur distant met trop de temps à répondre.';

        default:
            return `Erreur HTTP ${status}.`;
    }
}

// ==========================================
// 9. SÉRIALISATION JSON
// ==========================================

function serializeBody(body) {
    if (body === undefined) {
        return undefined;
    }

    try {
        const result = JSON.stringify(body);

        if (result === undefined) {
            throw new Error('Corps invalide');
        }

        return result;

    } catch {
        throw new ApiError(
            'Impossible de préparer les données à envoyer.',
            {
                code: 'INVALID_REQUEST_BODY',
            }
        );
    }
}

// ==========================================
// 10. REQUÊTE HTTP PRINCIPALE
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
    // Valider la configuration avant la requête.
    const url = buildUrl(path, query);

    const validToken = normalizeToken(token);

    const validProfileId =
        normalizeProfileId(profileId);

    const validTimeout =
        normalizeTimeout(timeout);

    const httpMethod = String(method)
        .trim()
        .toUpperCase();

    // Méthodes utilisées par notre API.
    const allowedMethods = [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'HEAD',
        'OPTIONS',
    ];

    if (!allowedMethods.includes(httpMethod)) {
        throw new ApiError(
            'Méthode HTTP invalide.',
            {
                code: 'INVALID_HTTP_METHOD',
            }
        );
    }

    // GET et HEAD ne doivent pas contenir de corps.
    if (
        ['GET', 'HEAD'].includes(httpMethod) &&
        body !== undefined
    ) {
        throw new ApiError(
            'Cette requête ne peut pas contenir de corps.',
            {
                code: 'INVALID_REQUEST_BODY',
            }
        );
    }

    // Préparer le JSON avant de démarrer le timeout.
    const requestBody = serializeBody(body);

    // ======================================
    // EN-TÊTES HTTP
    // ======================================

    const headers = {
        Accept: 'application/json',
    };

    if (requestBody !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    // Authentification JWT.
    if (validToken) {
        headers.Authorization =
            `Bearer ${validToken}`;
    }

    // Identification du profil actif.
    if (validProfileId !== null) {
        headers['X-Profile-Id'] =
            String(validProfileId);
    }

    // ======================================
    // GESTION DU TIMEOUT
    // ======================================

    const controller = new AbortController();

    let didTimeout = false;

    const timeoutId = setTimeout(() => {
        didTimeout = true;
        controller.abort();
    }, validTimeout);

    try {
        // ==================================
        // ENVOI DE LA REQUÊTE
        // ==================================

        const response = await fetch(url, {
            method: httpMethod,
            headers,
            signal: controller.signal,

            ...(requestBody !== undefined
                ? { body: requestBody }
                : {}),
        });

        // Certaines routes ne retournent aucun contenu.
        if (
            response.ok &&
            (
                response.status === 204 ||
                response.status === 205 ||
                httpMethod === 'HEAD'
            )
        ) {
            return null;
        }

        // ==================================
        // LECTURE DE LA RÉPONSE
        // ==================================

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

        // ==================================
        // ERREURS HTTP
        // ==================================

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

        // Une réponse HTML inattendue peut indiquer
        // une mauvaise adresse ou un mauvais serveur.
        if (invalidJson) {
            throw new ApiError(
                'Le serveur a retourné une réponse invalide. Vérifiez son adresse et sa configuration.',
                {
                    status: response.status,
                    code: 'INVALID_RESPONSE',
                }
            );
        }

        return data;

    } catch (error) {
        // Préserver les erreurs API déjà traitées.
        if (error instanceof ApiError) {
            throw error;
        }

        // Délai d'attente dépassé.
        if (didTimeout) {
            throw new ApiError(
                'Le serveur met trop de temps à répondre. Vérifiez que le backend fonctionne.',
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
                'Impossible de communiquer avec le serveur. Vérifiez votre réseau et que le backend est démarré.',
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
        // Évite de conserver un timeout inutile.
        clearTimeout(timeoutId);
    }
}

// ==========================================
// 11. MÉTHODES HTTP SIMPLIFIÉES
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
// 12. IDENTIFICATION DES ERREURS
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