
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
        <Stack.Protected
          guard={!isAuthenticated}
        >
          <Stack.Screen name="connexion" />
        </Stack.Protected>

        <Stack.Protected
          guard={isAuthenticated && !profile}
        >
          <Stack.Screen name="selection-profil" />
        </Stack.Protected>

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
        </Stack.Protected>
      </Stack>
    </>
  );
}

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
