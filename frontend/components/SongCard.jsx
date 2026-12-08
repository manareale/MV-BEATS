import {
    useState,
    useEffect,
} from 'react';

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

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Convertir la durée en minutes et secondes
const formatDuration = (duration) => {

    const value = Number(duration);

    const safeDuration =
        Number.isFinite(value) && value > 0
            ? Math.floor(value)
            : 0;

    const minutes = Math.floor(safeDuration / 60);

    const seconds = String(
        safeDuration % 60
    ).padStart(2, '0');

    return `${minutes}:${seconds}`;
};

// Récupérer la pochette de la chanson
const getImageSource = (song) => {

    const candidates = [
        song?.coverUri,
        song?.cover_uri,
        song?.cover,
        song?.coverUrl,
        song?.cover_url,
        song?.image,
        song?.imageUri,
        song?.image_uri,
        song?.image_url,
        song?.artwork,
        song?.artworkUrl,
        song?.artwork_url,
    ];

    for (const candidate of candidates) {

        // Image locale importée avec require()
        if (typeof candidate === 'number') {
            return candidate;
        }

        // Image distante
        if (
            typeof candidate === 'string' &&
            candidate.trim()
        ) {
            return candidate.trim();
        }

        // Objet contenant une URI
        if (
            candidate &&
            typeof candidate.uri === 'string' &&
            candidate.uri.trim()
        ) {
            return candidate.uri.trim();
        }

    }

    return null;
};

// Récupérer le nom de l'artiste
const getArtistName = (song) => {

    const candidates = [
        song?.artist?.name,
        song?.artist,
        song?.artistName,
        song?.artist_name,
    ];

    for (const candidate of candidates) {

        if (
            typeof candidate === 'string' &&
            candidate.trim()
        ) {
            return candidate.trim();
        }

    }

    return 'Artiste inconnu';
};

// ==========================================
// COMPOSANT SONGCARD
// ==========================================

export default function SongCard({
    song,
    onPress,
    onPlay,
}) {

    // ==========================================
    // CONTEXTES
    // ==========================================

    const { colors } = useTheme();

    const {
        currentSong,
        isPlaying,
        isLoading,
    } = usePlayer();

    const styles = createStyles(colors);

    // ==========================================
    // GESTION DE LA POCHETTE
    // ==========================================

    const [imageError, setImageError] =
        useState(false);

    const imageSource = getImageSource(song);

    // Réinitialiser l'erreur si la chanson
    // ou sa pochette change
    useEffect(() => {

        setImageError(false);

    }, [song?.id, imageSource]);

    // Vérifier que la chanson existe
    if (!song) {
        return null;
    }

    // ==========================================
    // INFORMATIONS DE LA CHANSON
    // ==========================================

    const title =
        song.title || 'Titre inconnu';

    const artistName =
        getArtistName(song);

    // Supporter les images locales et distantes
    const resolvedImageSource =
        typeof imageSource === 'number'
            ? imageSource
            : imageSource
                ? { uri: imageSource }
                : null;

    // ==========================================
    // ETAT DU LECTEUR AUDIO
    // ==========================================

    // Comparer les identifiants numériques
    // et textuels
    const isCurrentSong =
        currentSong?.id != null &&
        song.id != null &&
        String(currentSong.id) ===
            String(song.id);

    // Chanson actuellement en lecture
    const isSongPlaying =
        isCurrentSong && isPlaying;

    // Chanson actuellement en chargement
    const isSongLoading =
        isCurrentSong && isLoading;

    // Vérifier la disponibilité de l'audio
    const audioUrl =
        song.audioUrl ||
        song.audio_url ||
        null;

    const hasAudio =
        typeof audioUrl === 'string' &&
        audioUrl.trim().length > 0;

    // Autoriser la pause ou l'annulation
    // d'une chanson déjà active
    const canPlay =
        typeof onPlay === 'function' &&
        (
            hasAudio ||
            isSongPlaying ||
            isSongLoading
        );

    // ==========================================
    // INTERFACE
    // ==========================================

    return (

        <View style={styles.container}>

            {/* Informations de la chanson */}
            <Pressable

                style={styles.songInfo}

                onPress={() => onPress?.(song)}

                disabled={!onPress}

                accessibilityRole="button"

                accessibilityLabel={
                    `Voir ${title}`
                }

                accessibilityState={{
                    disabled: !onPress,
                }}

            >

                {/* Pochette de la chanson */}
                {resolvedImageSource && !imageError ? (

                    <Image

                        key={`${song.id}-${imageSource}`}

                        source={resolvedImageSource}

                        style={styles.image}

                        resizeMode="cover"

                        onError={() => {
                            setImageError(true);
                        }}

                        accessibilityLabel={
                            `Pochette de ${title}`
                        }

                    />

                ) : (

                    // Image de remplacement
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

                        {title}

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

            {/* Bouton des favoris */}
            <FavoriteButton

                song={song}

                size={22}

            />

            {/* Bouton lecture / pause */}
            <Pressable

                style={({ pressed }) => [

                    styles.playButton,

                    {
                        opacity: !canPlay
                            ? 0.4
                            : pressed
                                ? 0.7
                                : 1,
                    },

                ]}

                onPress={() => onPlay?.(song)}

                disabled={!canPlay}

                accessibilityRole="button"

                accessibilityState={{
                    disabled: !canPlay,
                    busy: Boolean(isSongLoading),
                }}

                accessibilityLabel={
                    isSongLoading
                        ? 'Annuler le chargement'
                        : isSongPlaying
                            ? `Mettre en pause ${title}`
                            : `Écouter ${title}`
                }

            >

                {isSongLoading ? (

                    // Chargement de la source audio
                    <ActivityIndicator
                        size="small"
                        color={colors.primary}
                    />

                ) : (

                    // Lecture ou pause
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
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
        },

        image: {
            width: 55,
            height: 55,
            borderRadius: 8,
            backgroundColor: colors.card,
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
            minWidth: 0,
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