
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

import { useTheme } from '../contexts/ThemeContext';

export default function SectionHeader({
  title,
  onSeeAll,
}) {

  // Récupération du thème actif
  const { colors } = useTheme();

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>

      {/* Titre de la section */}
      <Text style={styles.title}>
        {title}
      </Text>

      {/* Bouton optionnel Voir tout */}
      {onSeeAll && (
        <Pressable
          onPress={onSeeAll}
          accessibilityRole="button"
          accessibilityLabel={`Voir tout : ${title}`}
        >
          <Text style={styles.seeAll}>
            Voir tout
          </Text>
        </Pressable>
      )}

    </View>
  );
}

// Styles dynamiques selon le thème
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      marginTop: 25,
      marginBottom: 15,
    },

    title: {
      flex: 1,
      color: colors.text,
      fontSize: 21,
      fontWeight: 'bold',
    },

    seeAll: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '600',
    },

  });
