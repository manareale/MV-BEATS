
import {
  View,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// Contexte du thème
import { useTheme } from '../contexts/ThemeContext';

// Contexte du lecteur
import { usePlayer } from '../contexts/PlayerContext';

export default function PlayerControls() {

  const { colors, themeName } = useTheme();

  const {
    currentSong,
    isPlaying,
    togglePlay,
    nextSong,
    previousSong,
  } = usePlayer();

  const styles = createStyles(colors);

  // Désactiver les boutons si aucune chanson
  // n'est sélectionnée
  const disabled = !currentSong;

  return (
    <View style={styles.container}>

      {/* Chanson précédente */}
      <Pressable
        style={[
          styles.controlButton,
          disabled && styles.disabledButton,
        ]}
        onPress={previousSong}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Chanson précédente"
      >

        <Ionicons
          name="play-skip-back"
          size={30}
          color={colors.text}
        />

      </Pressable>

      {/* Lecture et pause */}
      <Pressable
        style={[
          styles.playButton,
          disabled && styles.disabledButton,
        ]}
        onPress={togglePlay}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={
          isPlaying ? 'Mettre en pause' : 'Écouter'
        }
      >

        <Ionicons
          name={isPlaying ? 'pause' : 'play'}
          size={36}
          color={
            themeName === 'light'
              ? '#FFFFFF'
              : '#121212'
          }
        />

      </Pressable>

      {/* Chanson suivante */}
      <Pressable
        style={[
          styles.controlButton,
          disabled && styles.disabledButton,
        ]}
        onPress={nextSong}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Chanson suivante"
      >

        <Ionicons
          name="play-skip-forward"
          size={30}
          color={colors.text}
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
      justifyContent: 'center',
      alignItems: 'center',
      gap: 30,
      marginVertical: 20,
    },

    controlButton: {
      width: 50,
      height: 50,
      justifyContent: 'center',
      alignItems: 'center',
    },

    playButton: {
      width: 75,
      height: 75,
      borderRadius: 37.5,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },

    disabledButton: {
      opacity: 0.4,
    },

  });
