
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

export default function SongCard({
  song,
  onPress,
  onPlay,
}) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Convertir les secondes en minutes et secondes
  const formatDuration = (duration) => {
    const minutes = Math.floor(duration / 60);

    const seconds = String(duration % 60)
      .padStart(2, '0');

    return `${minutes}:${seconds}`;
  };

  return (
    <View style={styles.container}>

      {/* Informations de la chanson */}
      <Pressable
        style={styles.songInfo}
        onPress={() => onPress?.(song)}
        accessibilityRole="button"
        accessibilityLabel={`Voir ${song.title}`}
      >

        {/* Image ou icône de remplacement */}
        {song.image ? (
          <Image
            source={{ uri: song.image }}
            style={styles.image}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="musical-notes"
              size={26}
              color={colors.primary}
            />
          </View>
        )}

        {/* Titre et artiste */}
        <View style={styles.textContainer}>
          <Text
            style={styles.title}
            numberOfLines={1}
          >
            {song.title}
          </Text>

          <Text
            style={styles.artist}
            numberOfLines={1}
          >
            {song.artist}
          </Text>
        </View>

      </Pressable>

      {/* Durée */}
      <Text style={styles.duration}>
        {formatDuration(song.duration)}
      </Text>

      {/* Bouton de lecture */}
      <Pressable
        onPress={() => onPlay?.(song)}
        accessibilityRole="button"
        accessibilityLabel={`Lire ${song.title}`}
      >
        <Ionicons
          name="play-circle"
          size={34}
          color={colors.primary}
        />
      </Pressable>

    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 10,
      marginBottom: 10,
      gap: 10,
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

    placeholder: {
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

    artist: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },

    duration: {
      color: colors.textSecondary,
      fontSize: 12,
    },

  });
