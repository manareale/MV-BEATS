
import { useEffect } from 'react';

import {
    View,
    Text,
    StyleSheet,
} from 'react-native';

import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withRepeat,
    cancelAnimation,
    Easing,
} from 'react-native-reanimated';

import { useTheme } from '../contexts/ThemeContext';

export default function LoadingState({
    count = 5,
    message = 'Chargement des chansons...',
}) {

    // Récupérer le thème actif
    const { colors } = useTheme();

    const styles = createStyles(colors);

    // Valeur initiale de l'opacité
    const opacity = useSharedValue(0.4);

    // Démarrer l'animation au montage
    useEffect(() => {

        opacity.value = withRepeat(

            withTiming(1, {
                duration: 1000,
                easing: Easing.inOut(Easing.ease),
            }),

            -1,

            true

        );

        // Arrêter l'animation au démontage
        return () => {
            cancelAnimation(opacity);
        };

    }, [opacity]);

    // Style animé partagé
    const animatedStyle = useAnimatedStyle(() => {

        return {
            opacity: opacity.value,
        };

    });

    return (

        <View
            style={styles.container}
            accessibilityLabel={message}
            accessibilityRole="progressbar"
            accessibilityState={{ busy: true }}
        >

            {/* Générer les lignes de chargement */}
            {Array.from({ length: count }).map((_, index) => (

                <View
                    key={index}
                    style={styles.songContainer}
                >

                    {/* Pochette temporaire */}
                    <Animated.View
                        style={[
                            styles.image,
                            animatedStyle,
                        ]}
                    />

                    {/* Informations temporaires */}
                    <View style={styles.textContainer}>

                        {/* Titre */}
                        <Animated.View
                            style={[
                                styles.title,
                                animatedStyle,
                            ]}
                        />

                        {/* Artiste */}
                        <Animated.View
                            style={[
                                styles.artist,
                                animatedStyle,
                            ]}
                        />

                        {/* Durée */}
                        <Animated.View
                            style={[
                                styles.duration,
                                animatedStyle,
                            ]}
                        />

                    </View>

                    {/* Bouton favoris temporaire */}
                    <Animated.View
                        style={[
                            styles.favorite,
                            animatedStyle,
                        ]}
                    />

                    {/* Bouton lecture temporaire */}
                    <Animated.View
                        style={[
                            styles.playButton,
                            animatedStyle,
                        ]}
                    />

                </View>

            ))}

            {/* Message de chargement */}
            <Text style={styles.message}>
                {message}
            </Text>

        </View>

    );

}

const createStyles = (colors) => StyleSheet.create({

    container: {
        width: '100%',
    },

    songContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 10,
        marginBottom: 10,
        gap: 12,
    },

    image: {
        width: 55,
        height: 55,
        borderRadius: 8,
        backgroundColor: colors.border,
    },

    textContainer: {
        flex: 1,
        gap: 7,
    },

    title: {
        width: '80%',
        height: 14,
        borderRadius: 5,
        backgroundColor: colors.border,
    },

    artist: {
        width: '55%',
        height: 11,
        borderRadius: 5,
        backgroundColor: colors.border,
    },

    duration: {
        width: '25%',
        height: 9,
        borderRadius: 5,
        backgroundColor: colors.border,
    },

    favorite: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: colors.border,
    },

    playButton: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.border,
    },

    message: {
        color: colors.textSecondary,
        fontSize: 13,
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 15,
    },

});
