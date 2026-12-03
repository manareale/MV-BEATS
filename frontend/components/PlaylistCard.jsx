
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

export default function PlaylistCard({
  playlist,
  onPress,
}) {

  // Récupération du thème actif
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <Pressable
      style={styles.container}
      onPress={() => onPress?.(playlist)}
      accessibilityRole="button"
      accessibilityLabel={`Voir ${playlist.name}`}
    >

      {/* Couverture de la playlist */}
      {playlist.image ? (
        <Image
          source={{ uri: playlist.image }}
          style={styles.image}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              backgroundColor:
                playlist.color || colors.card,
            },
          ]}
        >
          <Ionicons
            name="musical-notes"
            size={48}
            color="#FFFFFF"
          />
        </View>
      )}

      {/* Nom de la playlist */}
      <Text
        style={styles.name}
        numberOfLines={1}
      >
        {playlist.name}
      </Text>

      {/* Nombre de chansons */}
      <Text style={styles.subtitle}>
        {playlist.songIds.length} chansons
      </Text>

    </Pressable>
  );
}

// Styles dynamiques
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      width: 150,
      marginRight: 15,
    },

    image: {
      width: 150,
      height: 150,
      borderRadius: 12,
    },

    placeholder: {
      width: 150,
      height: 150,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },

    name: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginTop: 10,
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },

  });
