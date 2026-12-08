import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { usePlayer } from '../contexts/PlayerContext';

// Composant des favoris
import FavoriteButton from './FavoriteButton';

// Convertir la durée en minutes et secondes de façon sécurisée
const formatDuration = (duration) => {
  const safeDuration = Number.isFinite(Number(duration)) && Number(duration) > 0
    ? Math.floor(Number(duration))
    : 0;

  const minutes = Math.floor(safeDuration / 60);
  const seconds = String(safeDuration % 60).padStart(2, '0');

  return `${minutes}:${seconds}`;
};

// Composant réutilisable d'une chanson
export default function SongCard({
  song,
  onPress,
  onPlay,
}) {

  const { colors } = useTheme();

  const {
    currentSong,
    isPlaying,
  } = usePlayer();

  const styles = createStyles(colors);

  if (!song) {
    return null;
  }

  // Supporte coverUri (backend) et image (mockData)
  const imageUri = song.coverUri || song.image || null;

  // Vérifier si cette chanson est sélectionnée
  const isCurrentSong =
    currentSong?.id === song.id;

  // Vérifier si cette chanson est en lecture
  const isSongPlaying =
    isCurrentSong && isPlaying;

  return (
    <View style={styles.container}>

      {/* Informations de la chanson */}
      <Pressable
        style={styles.songInfo}
        onPress={() => onPress?.(song)}
        disabled={!onPress}
      >

        {/* Image de la chanson */}
        {imageUri ? (

          <Image
            source={{ uri: imageUri }}
            style={styles.image}
          />

        ) : (

          <View style={styles.imagePlaceholder}>

            <Ionicons
              name="musical-notes"
              size={25}
              color={colors.primary}
            />

          </View>

        )}

        {/* Titre, artiste et durée */}
        <View style={styles.textContainer}>

          <Text
            style={[
              styles.title,
              isCurrentSong && styles.activeTitle,
            ]}
            numberOfLines={1}
          >
            {song.title || 'Titre inconnu'}
          </Text>

          <Text
            style={styles.artist}
            numberOfLines={1}
          >
            {song.artist || 'Artiste inconnu'}
          </Text>

          <Text style={styles.duration}>
            {formatDuration(song.duration)}
          </Text>

        </View>

      </Pressable>

      {/* Bouton des favoris */}
      <FavoriteButton
        song={song}
        songId={song.id}
        size={22}
      />

      {/* Bouton Play / Pause */}
      <Pressable
        style={styles.playButton}
        onPress={() => onPlay?.(song)}
        disabled={!onPlay}
        accessibilityRole="button"
        accessibilityLabel={
          isSongPlaying
            ? `Mettre en pause ${song.title}`
            : `Écouter ${song.title}`
        }
      >

        <Ionicons
          name={
            isSongPlaying
              ? 'pause-circle'
              : 'play-circle'
          }
          size={34}
          color={colors.primary}
        />

      </Pressable>

    </View>
  );
}

// Styles dynamiques
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 10,
      marginBottom: 10,
      gap: 4,
    },

    songInfo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    image: {
      width: 55,
      height: 55,
      borderRadius: 8,
    },

    imagePlaceholder: {
      width: 55,
      height: 55,
      borderRadius: 8,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    textContainer: {
      flex: 1,
    },

    title: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
    },

    activeTitle: {
      color: colors.primary,
    },

    artist: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },

    duration: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 3,
    },

    playButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },

  });