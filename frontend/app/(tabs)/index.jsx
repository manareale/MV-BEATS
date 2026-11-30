
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import PlaylistCard from '../../components/PlaylistCard';
import SectionHeader from '../../components/SectionHeader';

// Données temporaires
import {
  songs,
  artists,
  playlists,
} from '../../data/mockData';

export default function HomeScreen() {

  // Navigation
  const router = useRouter();

  // Thème actif
  const { colors } = useTheme();

  // Profil actif
  const { profile } = useAuth();

  // Lecteur musical
  const { playOrToggle } = usePlayer();

  // Styles dynamiques
  const styles = createStyles(colors);

  // Calcul des statistiques temporaires
  const totalPlaylists = playlists.length;

  const totalFavorites = songs.filter(
    (song) => song.isFavorite
  ).length;

  const totalSongs = songs.length;

  // Statistiques à afficher
  const stats = [
    {
      id: 1,
      label: 'Playlists',
      value: totalPlaylists,
      icon: 'list-outline',
    },
    {
      id: 2,
      label: 'Favoris',
      value: totalFavorites,
      icon: 'heart-outline',
    },
    {
      id: 3,
      label: 'Chansons',
      value: totalSongs,
      icon: 'musical-notes-outline',
    },
  ];

  // Afficher les informations d'une chanson
  // Temporaire en attendant la page Détail chanson
  const handleSongPress = (song) => {
    Alert.alert(
      song.title,
      `${song.artist}\nAlbum : ${song.album}`
    );
  };

  // Démarrer, mettre en pause ou reprendre une chanson
  const handlePlaySong = (song) => {
    playOrToggle(song);
  };

  // Afficher les informations d'une playlist
  const handlePlaylistPress = (playlist) => {
    Alert.alert(
      playlist.name,
      `${playlist.description}\n${playlist.songIds.length} chansons`
    );
  };

  // Afficher les informations d'un artiste
  const handleArtistPress = (artist) => {
    Alert.alert(
      'Artiste',
      artist.name
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* En-tête principal */}
        <View style={styles.header}>

          <Text style={styles.logo}>
            MV Beats
          </Text>

          <Pressable
            style={styles.profileButton}
            onPress={() => router.push('/profil')}
            accessibilityRole="button"
            accessibilityLabel="Ouvrir mon profil"
          >

            <Ionicons
              name="person-outline"
              size={22}
              color={colors.primary}
            />

          </Pressable>

        </View>

        {/* Message de bienvenue */}
        <Text style={styles.title}>
          Bonjour, {profile?.name || 'Utilisateur'}
        </Text>

        <Text style={styles.subtitle}>
          Retrouvez votre univers musical.
        </Text>

        {/* Statistiques temporaires */}
        <View style={styles.statsContainer}>

          {stats.map((stat) => (
            <View
              key={stat.id}
              style={styles.statCard}
            >

              <Ionicons
                name={stat.icon}
                size={24}
                color={colors.primary}
              />

              <Text style={styles.statValue}>
                {stat.value}
              </Text>

              <Text style={styles.statLabel}>
                {stat.label}
              </Text>

            </View>
          ))}

        </View>

        {/* Playlists */}
        <SectionHeader title="Mes playlists" />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >

          {playlists.map((playlist) => (
            <PlaylistCard
              key={playlist.id}
              playlist={playlist}
              onPress={handlePlaylistPress}
            />
          ))}

        </ScrollView>

        {/* Sélection musicale */}
        <SectionHeader
          title="Sélection musicale"
          onSeeAll={() => router.push('/explorer')}
        />

        {songs.slice(0, 5).map((song) => (
          <SongCard
            key={song.id}
            song={song}
            onPress={handleSongPress}
            onPlay={handlePlaySong}
          />
        ))}

        {/* Artistes populaires */}
        <SectionHeader title="Artistes populaires" />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >

          {artists.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              onPress={handleArtistPress}
            />
          ))}

        </ScrollView>

      </ScrollView>

    </SafeAreaView>
  );
}

// Styles dynamiques selon le thème actif
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 20,
      paddingBottom: 30,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 25,
    },

    logo: {
      color: colors.primary,
      fontSize: 28,
      fontWeight: 'bold',
    },

    profileButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },

    title: {
      color: colors.text,
      fontSize: 24,
      fontWeight: 'bold',
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 15,
      marginTop: 8,
    },

    statsContainer: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 25,
    },

    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: 15,
      paddingHorizontal: 5,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },

    statValue: {
      color: colors.text,
      fontSize: 23,
      fontWeight: 'bold',
    },

    statLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: 'center',
    },

  });
