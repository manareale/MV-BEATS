// services/profiles.api.js

import api, { ApiError } from './apiClient';

// ==========================================
// 1. VALIDATION DU TOKEN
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

// ==========================================
// 2. VALIDATION DU NOM DU PROFIL
// ==========================================

function validateProfileName(name) {
    const normalizedName =
        typeof name === 'string'
            ? name.trim()
            : '';

    if (!normalizedName) {
        throw new ApiError(
            'Veuillez entrer un nom de profil.',
            { code: 'INVALID_PROFILE_NAME' }
        );
    }

    if (normalizedName.length > 100) {
        throw new ApiError(
            'Le nom du profil ne peut pas dépasser 100 caractères.',
            { code: 'INVALID_PROFILE_NAME' }
        );
    }

    return normalizedName;
}

// ==========================================
// 3. NORMALISATION DE L'AVATAR
// ==========================================

function normalizeAvatarUri(avatarUri) {
    if (
        typeof avatarUri !== 'string' ||
        !avatarUri.trim()
    ) {
        return null;
    }

    return avatarUri.trim();
}

// ==========================================
// 4. NORMALISATION D'UN PROFIL
// ==========================================

function normalizeProfile(profile) {
    const id = Number(profile?.id);

    if (
        !profile ||
        typeof profile !== 'object' ||
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof profile.name !== 'string' ||
        !profile.name.trim()
    ) {
        throw new ApiError(
            'Les données du profil sont invalides.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return {
        ...profile,

        id,

        name: profile.name.trim(),

        avatarUri: normalizeAvatarUri(
            profile.avatarUri ??
            profile.avatar_uri
        ),

        createdAt:
            profile.createdAt ??
            profile.created_at ??
            null,
    };
}

// ==========================================
// 5. RÉCUPÉRER LES PROFILS
// ==========================================

export async function fetchProfiles({
    token,
} = {}) {
    const validToken = validateToken(token);

    const profiles = await api.get(
        '/profiles',
        {
            token: validToken,
        }
    );

    if (!Array.isArray(profiles)) {
        throw new ApiError(
            'La liste des profils est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return profiles.map(normalizeProfile);
}

// ==========================================
// 6. CRÉER UN PROFIL
// ==========================================

export async function createProfileApi({
    token,
    name,
    avatarUri = null,
} = {}) {
    const validToken = validateToken(token);

    const validName = validateProfileName(name);

    const validAvatarUri =
        normalizeAvatarUri(avatarUri);

    const profile = await api.post(
        '/profiles',
        {
            name: validName,
            avatarUri: validAvatarUri,
        },
        {
            token: validToken,
        }
    );

    return normalizeProfile(profile);
}

// ==========================================
// 7. CRÉER UN PROFIL PRINCIPAL SI NÉCESSAIRE
// ==========================================

export async function ensureDefaultProfile({
    token,
    displayName,
} = {}) {
    const profiles = await fetchProfiles({
        token,
    });

    // Ne pas créer de profil supplémentaire
    // si l'utilisateur en possède déjà.
    if (profiles.length > 0) {
        return profiles;
    }

    const defaultName =
        typeof displayName === 'string' &&
        displayName.trim()
            ? displayName.trim().slice(0, 100)
            : 'Profil principal';

    const profile = await createProfileApi({
        token,
        name: defaultName,
        avatarUri: null,
    });

    return [profile];
}