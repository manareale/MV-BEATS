import React from 'react';
import { Stack, Redirect } from 'expo-router';

import { useAuth } from '../../contexts/AuthContext';

export default function AdminLayout() {
    const { user, token, profile } = useAuth();

    // Vérification du rôle du compte authentifié.
    const isAdmin =
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

    // Vérification de la connexion.
    if (!token || !user) {
        return <Redirect href="/connexion" />;
    }

    // Vérification du profil actif.
    if (!profile) {
        return <Redirect href="/selection-profil" />;
    }

    // Interdire l'accès aux utilisateurs ordinaires.
    if (!isAdmin) {
        return <Redirect href="/" />;
    }

    // Navigation réservée aux administrateurs.
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
            }}
        />
    );
}