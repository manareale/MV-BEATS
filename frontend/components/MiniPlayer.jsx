
import {
    View,
    Text,
    Image,
    Pressable,
    StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import Animated, {
    SlideInDown,
    SlideOutDown,
} from 'react-native-reanimated';

import { useTheme } from '../contexts/ThemeContext';
import { usePlayer } from '../contexts/PlayerContext';

export default function MiniPlayer({ onOpen }) {

    // Récupérer le thème actif
    const { colors } = useTheme();

    // Récupérer les informations du lecteur
    const {
        currentSong,
        isPlaying,
        progress,
        togglePlay,
        nextSong,
    } = usePlayer();

    const styles = createStyles(colors);

    // Ne rien afficher si aucune chanson
    // n'est sélectionnée
    if (!currentSong) {
        return null;
    }

    return (

        <Animated.View
            entering={SlideInDown.duration(2000)}
            exiting={SlideOutDown.duration(2000)}
            style={styles.container}
        >

            <View style={styles.content}>

                {/* Informations de la chanson */}
                <Pressable
                    style={styles.songInfo}
                    onPress={onOpen}
                    accessibilityRole="button"
                    accessibilityLabel="Ouvrir le lecteur musical"
                >

                    {/* Pochette de la chanson */}
                    {currentSong.image ? (

                        <Image
                            source={{
                                uri: currentSong.image,
                            }}
                            style={styles.image}
                        />

                    ) : (

                        <View style={styles.imagePlaceholder}>

                            <Ionicons
                                name="musical-notes"
                                size={24}
                                color={colors.primary}
                            />

                        </View>

                    )}

                    {/* Titre et artiste */}
                    <View style={styles.textContainer}>

                        <Text
                            style={styles.title}
                            numberOfLines={1}
                        >
                            {currentSong.title}
                        </Text>

                        <Text
                            style={styles.artist}
                            numberOfLines={1}
                        >
                            {currentSong.artist}
                        </Text>

                    </View>

                </Pressable>

                {/* Bouton lecture / pause */}
                <Pressable
                    style={styles.controlButton}
                    onPress={togglePlay}
                    accessibilityRole="button"
                    accessibilityLabel={
                        isPlaying
                            ? 'Mettre en pause'
                            : 'Reprendre la lecture'
                    }
                >

                    <Ionicons
                        name={
                            isPlaying
                                ? 'pause'
                                : 'play'
                        }
                        size={27}
                        color={colors.text}
                    />

                </Pressable>

                {/* Bouton chanson suivante */}
                <Pressable
                    style={styles.controlButton}
                    onPress={nextSong}
                    accessibilityRole="button"
                    accessibilityLabel="Chanson suivante"
                >

                    <Ionicons
                        name="play-skip-forward"
                        size={24}
                        color={colors.text}
                    />

                </Pressable>

            </View>

            {/* Barre de progression */}
            <View style={styles.progressContainer}>

                <View
                    style={[
                        styles.progressBar,
                        {
                            width: `${Math.max(
                                0,
                                Math.min(progress || 0, 1)
                            ) * 100}%`,
                        },
                    ]}
                />

            </View>

        </Animated.View>

    );

}

const createStyles = (colors) => StyleSheet.create({

    container: {
        backgroundColor: colors.surface,
        marginHorizontal: 8,
        marginBottom: 5,
        borderRadius: 10,
        overflow: 'hidden',
    },

    content: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        gap: 4,
    },

    songInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },

    image: {
        width: 45,
        height: 45,
        borderRadius: 6,
    },

    imagePlaceholder: {
        width: 45,
        height: 45,
        borderRadius: 6,
        backgroundColor: colors.card,
        alignItems: 'center',
        justifyContent: 'center',
    },

    textContainer: {
        flex: 1,
    },

    title: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
    },

    artist: {
        color: colors.textSecondary,
        fontSize: 12,
        marginTop: 4,
    },

    controlButton: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },

    progressContainer: {
        height: 3,
        backgroundColor: colors.border,
    },

    progressBar: {
        height: '100%',
        backgroundColor: colors.primary,
    },

});
