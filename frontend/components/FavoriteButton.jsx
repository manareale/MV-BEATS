
import { Pressable, StyleSheet } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSequence,
    withTiming,
    withSpring,
} from 'react-native-reanimated';

import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

export default function FavoriteButton({
    songId,
    size = 24,
}) {

    // Récupérer le thème actif
    const { colors } = useTheme();

    // Récupérer les fonctions des favoris
    const { isFavorite, toggleFavorite } = useLibrary();

    // Vérifier si la chanson est dans les favoris
    const favorite = isFavorite(songId);

    // Valeur animée de la taille du coeur
    const scale = useSharedValue(1);

    // Style animé
    const animatedStyle = useAnimatedStyle(() => {

        return {
            transform: [
                { scale: scale.value },
            ],
        };

    });

    // Gestion du clic sur le coeur
    const handlePress = () => {

        if (!favorite) {

            // Animation lors de l'ajout
            scale.value = withSequence(

                withTiming(1.3, {
                    duration: 120,
                }),

                withSpring(1, {
                    damping: 12,
                    stiffness: 200,
                })

            );

        } else {

            // Animation lors du retrait
            scale.value = withSequence(

                withTiming(0.8, {
                    duration: 100,
                }),

                withTiming(1, {
                    duration: 150,
                })

            );

        }

        // Ajouter ou retirer la chanson
        toggleFavorite(songId);

    };

    return (

        <Pressable
            style={styles.button}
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

            <Animated.View style={animatedStyle}>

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

            </Animated.View>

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
