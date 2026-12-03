
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

import {
  Tabs,
  useRouter,
  usePathname,
} from 'expo-router';

import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Contexte du thème
import { useTheme } from '../../contexts/ThemeContext';

// Mini-lecteur
import MiniPlayer from '../../components/MiniPlayer';

import { LibraryProvider } from '../../contexts/LibraryContext';

// Configuration des onglets
const tabConfig = [
  {
    name: 'index',
    label: 'Accueil',
    path: '/',
    icon: 'home-outline',
    activeIcon: 'home',
  },
  {
    name: 'explorer',
    label: 'Explorer',
    path: '/explorer',
    icon: 'search-outline',
    activeIcon: 'search',
  },
  {
    name: 'profil',
    label: 'Profil',
    path: '/profil',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

// Barre de navigation personnalisée
function CustomTabBar() {

  const router = useRouter();

  // Récupérer la route actuellement active
  const pathname = usePathname();

  // Thème actif
  const { colors } = useTheme();

  // Zone sécurisée du téléphone
  const insets = useSafeAreaInsets();

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>

      {/* Mini-lecteur au-dessus des onglets */}
      <MiniPlayer
        onOpen={() => router.push('/lecteur')}
      />

      {/* Barre de navigation */}
      <View
        style={[
          styles.tabBar,
          {
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >

        {tabConfig.map((tab) => {

          // Vérifier si l'onglet est actif
          const isFocused = pathname === tab.path;

          // Couleur selon l'onglet actif
          const color = isFocused
            ? colors.primary
            : colors.textSecondary;

          // Navigation avec Expo Router
          const handlePress = () => {

            if (!isFocused) {
              router.navigate(tab.path);
            }

          };

          return (
            <Pressable
              key={tab.name}
              style={styles.tabButton}
              onPress={handlePress}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{
                selected: isFocused,
              }}
            >

              {/* Icône */}
              <Ionicons
                name={
                  isFocused
                    ? tab.activeIcon
                    : tab.icon
                }
                size={25}
                color={color}
              />

              {/* Nom de l'onglet */}
              <Text
                style={[
                  styles.tabLabel,
                  { color },
                ]}
              >
                {tab.label}
              </Text>

            </Pressable>
          );

        })}

      </View>

    </View>
  );
}

// Layout principal des onglets
export default function TabsLayout() {

  return (
    <LibraryProvider>

    <Tabs
      tabBar={() => <CustomTabBar />}
      screenOptions={{
        headerShown: false,
      }}
    >

      {/* Accueil */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
        }}
      />

      {/* Explorer */}
      <Tabs.Screen
        name="explorer"
        options={{
          title: 'Explorer',
        }}
      />

      {/* Profil */}
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
        }}
      />

    </Tabs>
  </LibraryProvider>
  );
}

// Styles dynamiques
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      backgroundColor: colors.background,
    },

    tabBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 10,
    },

    tabButton: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 44,
      gap: 4,
    },

    tabLabel: {
      fontSize: 12,
      fontWeight: '600',
    },

  });
