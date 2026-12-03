
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import {
    GestureHandlerRootView,
} from 'react-native-gesture-handler';

// Contextes
import {
    ThemeProvider,
    useTheme,
} from '../contexts/ThemeContext';

import {
    AuthProvider,
    useAuth,
} from '../contexts/AuthContext';

import {
    PlayerProvider,
} from '../contexts/PlayerContext';

import {
    LibraryProvider,
} from '../contexts/LibraryContext';

// Navigation principale
function RootNavigator() {

    const { colors } = useTheme();

    const {
        isAuthenticated,
        profile,
    } = useAuth();

    return (
        <>

            {/* Barre de statut adaptée au thème */}
            <StatusBar style={colors.statusBar} />

            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: {
                        backgroundColor: colors.background,
                    },
                }}
            >

                {/* Utilisateur non connecté */}
                <Stack.Protected
                    guard={!isAuthenticated}
                >

                    <Stack.Screen
                        name="connexion"
                    />

                </Stack.Protected>

                {/* Utilisateur connecté sans profil actif */}
                <Stack.Protected
                    guard={isAuthenticated && !profile}
                >

                    <Stack.Screen
                        name="selection-profil"
                    />

                </Stack.Protected>

                {/* Utilisateur connecté avec profil actif */}
                <Stack.Protected
                    guard={isAuthenticated && !!profile}
                >

                    {/* Onglets principaux */}
                    <Stack.Screen
                        name="(tabs)"
                    />

                    {/* Lecteur musical */}
                    <Stack.Screen
                        name="lecteur"
                        options={{
                            presentation: 'modal',
                            animation: 'slide_from_bottom',
                        }}
                    />

                    {/* Mes favoris */}
                    <Stack.Screen
                        name="favoris"
                    />

                    {/* Mes playlists */}
                    <Stack.Screen
                        name="playlists"
                    />

                    {/* Création d'une playlist */}
                    <Stack.Screen
                        name="creer-playlist"
                    />

                    {/* Détail d'une playlist */}
                    <Stack.Screen
                        name="playlist/[id]"
                    />

                    {/* NOUVEAU : Détail d'une chanson */}
                    <Stack.Screen
                        name="chanson/[id]"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                </Stack.Protected>

            </Stack>

        </>
    );

}

// Réinitialiser le lecteur lors d'un changement de profil
function ProfilePlayerProvider({ children }) {

    const { profile } = useAuth();

    return (
        <PlayerProvider
            key={profile?.id ?? 'guest'}
        >

            {children}

        </PlayerProvider>
    );

}

// Layout principal de l'application
export default function RootLayout() {

    return (
        <GestureHandlerRootView
            style={{ flex: 1 }}
        >

            <ThemeProvider>

                <AuthProvider>

                    <LibraryProvider>

                        <ProfilePlayerProvider>

                            <RootNavigator />

                        </ProfilePlayerProvider>

                    </LibraryProvider>

                </AuthProvider>

            </ThemeProvider>

        </GestureHandlerRootView>
    );

}
