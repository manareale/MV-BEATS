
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

// Navigateur principal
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
        <Stack.Protected guard={!isAuthenticated}>

          <Stack.Screen name="connexion" />

        </Stack.Protected>

        {/* Utilisateur connecté sans profil actif */}
        <Stack.Protected
          guard={isAuthenticated && !profile}
        >

          <Stack.Screen name="selection-profil" />

        </Stack.Protected>

        {/* Utilisateur connecté avec un profil actif */}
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

        </Stack.Protected>

      </Stack>

    </>
  );
}

// Réinitialiser le lecteur lors du changement de profil
function ProfilePlayerProvider({ children }) {

  const { profile } = useAuth();

  return (
    <PlayerProvider key={profile?.id ?? 'guest'}>

      {children}

    </PlayerProvider>
  );
}

// Layout principal de MV Beats
export default function RootLayout() {

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>

      <ThemeProvider>

        <AuthProvider>

          <ProfilePlayerProvider>

            <RootNavigator />

          </ProfilePlayerProvider>

        </AuthProvider>

      </ThemeProvider>

    </GestureHandlerRootView>
  );
}
