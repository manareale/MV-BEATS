
import {
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// Contexte du thème
import { useTheme } from '../contexts/ThemeContext';

// Contexte de la bibliothèque
import { useLibrary } from '../contexts/LibraryContext';

// Composant réutilisable des favoris
export default function FavoriteButton({
  songId,
  size = 24,
}) {

  // Récupérer les couleurs du thème actif
  const { colors } = useTheme();

  // Récupérer les fonctions des favoris
  const {
    isFavorite,
    toggleFavorite,
  } = useLibrary();

  // Vérifier si la chanson est favorite
  const favorite = isFavorite(songId);

  // Ajouter ou retirer la chanson des favoris
  const handlePress = () => {
    toggleFavorite(songId);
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

// Styles du composant
const styles = StyleSheet.create({

  button: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

});
