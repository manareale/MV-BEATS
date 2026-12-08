import {
    useState,
    useRef,
    useEffect,
} from 'react';

import {
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from 'react-native';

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
    song,
    songId,
    size = 24,
}) {

    // ==========================================
    // CONTEXTES
    // ==========================================

    const { colors } = useTheme();

    const {
        isFavorite,
        toggleFavorite,
        favoritesLoading,
        favoritesError,
    } = useLibrary();

    // Accepter un objet chanson ou un identifiant
    const resolvedSongId = song?.id ?? songId;

    // Vérifier si la chanson est favorite
    const favorite = isFavorite(resolvedSongId);

    // ==========================================
    // ETATS
    // ==========================================

    const [isProcessing, setIsProcessing] =
        useState(false);

    // Empêcher les clics multiples immédiatement
    const processingRef = useRef(false);

    // Vérifier que le composant est encore monté
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // Désactiver le bouton si nécessaire
    const disabled =
        resolvedSongId == null ||
        isProcessing ||
        favoritesLoading ||
        Boolean(favoritesError);

    // ==========================================
    // ANIMATIONS
    // ==========================================

    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [
                { scale: scale.value },
            ],
        };
    });

    // Animation lors de l'ajout aux favoris
    const animateAdd = () => {
        scale.value = withSequence(

            withTiming(1.3, {
                duration: 120,
            }),

            withSpring(1, {
                damping: 12,
                stiffness: 200,
            })

        );
    };

    // Animation lors du retrait des favoris
    const animateRemove = () => {
        scale.value = withSequence(

            withTiming(0.8, {
                duration: 100,
            }),

            withTiming(1, {
                duration: 150,
            })

        );
    };

    // ==========================================
    // GESTION DU CLIC
    // ==========================================

    const handlePress = async () => {

        // Empêcher les opérations simultanées
        if (
            disabled ||
            processingRef.current
        ) {
            return;
        }

        processingRef.current = true;

        setIsProcessing(true);

        try {

            // Transmettre la chanson complète si disponible
            // Sinon transmettre uniquement son identifiant
            const result = await toggleFavorite(
                song?.id != null
                    ? song
                    : resolvedSongId
            );

            // Ne pas modifier un composant démonté
            if (!mountedRef.current) {
                return;
            }

            // Vérifier le résultat de l'API
            if (!result?.success) {

                Alert.alert(
                    'Erreur',
                    result?.message ||
                    'Impossible de modifier les favoris.'
                );

                return;
            }

            // Jouer l'animation uniquement après
            // confirmation de l'opération
            if (result.isFavorite) {

                animateAdd();

            } else {

                animateRemove();

            }

        } catch (error) {

            console.warn(
                'Erreur FavoriteButton :',
                error
            );

            if (mountedRef.current) {

                Alert.alert(
                    'Erreur',
                    'Impossible de modifier les favoris. Vérifiez votre connexion.'
                );

            }

        } finally {

            processingRef.current = false;

            if (mountedRef.current) {

                setIsProcessing(false);

            }

        }

    };

    // ==========================================
    // INTERFACE
    // ==========================================

    return (

        <Pressable

            style={({ pressed }) => [

                styles.button,

                {
                    opacity: pressed
                        ? 0.6
                        : disabled && !isProcessing
                            ? 0.5
                            : 1,
                },

            ]}

            onPress={handlePress}

            disabled={disabled}

            accessibilityRole="button"

            accessibilityLabel={
                isProcessing
                    ? 'Modification des favoris en cours'
                    : favorite
                        ? 'Retirer des favoris'
                        : 'Ajouter aux favoris'
            }

            accessibilityState={{
                selected: favorite,
                disabled: Boolean(disabled),
                busy: Boolean(
                    isProcessing || favoritesLoading
                ),
            }}

        >

            {isProcessing ? (

                // Chargement pendant la requête API
                <ActivityIndicator
                    size="small"
                    color={colors.primary}
                />

            ) : (

                // Coeur animé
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

            )}

        </Pressable>

    );

}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

    button: {
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },

});