
import {
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

export default function CategoryChip({
  category,
  onPress,
}) {

  return (
    <Pressable
      style={[
        styles.container,
        {
          backgroundColor: category.color,
        },
      ]}
      onPress={() => onPress?.(category)}
      accessibilityRole="button"
      accessibilityLabel={`Explorer ${category.name}`}
    >

      {/* Nom de la catégorie */}
      <Text
        style={styles.title}
        numberOfLines={2}
      >
        {category.name}
      </Text>

      {/* Icône décorative */}
      <Ionicons
        name="musical-notes"
        size={45}
        color="rgba(255, 255, 255, 0.5)"
        style={styles.icon}
      />

    </Pressable>
  );
}

const styles = StyleSheet.create({

  container: {
    width: '48%',
    height: 100,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    overflow: 'hidden',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    zIndex: 1,
  },

  icon: {
    position: 'absolute',
    bottom: 5,
    right: 8,
    transform: [
      { rotate: '-15deg' },
    ],
  },

});
