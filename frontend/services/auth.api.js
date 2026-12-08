// services/auth.api.js

import api, { ApiError } from './apiClient';

// ==========================================
// 1. VALIDATION DES DONNÉES
// ==========================================

function validateEmail(email) {
    const normalizedEmail =
        typeof email === 'string'
            ? email.trim()
            : '';

    const emailRegex = /^\S+@\S+\.\S+$/;

    if (!emailRegex.test(normalizedEmail)) {
        throw new ApiError(
            'Veuillez entrer une adresse courriel valide.',
            { code: 'INVALID_EMAIL' }
        );
    }

    return normalizedEmail;
}

function validatePassword(password, isSignUp = false) {
    if (
        typeof password !== 'string' ||
        !password
    ) {
        throw new ApiError(
            'Veuillez entrer votre mot de passe.',
            { code: 'INVALID_PASSWORD' }
        );
    }

    if (isSignUp && password.length < 6) {
        throw new ApiError(
            'Le mot de passe doit contenir au moins 6 caractères.',
            { code: 'INVALID_PASSWORD' }
        );
    }

    return password;
}

function validateDisplayName(displayName) {
    const name =
        typeof displayName === 'string'
            ? displayName.trim()
            : '';

    if (!name) {
        throw new ApiError(
            'Veuillez entrer votre nom.',
            { code: 'INVALID_DISPLAY_NAME' }
        );
    }

    if (name.length > 100) {
        throw new ApiError(
            'Le nom ne peut pas dépasser 100 caractères.',
            { code: 'INVALID_DISPLAY_NAME' }
        );
    }

    return name;
}

// ==========================================
// 2. NORMALISATION DE L'UTILISATEUR
// ==========================================

function normalizeUser(user) {
    const id = Number(user?.id);

    if (
        !user ||
        typeof user !== 'object' ||
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new ApiError(
            'Les informations utilisateur sont invalides.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    const role = String(
        user.role ?? ''
    ).toUpperCase();

    if (!['CLIENT', 'ADMIN'].includes(role)) {
        throw new ApiError(
            'Le rôle utilisateur est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return {
        ...user,
        id,
        email: user.email ?? '',
        displayName:
            user.displayName ??
            user.display_name ??
            '',
        role,
    };
}

// ==========================================
// 3. VALIDATION DE LA RÉPONSE AUTH
// ==========================================

function normalizeAuthResponse(data) {
    if (
        !data ||
        typeof data.token !== 'string' ||
        !data.token.trim() ||
        !data.user
    ) {
        throw new ApiError(
            'La réponse d’authentification est invalide.',
            { code: 'INVALID_RESPONSE' }
        );
    }

    return {
        user: normalizeUser(data.user),
        token: data.token.trim(),
    };
}

// ==========================================
// 4. INSCRIPTION
// ==========================================

export async function signUpApi({
    email,
    password,
    displayName,
} = {}) {
    const validEmail = validateEmail(email);

    const validPassword = validatePassword(
        password,
        true
    );

    const validName = validateDisplayName(
        displayName
    );

    const data = await api.post(
        '/auth/sign-up',
        {
            email: validEmail,
            password: validPassword,
            displayName: validName,
        }
    );

    return normalizeAuthResponse(data);
}

// ==========================================
// 5. CONNEXION
// ==========================================

export async function loginApi({
    email,
    password,
} = {}) {
    const validEmail = validateEmail(email);

    const validPassword = validatePassword(
        password
    );

    const data = await api.post(
        '/auth/login',
        {
            email: validEmail,
            password: validPassword,
        }
    );

    return normalizeAuthResponse(data);
}

// ==========================================
// 6. DÉCONNEXION
// ==========================================

export async function logoutApi({ token } = {}) {
    if (
        typeof token !== 'string' ||
        !token.trim()
    ) {
        return true;
    }

    await api.post(
        '/auth/logout',
        undefined,
        {
            token: token.trim(),
        }
    );

    return true;
}