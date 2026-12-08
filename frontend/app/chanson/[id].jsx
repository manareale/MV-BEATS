import { useEffect, useState } from 'react';

import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
    useRouter,
    useLocalSearchParams,
} from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants
import FavoriteButton from '../../components/FavoriteButton';
import SelectPlaylistModal from '../../components/SelectPlaylistModal';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// Service API
import { fetchSongById } from '../../services/songs.api';

// Catégories temporaires
import { categories } from '../../data/mockData';

export default function SongDetailScreen() {

    const router = useRouter();

    const { id } = useLocalSearchParams();

    const songId = Array.isArray(id) ? id[0] : id;

    const { colors } = useTheme();

    const {
        currentSong,
        isPlaying,
        isLoading: isAudioLoading,
        error: audioError,
        playOrToggle,
    } = usePlayer();

    const styles = createStyles(colors);

    // ==========================================
    // ÉTATS
    // ==========================================

    const [song, setSong] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const [imageError, setImageError] = useState(false);

    const [
        selectPlaylistVisible,
        setSelectPlaylistVisible,
    ] = useState(false);

    // ==========================================
    // CHARGEMENT DEPUIS LE BACKEND
    // ==========================================

    useEffect(() => {

        let isMounted = true;

        async function loadSong() {

            setLoading(true);
            setError(null);
            setSong(null);
            setImageError(false);
            setSelectPlaylistVisible(false);

            if (!songId) {

                setError('Identifiant de chanson invalide.');
                setLoading(false);

                return;
            }

            try {

                const data = await fetchSongById(songId);

                if (!isMounted) {
                    return;
                }

                if (!data || data.id == null) {

                    throw new Error(
                        'Cette chanson est introuvable.'
                    );
                }

                // Normalisation des données du backend
                const normalizedSong = {

                    ...data,

                    title:
                        data.title ||
                        'Titre inconnu',

                    artist:
                        data.artist?.name ||
                        data.artist_name ||
                        (
                            typeof data.artist === 'string'
                                ? data.artist
                                : 'Artiste inconnu'
                        ),

                    album:
                        data.album?.name ||
                        data.album_name ||
                        (
                            typeof data.album === 'string'
                                ? data.album
                                : 'Album inconnu'
                        ),

                    image:
                        data.coverUri ||
                        data.image ||
                        data.cover_uri ||
                        data.cover_url ||
                        data.image_url ||
                        null,

                    audioUrl:
                        data.audioUrl ||
                        data.audio_url ||
                        null,

                    duration:
                        Number(data.duration) || 0,

                    categoryId:
                        data.categoryId ??
                        data.category_id ??
                        null,
                };

                setSong(normalizedSong);

            } catch (err) {

                if (!isMounted) {
                    return;
                }

                console.warn(
                    'Erreur chargement chanson :',
                    err
                );

                setError(
                    err.message ||
                    'Impossible de charger cette chanson.'
                );

                setSong(null);

            } finally {

                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadSong();

        return () => {
            isMounted = false;
        };

    }, [songId, reloadKey]);

    // Réessayer le chargement
    const retryLoadSong = () => {

        setLoading(true);
        setError(null);

        setReloadKey((previous) => previous + 1);
    };

    // ==========================================
    // INFORMATIONS DE LECTURE
    // ==========================================

    const category = categories.find(
        (item) =>
            song?.categoryId != null &&
            String(item.id) === String(song.categoryId)
    );

    const isCurrentSong =
        song != null &&
        currentSong != null &&
        String(currentSong.id) === String(song.id);

    const isSongPlaying =
        isCurrentSong && isPlaying;

    const isSongLoading =
        isCurrentSong && isAudioLoading;

    const hasAudio = Boolean(song?.audioUrl);

    const coverUri =
        song?.coverUri ||
        song?.image ||
        null;

    // ==========================================
    // NAVIGATION
    // ==========================================

    const handleBack = () => {

        if (router.canGoBack()) {

            router.back();

        } else {

            router.replace('/explorer');
        }
    };

    // Lecture ou pause
    const handlePlay = () => {

        if (!song || !hasAudio) {
            return;
        }

        // Conserve la file préparée dans Explorer
        playOrToggle(song);
    };

    // Ouvrir le lecteur complet
    const handleOpenPlayer = () => {

        router.push('/lecteur');
    };

    // Ouvrir la sélection des playlists
    const handleAddToPlaylist = () => {

        if (song) {
            setSelectPlaylistVisible(true);
        }
    };

    // Créer une nouvelle playlist
    const handleCreatePlaylist = () => {

        setSelectPlaylistVisible(false);

        router.push('/creer-playlist');
    };

    // ==========================================
    // FORMATAGE DE LA DURÉE
    // ==========================================

    const formatDuration = (seconds) => {

        const safeSeconds =
            Number.isFinite(Number(seconds)) &&
            Number(seconds) > 0
                ? Math.floor(Number(seconds))
                : 0;

        const minutes =
            Math.floor(safeSeconds / 60);

        const remainingSeconds = String(
            safeSeconds % 60
        ).padStart(2, '0');

        return `${minutes}:${remainingSeconds}`;
    };

    // ==========================================
    // EN-TÊTE RÉUTILISABLE
    // ==========================================

    const renderHeader = (showAddButton = false) => (

        <View style={styles.header}>

            <Pressable
                style={styles.headerButton}
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Retour"
            >

                <Ionicons
                    name="arrow-back"
                    size={26}
                    color={colors.text}
                />

            </Pressable>

            <Text style={styles.headerTitle}>
                Détail chanson
            </Text>

            {showAddButton ? (

                <Pressable
                    style={styles.headerButton}
                    onPress={handleAddToPlaylist}
                    accessibilityRole="button"
                    accessibilityLabel="Ajouter à une playlist"
                >

                    <Ionicons
                        name="add-circle-outline"
                        size={27}
                        color={colors.primary}
                    />

                </Pressable>

            ) : (

                <View style={styles.headerButton} />

            )}

        </View>

    );

    // ==========================================
    // CHARGEMENT
    // ==========================================

    if (loading) {

        return (

            <SafeAreaView style={styles.container}>

                {renderHeader()}

                <View style={styles.stateContainer}>

                    <LoadingState
                        count={3}
                        message="Chargement de la chanson..."
                        fullScreen={true}
                    />

                </View>

            </SafeAreaView>

        );
    }

    // ==========================================
    // ERREUR OU CHANSON INTROUVABLE
    // ==========================================

    if (error || !song) {

        return (

            <SafeAreaView style={styles.container}>

                {renderHeader()}

                <ErrorState
                    icon="alert-circle-outline"
                    title="Chanson indisponible"
                    message={
                        error ||
                        "Cette chanson n'existe pas ou n'est plus disponible."
                    }
                    buttonText="Réessayer"
                    onRetry={retryLoadSong}
                    fullScreen={true}
                />

            </SafeAreaView>

        );
    }

    // ==========================================
    // INFORMATIONS DÉTAILLÉES
    // ==========================================

    const informations = [
        {
            id: 'artist',
            label: 'Artiste',
            value: song.artist,
            icon: 'person-outline',
        },
        {
            id: 'album',
            label: 'Album',
            value: song.album,
            icon: 'disc-outline',
        },
        {
            id: 'category',
            label: 'Catégorie',
            value: category?.name || 'Non classée',
            icon: 'musical-notes-outline',
        },
        {
            id: 'duration',
            label: 'Durée',
            value: formatDuration(song.duration),
            icon: 'time-outline',
        },
    ];

    // ==========================================
    // AFFICHAGE PRINCIPAL
    // ==========================================

    return (

        <SafeAreaView style={styles.container}>

            {renderHeader(true)}

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* ============================= */}
                {/* POCHETTE */}
                {/* ============================= */}

                {coverUri && !imageError ? (

                    <Image
                        source={{ uri: coverUri }}
                        style={styles.cover}
                        onError={() => setImageError(true)}
                        accessibilityLabel={
                            `Pochette de ${song.title}`
                        }
                    />

                ) : (

                    <View style={styles.coverPlaceholder}>

                        <Ionicons
                            name="musical-notes"
                            size={95}
                            color={colors.primary}
                        />

                    </View>

                )}

                {/* ============================= */}
                {/* TITRE, ARTISTE ET FAVORIS */}
                {/* ============================= */}

                <View style={styles.songHeader}>

                    <View style={styles.songTextContainer}>

                        <Text style={styles.songTitle}>
                            {song.title}
                        </Text>

                        <Text style={styles.artistName}>
                            {song.artist}
                        </Text>

                    </View>

                    <FavoriteButton
                        songId={song.id}
                        size={32}
                    />

                </View>

                {/* ============================= */}
                {/* INDICATEUR DE LECTURE */}
                {/* ============================= */}

                {isCurrentSong && !audioError && (

                    <View style={styles.playingIndicator}>

                        {isSongLoading ? (

                            <ActivityIndicator
                                size="small"
                                color={colors.primary}
                            />

                        ) : (

                            <Ionicons
                                name={
                                    isSongPlaying
                                        ? 'volume-high-outline'
                                        : 'pause-circle-outline'
                                }
                                size={20}
                                color={colors.primary}
                            />

                        )}

                        <Text style={styles.playingText}>

                            {isSongLoading
                                ? 'Chargement audio...'
                                : isSongPlaying
                                    ? 'Lecture en cours'
                                    : 'Lecture arrêtée'}

                        </Text>

                    </View>

                )}

                {/* ============================= */}
                {/* ERREUR AUDIO */}
                {/* ============================= */}

                {isCurrentSong && audioError && (

                    <View style={styles.audioErrorContainer}>

                        <Ionicons
                            name="alert-circle-outline"
                            size={23}
                            color={colors.error}
                        />

                        <Text style={styles.audioErrorText}>
                            {audioError}
                        </Text>

                    </View>

                )}

                {/* Source audio indisponible */}
                {!hasAudio && (

                    <View style={styles.audioErrorContainer}>

                        <Ionicons
                            name="alert-circle-outline"
                            size={23}
                            color={colors.error}
                        />

                        <Text style={styles.audioErrorText}>
                            Cette chanson ne possède pas
                            de source audio disponible.
                        </Text>

                    </View>

                )}

                {/* ============================= */}
                {/* BOUTON LECTURE / PAUSE */}
                {/* ============================= */}

                <Pressable
                    style={({ pressed }) => [
                        styles.primaryButton,
                        {
                            opacity: !hasAudio
                                ? 0.5
                                : pressed
                                    ? 0.7
                                    : 1,
                        },
                    ]}
                    onPress={handlePlay}
                    disabled={!hasAudio}
                    accessibilityRole="button"
                    accessibilityState={{
                        disabled: !hasAudio,
                        busy: isSongLoading,
                    }}
                    accessibilityLabel={
                        isSongLoading
                            ? 'Annuler le chargement'
                            : isSongPlaying
                                ? 'Mettre en pause'
                                : 'Écouter la chanson'
                    }
                >

                    {isSongLoading ? (

                        <ActivityIndicator
                            size="small"
                            color={colors.background}
                        />

                    ) : (

                        <Ionicons
                            name={
                                isSongPlaying
                                    ? 'pause'
                                    : 'play'
                            }
                            size={25}
                            color={colors.background}
                        />

                    )}

                    <Text style={styles.primaryButtonText}>

                        {isSongLoading
                            ? 'Annuler le chargement'
                            : isSongPlaying
                                ? 'Mettre en pause'
                                : 'Écouter'}

                    </Text>

                </Pressable>

                {/* ============================= */}
                {/* OUVRIR LE LECTEUR */}
                {/* ============================= */}

                {isCurrentSong && (

                    <Pressable
                        style={styles.secondaryButton}
                        onPress={handleOpenPlayer}
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="expand-outline"
                            size={21}
                            color={colors.primary}
                        />

                        <Text style={styles.secondaryButtonText}>
                            Ouvrir le lecteur
                        </Text>

                    </Pressable>

                )}

                {/* ============================= */}
                {/* AJOUTER À UNE PLAYLIST */}
                {/* ============================= */}

                <Pressable
                    style={styles.secondaryButton}
                    onPress={handleAddToPlaylist}
                    accessibilityRole="button"
                >

                    <Ionicons
                        name="add-circle-outline"
                        size={24}
                        color={colors.primary}
                    />

                    <Text style={styles.secondaryButtonText}>
                        Ajouter à une playlist
                    </Text>

                </Pressable>

                {/* ============================= */}
                {/* INFORMATIONS DÉTAILLÉES */}
                {/* ============================= */}

                <Text style={styles.sectionTitle}>
                    Informations
                </Text>

                <View style={styles.informationContainer}>

                    {informations.map((information, index) => (

                        <View
                            key={information.id}
                            style={[
                                styles.informationRow,
                                index < informations.length - 1 &&
                                    styles.informationBorder,
                            ]}
                        >

                            <Ionicons
                                name={information.icon}
                                size={23}
                                color={colors.primary}
                            />

                            <Text style={styles.informationLabel}>
                                {information.label}
                            </Text>

                            <Text style={styles.informationValue}>
                                {information.value}
                            </Text>

                        </View>

                    ))}

                </View>

            </ScrollView>

            {/* ============================= */}
            {/* MODAL DE SÉLECTION PLAYLIST */}
            {/* ============================= */}

            <SelectPlaylistModal
                visible={selectPlaylistVisible}
                song={song}
                onClose={() =>
                    setSelectPlaylistVisible(false)
                }
                onCreatePlaylist={handleCreatePlaylist}
            />

        </SafeAreaView>

    );
}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>
    StyleSheet.create({

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        stateContainer: {
            flex: 1,
            padding: 20,
        },

        // En-tête
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 15,
            paddingVertical: 10,
        },

        headerButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        headerTitle: {
            flex: 1,
            color: colors.text,
            fontSize: 19,
            fontWeight: '600',
            textAlign: 'center',
        },

        content: {
            padding: 20,
            paddingBottom: 35,
        },

        // Pochette
        cover: {
            width: '85%',
            maxWidth: 320,
            aspectRatio: 1,
            borderRadius: 18,
            alignSelf: 'center',
            marginTop: 10,
            marginBottom: 30,
        },

        coverPlaceholder: {
            width: '85%',
            maxWidth: 320,
            aspectRatio: 1,
            borderRadius: 18,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginTop: 10,
            marginBottom: 30,
        },

        // Informations principales
        songHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 20,
        },

        songTextContainer: {
            flex: 1,
        },

        songTitle: {
            color: colors.text,
            fontSize: 30,
            fontWeight: 'bold',
        },

        artistName: {
            color: colors.textSecondary,
            fontSize: 17,
            marginTop: 6,
        },

        // Indicateur de lecture
        playingIndicator: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 15,
        },

        playingText: {
            color: colors.primary,
            fontSize: 14,
            fontWeight: '500',
        },

        // Erreur audio
        audioErrorContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.error,
            padding: 14,
            gap: 10,
            marginBottom: 15,
        },

        audioErrorText: {
            flex: 1,
            color: colors.error,
            fontSize: 14,
            lineHeight: 20,
        },

        // Bouton principal
        primaryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 30,
            paddingVertical: 16,
            paddingHorizontal: 25,
            minHeight: 55,
            gap: 10,
        },

        primaryButtonText: {
            color: colors.background,
            fontSize: 17,
            fontWeight: 'bold',
        },

        // Boutons secondaires
        secondaryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 30,
            paddingVertical: 14,
            paddingHorizontal: 20,
            marginTop: 12,
            gap: 10,
        },

        secondaryButtonText: {
            color: colors.primary,
            fontSize: 15,
            fontWeight: '600',
        },

        // Informations détaillées
        sectionTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            marginTop: 30,
            marginBottom: 15,
        },

        informationContainer: {
            backgroundColor: colors.surface,
            borderRadius: 15,
            paddingHorizontal: 15,
        },

        informationRow: {
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 60,
            paddingVertical: 14,
            gap: 12,
        },

        informationBorder: {
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },

        informationLabel: {
            color: colors.textSecondary,
            fontSize: 15,
            flex: 1,
        },

        informationValue: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
            maxWidth: '50%',
            textAlign: 'right',
        },

    });