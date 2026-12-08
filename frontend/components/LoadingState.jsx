
import { useEffect } from 'react';

import {
    View,
    Text,
    StyleSheet,
} from 'react-native';

import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    cancelAnimation,
    Easing,
} from 'react-native-reanimated';

import { useTheme } from '../contexts/ThemeContext';

export default function LoadingState({

    count = 5,

    message = 'Chargement des chansons...',

    fullScreen = false,

}) {

    // Thème actif
    const { colors } = useTheme();

    const styles = createStyles(colors);

    // Valeur animée de l'opacité
    const opacity = useSharedValue(0.4);

    // Démarrer l'animation
    useEffect(() => {

        opacity.value = withRepeat(

            withTiming(1, {

                duration: 1000,

                easing: Easing.inOut(Easing.ease),

            }),

            -1,

            true

        );

        // Arrêter l'animation lorsque
        // le composant est démonté
        return () => {

            cancelAnimation(opacity);

        };

    }, [opacity]);

    // Style animé
    const animatedStyle = useAnimatedStyle(() => ({

        opacity: opacity.value,

    }));

    // Éviter un nombre de lignes invalide
    const skeletonCount = Number.isFinite(count)
        ? Math.max(0, Math.floor(count))
        : 5;

    return (

        <View
            style={[
                styles.container,

                fullScreen &&
                    styles.fullScreenContainer,
            ]}
            accessible={true}
            accessibilityRole="progressbar"
            accessibilityLabel={
                message || 'Chargement en cours'
            }
            accessibilityState={{
                busy: true,
            }}
        >

            <Animated.View
                style={[
                    styles.skeletonList,
                    animatedStyle,
                ]}
            >

                {Array.from({
                    length: skeletonCount,
                }).map((_, index) => (

                    <View
                        key={`skeleton-${index}`}
                        style={styles.skeletonRow}
                    >

                        {/* Image de la chanson */}
                        <View style={styles.image} />

                        {/* Informations de la chanson */}
                        <View style={styles.textContainer}>

                            {/* Titre */}
                            <View style={styles.titleLine} />

                            {/* Artiste */}
                            <View style={styles.artistLine} />

                            {/* Durée */}
                            <View style={styles.durationLine} />

                        </View>

                        {/* Bouton favori */}
                        <View style={styles.favoriteCircle} />

                        {/* Bouton lecture */}
                        <View style={styles.playCircle} />

                    </View>

                ))}

            </Animated.View>

            {/* Message de chargement */}
            {message ? (

                <Text style={styles.message}>

                    {message}

                </Text>

            ) : null}

        </View>

    );

}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>

    StyleSheet.create({

        container: {
            width: '100%',
            paddingVertical: 10,
        },

        fullScreenContainer: {
            flex: 1,
            backgroundColor: colors.background,
            justifyContent: 'center',
            paddingHorizontal: 20,
        },

        skeletonList: {
            gap: 10,
        },

        skeletonRow: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            gap: 12,
        },

        // Image
        image: {
            width: 55,
            height: 55,
            borderRadius: 8,
            backgroundColor: colors.border,
        },

        // Informations
        textContainer: {
            flex: 1,
            gap: 8,
        },

        titleLine: {
            width: '80%',
            height: 14,
            borderRadius: 5,
            backgroundColor: colors.border,
        },

        artistLine: {
            width: '55%',
            height: 11,
            borderRadius: 5,
            backgroundColor: colors.border,
        },

        durationLine: {
            width: '25%',
            height: 9,
            borderRadius: 5,
            backgroundColor: colors.border,
        },

        // Favoris
        favoriteCircle: {
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: colors.border,
        },

        // Lecture
        playCircle: {
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.border,
        },

        // Message
        message: {
            color: colors.textSecondary,
            fontSize: 13,
            textAlign: 'center',
            marginTop: 20,
        },

    });
