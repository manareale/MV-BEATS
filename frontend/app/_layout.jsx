import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import {
    GestureHandlerRootView,
} from 'react-native-gesture-handler';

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

import ErrorBoundary from '../components/ErrorBoundary';
import SyncCoordinator from '../components/SyncCoordinator';

function RootNavigator() {
    const { colors } = useTheme();

    const {
        user,
        isAuthenticated,
        profile,
    } = useAuth();

    // Vérifier le rôle du compte
    const isAdmin =
        isAuthenticated &&
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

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

                {/* Application musicale */}
                <Stack.Protected
                    guard={isAuthenticated && !!profile}
                >
                    <Stack.Screen name="(tabs)" />

                    <Stack.Screen
                        name="lecteur"
                        options={{
                            presentation: 'modal',
                            animation: 'slide_from_bottom',
                        }}
                    />

                    <Stack.Screen name="favoris" />

                    <Stack.Screen name="playlists" />

                    <Stack.Screen name="creer-playlist" />

                    <Stack.Screen name="playlist/[id]" />

                    <Stack.Screen
                        name="chanson/[id]"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                    <Stack.Screen
                        name="historique"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                    <Stack.Screen
                        name="statistiques"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                    {/* Page Paramètres */}
                    <Stack.Screen
                        name="parametres"
                        options={{
                            animation: 'slide_from_right',
                        }}
                    />

                </Stack.Protected>

                {/* Administration : compte ADMIN uniquement */}
                <Stack.Protected
                    guard={isAdmin && !!profile}
                >
                    <Stack.Screen
                        name="admin"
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

export default function RootLayout() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <ThemeProvider>
                <ErrorBoundary>
                    <AuthProvider>
                        <LibraryProvider>
                            <SyncCoordinator />

                            <HistoryProvider>
                                <ProfilePlayerProvider>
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