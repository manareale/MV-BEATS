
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

import {
    HistoryProvider,
} from '../contexts/HistoryContext';

// Protection contre les erreurs inattendues
import ErrorBoundary from '../components/ErrorBoundary';

// ==========================================
// NAVIGATION PRINCIPALE
// ==========================================

function RootNavigator() {

    const { colors } = useTheme();

    const {
        isAuthenticated,
        profile,
    } = useAuth();

    return (

        <>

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

                    <Stack.Screen name="connexion" />

                </Stack.Protected>

                {/* Utilisateur connecté sans profil */}
                <Stack.Protected
                    guard={isAuthenticated && !profile}
                >

                    <Stack.Screen name="selection-profil" />

                </Stack.Protected>

                {/* Utilisateur connecté avec profil */}
                <Stack.Protected
                    guard={isAuthenticated && !!profile}
                >

                    <Stack.Screen name="(tabs)" />

                    {/* Lecteur musical */}
                    <Stack.Screen
                        name="lecteur"
                        options={{
                            presentation: 'modal',
                            animation: 'slide_from_bottom',
                        }}
                    />

                    {/* Favoris */}
                    <Stack.Screen name="favoris" />

                    {/* Playlists */}
                    <Stack.Screen name="playlists" />

                    {/* Création de playlist */}
                    <Stack.Screen name="creer-playlist" />

                    {/* Détail playlist */}
                    <Stack.Screen name="playlist/[id]" />

                    {/* Détail chanson */}
                    <Stack.Screen
                        name="chanson/[id]"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                    {/* Historique de lecture */}
                    <Stack.Screen
                        name="historique"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                    {/* Statistiques */}
                    <Stack.Screen
                        name="statistiques"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                </Stack.Protected>

            </Stack>

        </>

    );

}

// ==========================================
// LECTEUR ASSOCIÉ AU PROFIL ACTIF
// ==========================================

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

// ==========================================
// LAYOUT PRINCIPAL
// ==========================================

export default function RootLayout() {

    return (

        <GestureHandlerRootView style={{ flex: 1 }}>

            {/* Gestion des thèmes */}
            <ThemeProvider>

                {/* Protection contre les erreurs de rendu */}
                <ErrorBoundary>

                    {/* Gestion de l'authentification */}
                    <AuthProvider>

                        {/* Gestion de la bibliothèque */}
                        <LibraryProvider>

                            {/* Gestion de l'historique */}
                            <HistoryProvider>

                                {/* Gestion du lecteur musical */}
                                <ProfilePlayerProvider>

                                    {/* Navigation principale */}
                                    <RootNavigator />

                                </ProfilePlayerProvider>

                            </HistoryProvider>

                        </LibraryProvider>

                    </AuthProvider>

                </ErrorBoundary>

            </ThemeProvider>

        </GestureHandlerRootView>

    );

}
