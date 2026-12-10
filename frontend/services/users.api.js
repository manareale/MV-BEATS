
// services/users.api.js

import api, { ApiError } from './apiClient';

// ==========================================
// 1. VALIDATION
// ==========================================

function validateToken(token) {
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

function validateUserId(value) {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(
            'Identifiant utilisateur invalide.',
            { code: 'INVALID_USER_ID' }
        );
    }

    return id;
}

// ==========================================
// 2. NORMALISATION DES UTILISATEURS
// ==========================================

export function normalizeApiUser(user) {
    if (!user || typeof user !== 'object') {
        throw new ApiError(
            'Utilisateur invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const role = String(user.role ?? '').toUpperCase();

    if (!['ADMIN', 'CLIENT'].includes(role)) {
        throw new ApiError(
            'Rôle utilisateur invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const rawIsActive =
        user.isActive ?? user.is_active ?? true;

    return {
        id: validateUserId(user.id),

        email: user.email ?? '',

        displayName:
            user.displayName ??
            user.display_name ??
            'Utilisateur',

        role,

        isActive: ![
            false,
            0,
            '0',
            'false',
        ].includes(rawIsActive),
    };
}

// ==========================================
// 3. RÉCUPÉRER LES UTILISATEURS — ADMIN
// ==========================================

export async function fetchUsers(options = {}) {
    const token = validateToken(options.token);

    const rows = await api.get('/users', {
        token,
    });

    if (!Array.isArray(rows)) {
        throw new ApiError(
            'La liste des utilisateurs est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return rows.map(normalizeApiUser);
}

// ==========================================
// 4. MODIFIER LE NOM D'UN UTILISATEUR
// ==========================================

export async function updateUser(
    id,
    data,
    options = {}
) {
    const token = validateToken(options.token);
    const userId = validateUserId(id);

    const displayName =
        typeof data?.displayName === 'string'
            ? data.displayName.trim()
            : '';

    if (!displayName || displayName.length > 100) {
        throw new ApiError(
            'Le nom doit contenir entre 1 et 100 caractères.',
            { code: 'INVALID_DISPLAY_NAME' }
        );
    }

    return api.put(
        `/users/${encodeURIComponent(userId)}`,
        { displayName },
        { token }
    );
}

// ==========================================
// 5. SUPPRIMER SON PROPRE COMPTE
// ==========================================

export async function deleteAccount(
    password,
    options = {}
) {
    const token = validateToken(options.token);

    // Vérifier que le mot de passe est fourni.
    if (
        typeof password !== 'string' ||
        password.length === 0
    ) {
        throw new ApiError(
            'Le mot de passe est obligatoire.',
            {
                status: 400,
                code: 'INVALID_PASSWORD',
            }
        );
    }

    // Envoyer la demande de suppression au backend.
    const response = await api.delete('/users/me', {
        token,
        body: {
            password,
        },
    });

    // Vérifier la réponse du serveur.
    if (
        !response ||
        response.success !== true ||
        !Array.isArray(response.deletedProfileIds)
    ) {
        throw new ApiError(
            'Réponse de suppression invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    // Normaliser les identifiants retournés.
    const deletedUserId = validateUserId(
        response.deletedUserId
    );

    const deletedProfileIds = [
        ...new Set(
            response.deletedProfileIds.map(
                validateUserId
            )
        ),
    ];

    return {
        success: true,

        message:
            response.message ??
            'Votre compte a été supprimé définitivement.',

        deletedUserId,

        deletedProfileIds,
    };
}
