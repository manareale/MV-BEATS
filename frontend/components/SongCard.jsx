import { useState, useEffect } from 'react';

import {
    View,
    Text,
    Image,
    Pressable,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { usePlayer } from '../contexts/PlayerContext';

// Composants
import FavoriteButton from './FavoriteButton';

// Convertir la durée en minutes et secondes
const formatDuration = (duration) => {

    const safeDuration =
        Number.isFinite(Number(duration)) &&
        Number(duration) > 0
            ? Math.floor(Number(duration))
            : 0;

    const minutes = Math.floor(safeDuration / 60);

    const seconds = String(
        safeDuration % 60
    ).padStart(2, '0');

    return `${minutes}:${seconds}`;
};

// Composant réutilisable d'une chanson
export default function SongCard({
    song,
    onPress,
    onPlay,
}) {

    const { colors } = useTheme();

    const {
        currentSong,
        isPlaying,
        isLoading,
    } = usePlayer();

    const styles = createStyles(colors);

    // Gestion des erreurs d'image
    const [imageError, setImageError] = useState(false);

    // Compatibilité avec les données du backend
    const imageUri =
        song?.coverUri ||
        song?.image ||
        song?.cover_uri ||
        song?.cover_url ||
        song?.image_url ||
        null;

    // Réinitialiser l'erreur lorsque l'image change
    useEffect(() => {

        setImageError(false);

    }, [imageUri]);

    if (!song) {
        return null;
    }

    // Comparaison sécurisée des identifiants
    const isCurrentSong =
        currentSong != null &&
        String(currentSong.id) === String(song.id);

    // Vérifier si cette chanson est en lecture
    const isSongPlaying =
        isCurrentSong && isPlaying;

    // Vérifier si cette chanson est en chargement
    const isSongLoading =
        isCurrentSong && isLoading;

    // Vérifier la disponibilité de la source audio
    const hasAudio = Boolean(
        song.audioUrl || song.audio_url
    );

    const artistName =
        song.artist?.name ||
        song.artist_name ||
        (
            typeof song.artist === 'string'
                ? song.artist
                : 'Artiste inconnu'
        );

    return (

        <View style={styles.container}>

            {/* Informations de la chanson */}
            <Pressable
                style={styles.songInfo}
                onPress={() => onPress?.(song)}
                disabled={!onPress}
                accessibilityRole="button"
                accessibilityLabel={
                    `Voir ${song.title || 'la chanson'}`
                }
            >

                {/* Pochette */}
                {imageUri && !imageError ? (

                    <Image
                        source={{ uri: imageUri }}
                        style={styles.image}
                        onError={() => setImageError(true)}
                        accessibilityLabel={
                            `Pochette de ${song.title}`
                        }
                    />

                ) : (

                    <View style={styles.imagePlaceholder}>

                        <Ionicons
                            name="musical-notes"
                            size={25}
                            color={colors.primary}
                        />

                    </View>

                )}

                {/* Titre, artiste et durée */}
                <View style={styles.textContainer}>

                    <Text
                        style={[
                            styles.title,
                            isCurrentSong &&
                                styles.activeTitle,
                        ]}
                        numberOfLines={1}
                    >

                        {song.title || 'Titre inconnu'}

                    </Text>

                    <Text
                        style={styles.artist}
                        numberOfLines={1}
                    >

                        {artistName}

                    </Text>

                    <Text style={styles.duration}>

                        {formatDuration(song.duration)}

                    </Text>

                </View>

            </Pressable>

            {/* Bouton favoris */}
            <FavoriteButton
                songId={song.id}
                size={22}
            />

            {/* Bouton lecture / pause */}
            <Pressable
                style={({ pressed }) => [
                    styles.playButton,
                    {
                        opacity: !hasAudio || !onPlay
                            ? 0.4
                            : pressed
                                ? 0.7
                                : 1,
                    },
                ]}
                onPress={() => onPlay?.(song)}
                disabled={!onPlay || !hasAudio}
                accessibilityRole="button"
                accessibilityState={{
                    disabled: !onPlay || !hasAudio,
                    busy: Boolean(isSongLoading),
                }}
                accessibilityLabel={
                    isSongLoading
                        ? 'Annuler le chargement'
                        : isSongPlaying
                            ? `Mettre en pause ${song.title}`
                            : `Écouter ${song.title}`
                }
            >

                {isSongLoading ? (

                    <ActivityIndicator
                        size="small"
                        color={colors.primary}
                    />

                ) : (

                    <Ionicons
                        name={
                            isSongPlaying
                                ? 'pause-circle'
                                : 'play-circle'
                        }
                        size={34}
                        color={colors.primary}
                    />

                )}

            </Pressable>

        </View>

    );
}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>
    StyleSheet.create({

        container: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 10,
            marginBottom: 10,
            gap: 4,
        },

        songInfo: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
        },

        image: {
            width: 55,
            height: 55,
            borderRadius: 8,
        },

        imagePlaceholder: {
            width: 55,
            height: 55,
            borderRadius: 8,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        textContainer: {
            flex: 1,
        },

        title: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },

        activeTitle: {
            color: colors.primary,
        },

        artist: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 4,
        },

        duration: {
            color: colors.textSecondary,
            fontSize: 12,
            marginTop: 3,
        },

        playButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

    });