import {
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

export default function FavoriteButton({
  song,
  songId,
  size = 24,
}) {
  const { colors } = useTheme();
  const {
    isFavorite,
    toggleFavorite,
  } = useLibrary();

  const resolvedSongId = song?.id ?? songId;
  const favorite = isFavorite(resolvedSongId);

  const handlePress = () => {
    toggleFavorite(song ?? resolvedSongId);
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        {
          opacity: pressed ? 0.6 : 1,
        },
      ]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={
        favorite
          ? 'Retirer des favoris'
          : 'Ajouter aux favoris'
      }
      accessibilityState={{
        selected: favorite,
      }}
    >
      <Ionicons
        name={
          favorite
            ? 'heart'
            : 'heart-outline'
        }
        size={size}
        color={
          favorite
            ? colors.primary
            : colors.textSecondary
        }
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});