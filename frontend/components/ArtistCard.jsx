
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

export default function ArtistCard({
  artist,
  onPress,
}) {

  // Récupération du thème actif
  const { colors } = useTheme();

  const styles = createStyles(colors);

  return (
    <Pressable
      style={styles.container}
      onPress={() => onPress?.(artist)}
      accessibilityRole="button"
      accessibilityLabel={`Voir ${artist.name}`}
    >

      {/* Image de l'artiste */}
      {artist.image ? (
        <Image
          source={{ uri: artist.image }}
          style={styles.image}
        />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons
            name="person"
            size={40}
            color={colors.primary}
          />
        </View>
      )}

      {/* Nom de l'artiste */}
      <Text
        style={styles.name}
        numberOfLines={1}
      >
        {artist.name}
      </Text>

      {/* Type de contenu */}
      <Text style={styles.subtitle}>
        Artiste
      </Text>

    </Pressable>
  );
}

// Styles dynamiques selon le thème actif
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      width: 115,
      marginRight: 15,
      alignItems: 'center',
    },

    image: {
      width: 100,
      height: 100,
      borderRadius: 50,
    },

    placeholder: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    name: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginTop: 10,
      textAlign: 'center',
      width: '100%',
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 4,
    },

  });
