import { useEffect, useState, useMemo, useRef } from 'react';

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
import { useRouter, useLocalSearchParams } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useLibrary } from '../../contexts/LibraryContext';

// Composants
import FavoriteButton from '../../components/FavoriteButton';
import SelectPlaylistModal from '../../components/SelectPlaylistModal';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// Services API
import { fetchSongById } from '../../services/songs.api';
import { isUnauthorizedError } from '../../services/apiClient';

// ==========================================
// CATÉGORIES MUSICALES
// ==========================================

const CATEGORY_LABELS = {
    hiphop: 'Hip-Hop',
    'hip-hop': 'Hip-Hop',
    pop: 'Pop',
    rock: 'Rock',
    jazz: 'Jazz',
    electronic: 'Électronique',
    ambient: 'Ambient',
    classical: 'Classique',
    reggae: 'Reggae',
};

const formatCategory = (category) => {

    if (
        typeof category !== 'string' ||
        !category.trim()
    ) {
        return 'Non classée';
    }

    const value = category.trim();

    const key = value.toLowerCase();

    return (
        CATEGORY_LABELS[key] ??
        value.charAt(0).toUpperCase() +
            value.slice(1)
    );
};

// ==========================================
// NORMALISATION DES DONNÉES
// ==========================================

const normalizeSong = (data) => {

    if (!data || data.id == null) {
        return null;
    }

    // Récupérer la première pochette valide.
    const coverUri = [
        data.coverUri,
        data.cover_uri,
        data.cover,
        data.coverUrl,
        data.cover_url,
        data.image,
        data.imageUri,
        data.image_uri,
        data.image_url,
        data.artwork,
        data.artworkUrl,
        data.artwork_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;

    // Nom de l'artiste.
    const artist =
        data.artist?.name ||
        data.artistName ||
        data.artist_name ||
        (
            typeof data.artist === 'string'
                ? data.artist
                : 'Artiste inconnu'
        );

    // Nom de l'album.
    const album =
        data.album?.name ||
        data.albumName ||
        data.album_name ||
        (
            typeof data.album === 'string'
                ? data.album
                : 'Album inconnu'
        );

    // Durée de la chanson.
    const duration = Number(data.duration);

    // Source audio.
    const audioUrl = [
        data.audioUrl,
        data.audio_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;

    return {
        ...data,

        id: data.id,

        title:
            data.title ||
            'Titre inconnu',

        artist,

        artistName: artist,

        artistId:
            data.artistId ??
            data.artist_id ??
            null,

        album,

        coverUri,

        // Compatibilité avec les composants existants.
        cover: coverUri,
        image: coverUri,

        audioUrl,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        category:
            typeof data.category === 'string'
                ? data.category.trim().toLowerCase()
                : null,

        categoryId:
            data.categoryId ??
            data.category_id ??
            null,

        externalId:
            data.externalId ??
            data.external_id ??
            null,

        releaseDate:
            data.releaseDate ??
            data.release_date ??
            null,

        source:
            data.source ||
            'Source inconnue',
    };
};

// ==========================================
// FORMATAGE DE LA DURÉE
// ==========================================

const formatDuration = (seconds) => {

    const value = Number(seconds);

    const safeSeconds =
        Number.isFinite(value) && value > 0
            ? Math.floor(value)
            : 0;

    const minutes =
        Math.floor(safeSeconds / 60);

    const remainingSeconds = String(
        safeSeconds % 60
    ).padStart(2, '0');

    return `${minutes}:${remainingSeconds}`;
};

// ==========================================
// FORMATAGE DE LA DATE DE SORTIE
// ==========================================

const formatReleaseDate = (value) => {

    if (!value) {
        return 'Non disponible';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Non disponible';
    }

    return date.toLocaleDateString(
        'fr-CA',
        {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }
    );
};

// ==========================================
// ÉCRAN DE DÉTAIL D'UNE CHANSON
// ==========================================

export default function SongDetailScreen() {

    const router = useRouter();

    const { id } = useLocalSearchParams();

    // Expo Router peut retourner un tableau.
    const songId =
        Array.isArray(id)
            ? id[0]
            : id;

    // ======================================
    // CONTEXTES
    // ======================================

    const { colors } = useTheme();

    // Session authentifiée.
    const {
        token,
        handleSessionExpired,
    } = useAuth();

    // Catalogue partagé et données locales.
    const {
        catalogSongs,
        catalogLoading,
        catalogLoaded,
    } = useLibrary();

    // Lecteur musical.
    const {
        currentSong,
        isPlaying,
        isLoading: isAudioLoading,
        error: audioError,
        playOrToggle,
    } = usePlayer();

    const styles = createStyles(colors);

    // Conserver la fonction de gestion de session
    // sans relancer inutilement les requêtes API.
    const sessionExpiredRef = useRef(
        handleSessionExpired
    );

    useEffect(() => {

        sessionExpiredRef.current =
            handleSessionExpired;

    }, [handleSessionExpired]);

    // ======================================
    // ÉTATS
    // ======================================

    const [remoteSong, setRemoteSong] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState(null);

    const [reloadKey, setReloadKey] =
        useState(0);

    const [imageError, setImageError] =
        useState(false);

    const [
        selectPlaylistVisible,
        setSelectPlaylistVisible,
    ] = useState(false);

    // ======================================
    // RECHERCHE DANS LE CATALOGUE LOCAL
    // ======================================

    const cachedSong = useMemo(() => {

        if (
            songId == null ||
            !Array.isArray(catalogSongs)
        ) {
            return null;
        }

        return catalogSongs.find(
            (item) =>
                item?.id != null &&
                String(item.id) === String(songId)
        ) ?? null;

    }, [
        catalogSongs,
        songId,
    ]);

    // Priorité aux données locales.
    // Sinon, utiliser la réponse individuelle de l'API.
    const song = useMemo(() => {

        if (cachedSong) {
            return normalizeSong(cachedSong);
        }

        if (
            remoteSong?.token === token &&
            remoteSong?.data &&
            String(remoteSong.data.id) === String(songId)
        ) {
            return remoteSong.data;
        }

        return null;

    }, [
        cachedSong,
        remoteSong,
        songId,
        token,
    ]);

    // ======================================
    // RÉINITIALISATION
    // ======================================

    useEffect(() => {

        setRemoteSong(null);

        setLoading(true);

        setError(null);

        setImageError(false);

        setSelectPlaylistVisible(false);

    }, [
        songId,
        token,
    ]);

    // Réinitialiser l'erreur lorsque la pochette change.
    useEffect(() => {

        setImageError(false);

    }, [song?.coverUri]);

    // ======================================
    // CHARGEMENT DEPUIS LE BACKEND
    // ======================================

    useEffect(() => {

        let active = true;

        const loadSong = async () => {

            // ==================================
            // PRIORITÉ 1 : CATALOGUE LOCAL
            // ==================================

            if (cachedSong) {

                setError(null);

                setLoading(false);

                return;
            }

            // ==================================
            // VALIDATION DE L'IDENTIFIANT
            // ==================================

            if (
                !songId ||
                !Number.isSafeInteger(Number(songId)) ||
                Number(songId) <= 0
            ) {

                setError(
                    'Identifiant de chanson invalide.'
                );

                setLoading(false);

                return;
            }

            // ==================================
            // PRIORITÉ 2 : ATTENDRE LE CATALOGUE
            // ==================================

            if (
                catalogLoading &&
                !catalogLoaded
            ) {

                setLoading(true);

                setError(null);

                return;
            }

            // ==================================
            // VALIDATION DU TOKEN JWT
            // ==================================

            if (
                typeof token !== 'string' ||
                !token.trim()
            ) {

                setError(
                    'Vous devez être connecté pour récupérer cette chanson.'
                );

                setLoading(false);

                return;
            }

            // ==================================
            // PRIORITÉ 3 : API REST AUTHENTIFIÉE
            // ==================================

            try {

                setLoading(true);

                setError(null);

                // apiClient ajoute automatiquement :
                // Authorization: Bearer <token>

                const data = await fetchSongById(
                    songId,
                    {
                        token,
                    }
                );

                // Ignorer les réponses obsolètes.
                if (!active) {
                    return;
                }

                if (!data || data.id == null) {

                    throw new Error(
                        'Cette chanson est introuvable.'
                    );
                }

                const normalized =
                    normalizeSong(data);

                if (!normalized) {

                    throw new Error(
                        'Les informations de la chanson sont invalides.'
                    );
                }

                // Vérifier que la chanson reçue
                // correspond à la chanson demandée.
                if (
                    Number(normalized.id) !==
                    Number(songId)
                ) {

                    throw new Error(
                        'La chanson reçue ne correspond pas à la chanson demandée.'
                    );
                }

                // Associer la réponse à la session actuelle.
                setRemoteSong({
                    token,
                    data: normalized,
                });

            } catch (err) {

                if (!active) {
                    return;
                }

                // ==================================
                // SESSION EXPIRÉE
                // ==================================

                if (isUnauthorizedError(err)) {

                    setRemoteSong(null);

                    setError(
                        'Votre session a expiré. Veuillez vous reconnecter.'
                    );

                    sessionExpiredRef.current?.(
                        token
                    );

                    return;
                }

                // ==================================
                // AUTRES ERREURS
                // ==================================

                console.warn(
                    '[SongDetail] Chargement :',
                    err?.message
                );

                setError(
                    err?.message ||
                    'Impossible de charger cette chanson.'
                );

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        loadSong();

        // Ignorer les anciennes requêtes après
        // un changement de chanson ou de session.
        return () => {

            active = false;
        };

    }, [
        songId,
        token,
        reloadKey,
        cachedSong,
        catalogLoading,
        catalogLoaded,
    ]);

    // ======================================
    // RÉESSAYER APRÈS UNE ERREUR
    // ======================================

    const retryLoadSong = () => {

        setLoading(true);

        setError(null);

        setImageError(false);

        setReloadKey(
            (previous) => previous + 1
        );
    };

    // ======================================
    // INFORMATIONS DE LECTURE
    // ======================================

    const isCurrentSong =
        song?.id != null &&
        currentSong?.id != null &&
        String(currentSong.id) === String(song.id);

    const isSongPlaying =
        isCurrentSong && isPlaying;

    const isSongLoading =
        isCurrentSong && isAudioLoading;

    const hasAudio =
        Boolean(song?.audioUrl);

    const canPlay =
        hasAudio ||
        isSongPlaying ||
        isSongLoading;

    const coverUri =
        song?.coverUri || null;

    // ======================================
    // NAVIGATION ET ACTIONS
    // ======================================

    const handleBack = () => {

        if (router.canGoBack()) {

            router.back();

        } else {

            router.replace('/explorer');
        }
    };

    // Lecture, pause ou annulation du chargement.
    const handlePlay = async () => {

        if (!song || !canPlay) {
            return;
        }

        try {

            // Conserver la file de lecture existante.
            await playOrToggle(song);

        } catch (err) {

            console.warn(
                '[SongDetail] Lecture :',
                err?.message
            );
        }
    };

    // Ouvrir le lecteur complet.
    const handleOpenPlayer = () => {

        router.push('/lecteur');
    };

    // Ouvrir le modal des playlists.
    const handleAddToPlaylist = () => {

        if (song) {

            setSelectPlaylistVisible(true);
        }
    };

    // Créer une nouvelle playlist.
    const handleCreatePlaylist = () => {

        setSelectPlaylistVisible(false);

        router.push('/creer-playlist');
    };

    // ======================================
    // EN-TÊTE RÉUTILISABLE
    // ======================================

    const renderHeader = (
        showAddButton = false
    ) => (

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

    // ======================================
    // ÉTAT DE CHARGEMENT
    // ======================================

    // Ne pas masquer une chanson disponible
    // pendant l'actualisation du catalogue.
    if (loading && !song) {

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

    // ======================================
    // ERREUR OU CHANSON INTROUVABLE
    // ======================================

    if (!song) {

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

    // ======================================
    // INFORMATIONS DÉTAILLÉES
    // ======================================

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
            value: formatCategory(song.category),
            icon: 'musical-notes-outline',
        },

        {
            id: 'duration',
            label: 'Durée',
            value: formatDuration(song.duration),
            icon: 'time-outline',
        },

        {
            id: 'releaseDate',
            label: 'Date de sortie',
            value: formatReleaseDate(
                song.releaseDate
            ),
            icon: 'calendar-outline',
        },

        {
            id: 'source',
            label: 'Source',
            value:
                String(song.source).toUpperCase() ===
                    'JAMENDO'
                    ? 'Jamendo'
                    : String(song.source),
            icon: 'globe-outline',
        },
    ];

    // Texte dynamique du bouton de lecture.
    const playButtonLabel =
        isSongLoading
            ? 'Annuler le chargement'
            : isSongPlaying
                ? 'Mettre en pause'
                : 'Écouter';

    // ======================================
    // AFFICHAGE PRINCIPAL
    // ======================================

    return (

        <SafeAreaView style={styles.container}>

            {renderHeader(true)}

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* POCHETTE DE LA CHANSON */}

                {coverUri && !imageError ? (

                    <Image
                        key={`${song.id}-${coverUri}`}
                        source={{ uri: coverUri }}
                        style={styles.cover}
                        resizeMode="cover"
                        onError={() =>
                            setImageError(true)
                        }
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

                {/* TITRE, ARTISTE ET FAVORI */}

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
                        song={song}
                        size={32}
                    />

                </View>

                {/* INDICATEUR DE LECTURE */}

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

                            {
                                isSongLoading
                                    ? 'Chargement audio...'
                                    : isSongPlaying
                                        ? 'Lecture en cours'
                                        : 'Lecture arrêtée'
                            }

                        </Text>

                    </View>
                )}

                {/* ERREUR AUDIO */}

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

                {/* SOURCE AUDIO INDISPONIBLE */}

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

                {/* BOUTON LECTURE / PAUSE */}

                <Pressable
                    style={({ pressed }) => [
                        styles.primaryButton,
                        {
                            opacity:
                                !canPlay
                                    ? 0.5
                                    : pressed
                                        ? 0.7
                                        : 1,
                        },
                    ]}
                    onPress={handlePlay}
                    disabled={!canPlay}
                    accessibilityRole="button"
                    accessibilityState={{
                        disabled: !canPlay,
                        busy: isSongLoading,
                    }}
                    accessibilityLabel={playButtonLabel}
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

                        {playButtonLabel}

                    </Text>

                </Pressable>

                {/* OUVRIR LE LECTEUR COMPLET */}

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

                {/* AJOUTER À UNE PLAYLIST */}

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

                {/* INFORMATIONS DÉTAILLÉES */}

                <Text style={styles.sectionTitle}>

                    Informations

                </Text>

                <View style={styles.informationContainer}>

                    {informations.map(
                        (information, index) => (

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
                        )
                    )}

                </View>

            </ScrollView>

            {/* MODAL DE SÉLECTION DES PLAYLISTS */}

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

        // CONTENEUR PRINCIPAL

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        stateContainer: {
            flex: 1,
            padding: 20,
        },

        // EN-TÊTE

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

        // POCHETTE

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
            backgroundColor:
                colors.card ?? colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginTop: 10,
            marginBottom: 30,
        },

        // INFORMATIONS PRINCIPALES

        songHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 20,
        },

        songTextContainer: {
            flex: 1,
            minWidth: 0,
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

        // INDICATEUR DE LECTURE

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

        // ERREUR AUDIO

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

        // BOUTON PRINCIPAL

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

        // BOUTONS SECONDAIRES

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

        // INFORMATIONS DÉTAILLÉES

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