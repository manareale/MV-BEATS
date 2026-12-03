
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// Contexte du thème
import { useTheme } from '../contexts/ThemeContext';

// Contexte du lecteur musical
import { usePlayer } from '../contexts/PlayerContext';

export default function MiniPlayer({ onOpen }) {

  const { colors } = useTheme();

  const {
    currentSong,
    isPlaying,
    progress,
    togglePlay,
    nextSong,
  } = usePlayer();

  const styles = createStyles(colors);

  // Ne rien afficher si aucune chanson
  // n'est sélectionnée
  if (!currentSong) {
    return null;
  }

  return (
    <View style={styles.container}>

      <View style={styles.playerRow}>

        {/* Informations de la chanson */}
        <Pressable
          style={styles.songInfo}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel="Ouvrir le lecteur musical"
          disabled={!onOpen}
        >

          {/* Pochette */}
          {currentSong.image ? (

            <Image
              source={{ uri: currentSong.image }}
              style={styles.cover}
            />

          ) : (

            <View style={styles.coverPlaceholder}>

              <Ionicons
                name="musical-notes"
                size={25}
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
              {currentSong.title}
            </Text>

            <Text
              style={styles.artist}
              numberOfLines={1}
            >
              {currentSong.artist}
            </Text>

          </View>

        </Pressable>

        {/* Bouton lecture / pause */}
        <Pressable
          style={styles.controlButton}
          onPress={togglePlay}
          accessibilityRole="button"
          accessibilityLabel={
            isPlaying ? 'Mettre en pause' : 'Écouter'
          }
        >

          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={27}
            color={colors.text}
          />

        </Pressable>

        {/* Chanson suivante */}
        <Pressable
          style={styles.controlButton}
          onPress={nextSong}
          accessibilityRole="button"
          accessibilityLabel="Chanson suivante"
        >

          <Ionicons
            name="play-skip-forward"
            size={25}
            color={colors.text}
          />

        </Pressable>

      </View>

      {/* Barre de progression */}
      <View style={styles.progressBar}>

        <View
          style={[
            styles.progressFill,
            {
              width: `${progress * 100}%`,
            },
          ]}
        />

      </View>

    </View>
  );
}

// Styles dynamiques selon le thème
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      backgroundColor: colors.card,
      borderRadius: 12,
      marginHorizontal: 8,
      marginBottom: 5,
      overflow: 'hidden',
    },

    playerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 8,
      gap: 5,
    },

    songInfo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    cover: {
      width: 45,
      height: 45,
      borderRadius: 6,
    },

    coverPlaceholder: {
      width: 45,
      height: 45,
      borderRadius: 6,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
    },

    textContainer: {
      flex: 1,
    },

    title: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },

    artist: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 3,
    },

    controlButton: {
      width: 44,
      height: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },

    progressBar: {
      height: 3,
      backgroundColor: colors.border,
    },

    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
    },

  });
