import { useState, useRef, useMemo } from 'react';

import {
    View,
    Text,
    Image,
    TextInput,
    Pressable,
    ScrollView,
    StyleSheet,
    Alert,
    Modal,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
    useRouter,
    useLocalSearchParams,
} from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useLibrary } from '../../contexts/LibraryContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import AddSongsModal from '../../components/AddSongsModal';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

const formatDuration = (seconds) => {
    const duration = Math.max(
        0,
        Math.floor(Number(seconds) || 0)
    );

    const hours = Math.floor(duration / 3600);

    const minutes = Math.floor(
        (duration % 3600) / 60
    );

    const remainingSeconds = duration % 60;

    if (hours > 0) {
        return `${hours} h ${minutes} min ${remainingSeconds} s`;
    }

    return `${minutes} min ${remainingSeconds} s`;
};

const getCoverUri = (playlist) => {
    return [
        playlist?.coverUri,
        playlist?.cover_uri,
        playlist?.image,
        playlist?.imageUri,
        playlist?.cover,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;
};

// ==========================================
// ECRAN DE DETAIL D'UNE PLAYLIST
// ==========================================

export default function PlaylistDetailScreen() {

    const router = useRouter();

    const { id } = useLocalSearchParams();

    // L'identifiant SQLite peut être une chaîne.
    // Il ne faut pas le convertir en nombre.

    const playlistId = Array.isArray(id)
        ? id[0]
        : id;

    const { colors } = useTheme();

    const {
        getPlaylistById,
        getPlaylistSongs,
        updatePlaylist,
        deletePlaylist,
        removeSongFromPlaylist,

        libraryLoading,
        libraryLoaded,
        libraryError,
        refreshLibrary,
    } = useLibrary();

    const {
        playSong,
        playOrToggle,
        setPlaybackQueue,
    } = usePlayer();

    const styles = useMemo(
        () => createStyles(colors),
        [colors]
    );

    // ==========================================
    // DONNEES LOCALES
    // ==========================================

    const playlist =
        playlistId != null
            ? getPlaylistById(playlistId)
            : null;

    const localPlaylistId =
        playlist?.localId ??
        playlist?.id ??
        playlistId;

    const songs =
        playlist
            ? getPlaylistSongs(localPlaylistId)
            : [];

    const playlistSongs =
        Array.isArray(songs)
            ? songs
            : [];

    // ==========================================
    // ETATS
    // ==========================================

    const [editVisible, setEditVisible] =
        useState(false);

    const [name, setName] =
        useState('');

    const [description, setDescription] =
        useState('');

    const [error, setError] =
        useState('');

    const [addSongsVisible, setAddSongsVisible] =
        useState(false);

    const [isSaving, setIsSaving] =
        useState(false);

    const [isDeleting, setIsDeleting] =
        useState(false);

    const [removingSongId, setRemovingSongId] =
        useState(null);

    const [isRefreshing, setIsRefreshing] =
        useState(false);

    const [isStartingPlayback, setIsStartingPlayback] =
        useState(false);

    const [failedCoverUri, setFailedCoverUri] =
        useState(null);

    // Verrou immédiat contre les opérations multiples.

    const mutationRef = useRef(false);

    const playbackRef = useRef(false);

    const isMutating =
        isSaving ||
        isDeleting ||
        removingSongId !== null;

    const coverUri = getCoverUri(playlist);

    const hasCover =
        Boolean(coverUri) &&
        coverUri !== failedCoverUri;

    // ==========================================
    // DUREE TOTALE
    // ==========================================

    const totalDuration = playlistSongs.reduce(
        (total, song) => {
            const duration = Number(song.duration);

            return total + (
                Number.isFinite(duration) &&
                duration >= 0
                    ? duration
                    : 0
            );
        },
        0
    );

    // ==========================================
    // NAVIGATION
    // ==========================================

    const handleBack = () => {

        if (mutationRef.current) {
            return;
        }

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/playlists');
        }
    };

    const handleSongPress = (song) => {

        if (song?.id == null) {
            return;
        }

        setPlaybackQueue?.(playlistSongs);

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });
    };

    // ==========================================
    // ACTUALISATION SQLITE
    // ==========================================

    const handleRefresh = async () => {

        if (
            isRefreshing ||
            mutationRef.current
        ) {
            return;
        }

        setIsRefreshing(true);
        setFailedCoverUri(null);

        try {

            await refreshLibrary();

        } catch (exception) {

            Alert.alert(
                'Erreur',
                exception?.message ||
                "Impossible d'actualiser la bibliothèque."
            );

        } finally {

            setIsRefreshing(false);
        }
    };

    // ==========================================
    // MODIFICATION DE LA PLAYLIST
    // ==========================================

    const handleOpenEdit = () => {

        if (!playlist || mutationRef.current) {
            return;
        }

        setName(String(playlist.name ?? ''));

        setDescription(
            String(playlist.description ?? '')
        );

        setError('');

        setEditVisible(true);
    };

    const handleCloseEdit = () => {

        if (mutationRef.current) {
            return;
        }

        setError('');
        setEditVisible(false);
    };

    const handleSave = async () => {

        if (
            !playlist ||
            mutationRef.current
        ) {
            return;
        }

        setError('');

        const cleanName = name.trim();

        const cleanDescription =
            description.trim();

        // Validation du nom

        if (!cleanName) {

            setError(
                'Le nom de la playlist est obligatoire.'
            );

            return;
        }

        if (cleanName.length > 50) {

            setError(
                'Le nom ne doit pas dépasser 50 caractères.'
            );

            return;
        }

        // Validation de la description

        if (cleanDescription.length > 200) {

            setError(
                'La description ne doit pas dépasser 200 caractères.'
            );

            return;
        }

        mutationRef.current = true;

        setIsSaving(true);

        try {

            // Modification persistante dans SQLite.

            const result = await updatePlaylist(
                localPlaylistId,
                cleanName,
                cleanDescription
            );

            if (!result?.success) {

                setError(
                    result?.message ||
                    'Impossible de modifier la playlist.'
                );

                return;
            }

            // Fermer uniquement après une écriture réussie.

            setEditVisible(false);

            if (result.warning) {

                Alert.alert(
                    'Playlist modifiée',
                    result.warning
                );
            }

        } catch (exception) {

            console.warn(
                '[PlaylistDetail] Modification :',
                exception
            );

            setError(
                exception?.message ||
                'Une erreur est survenue pendant la modification.'
            );

        } finally {

            mutationRef.current = false;

            setIsSaving(false);
        }
    };

    // ==========================================
    // SUPPRESSION DE LA PLAYLIST
    // ==========================================

    const handleDelete = () => {

        if (
            !playlist ||
            mutationRef.current
        ) {
            return;
        }

        Alert.alert(
            'Supprimer la playlist',

            `Voulez-vous vraiment supprimer "${playlist.name}" ?`,

            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },

                {
                    text: 'Supprimer',
                    style: 'destructive',

                    onPress: async () => {

                        if (mutationRef.current) {
                            return;
                        }

                        mutationRef.current = true;

                        setIsDeleting(true);

                        try {

                            const result =
                                await deletePlaylist(
                                    localPlaylistId
                                );

                            if (!result?.success) {

                                Alert.alert(
                                    'Erreur',

                                    result?.message ||
                                    'Impossible de supprimer la playlist.'
                                );

                                return;
                            }

                            // La suppression locale a réussi.
                            // Retourner à la liste des playlists.

                            router.replace('/playlists');

                            if (result.warning) {

                                Alert.alert(
                                    'Playlist supprimée',
                                    result.warning
                                );
                            }

                        } catch (exception) {

                            console.warn(
                                '[PlaylistDetail] Suppression :',
                                exception
                            );

                            Alert.alert(
                                'Erreur',

                                exception?.message ||
                                'Impossible de supprimer la playlist.'
                            );

                        } finally {

                            mutationRef.current = false;

                            setIsDeleting(false);
                        }
                    },
                },
            ],

            { cancelable: true }
        );
    };

    // ==========================================
    // RETIRER UNE CHANSON
    // ==========================================

    const handleRemoveSong = (song) => {

        if (
            !playlist ||
            song?.id == null ||
            mutationRef.current
        ) {
            return;
        }

        Alert.alert(
            'Retirer la chanson',

            `Voulez-vous retirer "${song.title}" de cette playlist ?`,

            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },

                {
                    text: 'Retirer',
                    style: 'destructive',

                    onPress: async () => {

                        if (mutationRef.current) {
                            return;
                        }

                        mutationRef.current = true;

                        setRemovingSongId(
                            String(song.id)
                        );

                        try {

                            const result =
                                await removeSongFromPlaylist(
                                    localPlaylistId,
                                    song.id
                                );

                            if (!result?.success) {

                                Alert.alert(
                                    'Erreur',

                                    result?.message ||
                                    'Impossible de retirer la chanson.'
                                );

                                return;
                            }

                            if (result.warning) {

                                Alert.alert(
                                    'Chanson retirée',
                                    result.warning
                                );
                            }

                        } catch (exception) {

                            console.warn(
                                '[PlaylistDetail] Retrait :',
                                exception
                            );

                            Alert.alert(
                                'Erreur',

                                exception?.message ||
                                'Impossible de retirer la chanson.'
                            );

                        } finally {

                            mutationRef.current = false;

                            setRemovingSongId(null);
                        }
                    },
                },
            ],

            { cancelable: true }
        );
    };

    // ==========================================
    // LECTEUR MUSICAL
    // ==========================================

    const handlePlaySong = async (song) => {

        if (
            !song ||
            playbackRef.current
        ) {
            return;
        }

        playbackRef.current = true;

        try {

            // Utiliser la playlist comme file d'attente.

            setPlaybackQueue?.(playlistSongs);

            await playOrToggle(
                song,
                playlistSongs
            );

        } catch (exception) {

            Alert.alert(
                'Lecture impossible',

                exception?.message ||
                'Impossible de lire cette chanson.'
            );

        } finally {

            playbackRef.current = false;
        }
    };

    const handlePlayPlaylist = async () => {

        if (
            playlistSongs.length === 0 ||
            playbackRef.current
        ) {
            return;
        }

        playbackRef.current = true;

        setIsStartingPlayback(true);

        try {

            // Toute la playlist devient la file d'attente.

            setPlaybackQueue?.(playlistSongs);

            const result = await playSong(
                playlistSongs[0],
                playlistSongs
            );

            if (
                result === false ||
                result?.success === false
            ) {

                Alert.alert(
                    'Lecture impossible',

                    result?.message ||
                    'Impossible de lancer la playlist.'
                );

                return;
            }

            router.push('/lecteur');

        } catch (exception) {

            Alert.alert(
                'Lecture impossible',

                exception?.message ||
                'Vérifiez votre connexion Internet.'
            );

        } finally {

            playbackRef.current = false;

            setIsStartingPlayback(false);
        }
    };

    // ==========================================
    // CHARGEMENT INITIAL SQLITE
    // ==========================================

    if (
        isDeleting ||
        (
            !libraryLoaded &&
            !libraryError &&
            !playlist
        )
    ) {

        return (

            <SafeAreaView style={styles.container}>

                <LoadingState
                    count={4}
                    message={
                        isDeleting
                            ? 'Suppression de la playlist...'
                            : 'Chargement de la playlist...'
                    }
                    fullScreen={true}
                />

            </SafeAreaView>
        );
    }

    // ==========================================
    // ERREUR DE LECTURE SQLITE
    // ==========================================

    if (libraryError && !playlist) {

        return (

            <SafeAreaView style={styles.container}>

                <ErrorState
                    icon="alert-circle-outline"
                    title="Bibliothèque indisponible"
                    message={libraryError}
                    buttonText="Réessayer"
                    onRetry={handleRefresh}
                    isRetrying={
                        libraryLoading ||
                        isRefreshing
                    }
                    fullScreen={true}
                />

            </SafeAreaView>
        );
    }

    // ==========================================
    // PLAYLIST INTROUVABLE
    // ==========================================

    if (!playlist) {

        return (

            <SafeAreaView style={styles.container}>

                <ErrorState
                    icon="alert-circle-outline"
                    title="Playlist introuvable"
                    message="Cette playlist n'existe pas ou a été supprimée."
                    buttonText="Retour aux playlists"
                    onRetry={() =>
                        router.replace('/playlists')
                    }
                    fullScreen={true}
                />

            </SafeAreaView>
        );
    }

    // ==========================================
    // AFFICHAGE PRINCIPAL
    // ==========================================

    return (

        <SafeAreaView style={styles.container}>

            {/* En-tête */}

            <View style={styles.header}>

                <Pressable
                    style={styles.headerButton}
                    onPress={handleBack}
                    disabled={isMutating}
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
                    Détail playlist
                </Text>

                {/* Modifier */}

                <Pressable
                    style={[
                        styles.headerButton,
                        isMutating &&
                            styles.disabledButton,
                    ]}
                    onPress={handleOpenEdit}
                    disabled={isMutating}
                    accessibilityRole="button"
                    accessibilityLabel="Modifier la playlist"
                >

                    <Ionicons
                        name="create-outline"
                        size={25}
                        color={colors.text}
                    />

                </Pressable>

                {/* Supprimer */}

                <Pressable
                    style={[
                        styles.headerButton,
                        isMutating &&
                            styles.disabledButton,
                    ]}
                    onPress={handleDelete}
                    disabled={isMutating}
                    accessibilityRole="button"
                    accessibilityLabel="Supprimer la playlist"
                >

                    <Ionicons
                        name="trash-outline"
                        size={25}
                        color={colors.error}
                    />

                </Pressable>

            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={

                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />

                }
            >

                {/* ============================= */}
                {/* AVERTISSEMENT SQLITE */}
                {/* ============================= */}

                {libraryError && (

                    <View style={styles.warningContainer}>

                        <Ionicons
                            name="alert-circle-outline"
                            size={22}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.warningText}>
                            {libraryError}
                        </Text>

                        <Pressable
                            onPress={handleRefresh}
                            disabled={
                                isRefreshing ||
                                isMutating
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Actualiser la playlist"
                        >

                            <Ionicons
                                name="refresh-outline"
                                size={24}
                                color={colors.primary}
                            />

                        </Pressable>

                    </View>

                )}

                {/* ============================= */}
                {/* POCHETTE */}
                {/* ============================= */}

                {hasCover ? (

                    <Image
                        source={{ uri: coverUri }}
                        style={styles.cover}
                        resizeMode="cover"
                        onError={() =>
                            setFailedCoverUri(coverUri)
                        }
                    />

                ) : (

                    <View
                        style={[
                            styles.coverPlaceholder,

                            {
                                backgroundColor:
                                    playlist.color ||
                                    colors.card ||
                                    colors.surface,
                            },
                        ]}
                    >

                        <Ionicons
                            name="musical-notes"
                            size={85}
                            color="#FFFFFF"
                        />

                    </View>

                )}

                {/* ============================= */}
                {/* INFORMATIONS */}
                {/* ============================= */}

                <Text style={styles.title}>
                    {playlist.name}
                </Text>

                <Text style={styles.description}>
                    {
                        playlist.description ||
                        'Aucune description'
                    }
                </Text>

                {/* Etat de synchronisation */}

                {
                    String(
                        playlist.syncStatus ??
                        playlist.sync_status ??
                        ''
                    ).toUpperCase() === 'PENDING' && (

                        <View style={styles.syncContainer}>

                            <Ionicons
                                name="cloud-upload-outline"
                                size={17}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.syncText}>
                                Enregistrée localement —
                                synchronisation en attente
                            </Text>

                        </View>

                    )
                }

                {/* Résumé */}

                <View style={styles.summaryRow}>

                    <View style={styles.summaryInfo}>

                        <Text style={styles.summaryText}>

                            {playlistSongs.length}{' '}

                            {
                                playlistSongs.length === 1
                                    ? 'chanson'
                                    : 'chansons'
                            }

                        </Text>

                        <Text style={styles.summaryText}>
                            {formatDuration(totalDuration)}
                        </Text>

                    </View>

                    {/* Lecture de la playlist */}

                    <Pressable
                        style={[
                            styles.playButton,

                            (
                                playlistSongs.length === 0 ||
                                isStartingPlayback
                            ) && styles.disabledButton,
                        ]}
                        onPress={handlePlayPlaylist}
                        disabled={
                            playlistSongs.length === 0 ||
                            isStartingPlayback
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Lancer la playlist"
                        accessibilityState={{
                            disabled:
                                playlistSongs.length === 0 ||
                                isStartingPlayback,

                            busy: isStartingPlayback,
                        }}
                    >

                        {isStartingPlayback ? (

                            <ActivityIndicator
                                size="small"
                                color={colors.background}
                            />

                        ) : (

                            <Ionicons
                                name="play"
                                size={30}
                                color={colors.background}
                            />

                        )}

                    </Pressable>

                </View>

                {/* ============================= */}
                {/* LISTE DES CHANSONS */}
                {/* ============================= */}

                {playlistSongs.length > 0 ? (

                    <>

                        <Pressable
                            style={[
                                styles.addSongsButton,

                                isMutating &&
                                    styles.disabledButton,
                            ]}
                            onPress={() =>
                                setAddSongsVisible(true)
                            }
                            disabled={isMutating}
                            accessibilityRole="button"
                        >

                            <Ionicons
                                name="add-circle-outline"
                                size={24}
                                color={colors.primary}
                            />

                            <Text style={styles.addSongsButtonText}>
                                Ajouter des chansons
                            </Text>

                        </Pressable>

                        <View style={styles.songList}>

                            {playlistSongs.map((song) => {

                                const isRemoving =
                                    removingSongId ===
                                    String(song.id);

                                return (

                                    <View
                                        key={String(song.id)}
                                        style={styles.songRow}
                                    >

                                        <View
                                            style={
                                                styles.songCardContainer
                                            }
                                        >

                                            <SongCard
                                                song={song}
                                                onPress={() =>
                                                    handleSongPress(song)
                                                }
                                                onPlay={() =>
                                                    handlePlaySong(song)
                                                }
                                            />

                                        </View>

                                        {/* Retirer la chanson */}

                                        <Pressable
                                            style={[
                                                styles.removeSongButton,

                                                isMutating &&
                                                !isRemoving &&
                                                    styles.disabledButton,
                                            ]}
                                            onPress={() =>
                                                handleRemoveSong(song)
                                            }
                                            disabled={isMutating}
                                            accessibilityRole="button"
                                            accessibilityLabel={
                                                `Retirer ${song.title}`
                                            }
                                            accessibilityState={{
                                                disabled: isMutating,
                                                busy: isRemoving,
                                            }}
                                        >

                                            {isRemoving ? (

                                                <ActivityIndicator
                                                    size="small"
                                                    color={colors.error}
                                                />

                                            ) : (

                                                <Ionicons
                                                    name="remove-circle-outline"
                                                    size={26}
                                                    color={colors.error}
                                                />

                                            )}

                                        </Pressable>

                                    </View>

                                );
                            })}

                        </View>

                    </>

                ) : (

                    <View style={styles.songList}>

                        <EmptyState
                            icon="musical-notes-outline"
                            title="Playlist vide"
                            message="Cette playlist ne contient encore aucune chanson. Ajoutez vos chansons préférées."
                            buttonText="Ajouter des chansons"
                            onPress={() => {

                                if (!mutationRef.current) {

                                    setAddSongsVisible(true);
                                }
                            }}
                        />

                    </View>

                )}

            </ScrollView>

            {/* ============================= */}
            {/* MODAL DE MODIFICATION */}
            {/* ============================= */}

            <Modal
                visible={editVisible}
                transparent
                animationType="fade"
                onRequestClose={handleCloseEdit}
            >

                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : undefined
                    }
                >

                    <View style={styles.modalContent}>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >

                            <Text style={styles.modalTitle}>
                                Modifier la playlist
                            </Text>

                            {/* Nom */}

                            <Text style={styles.label}>
                                Nom de la playlist *
                            </Text>

                            <TextInput
                                style={[
                                    styles.input,

                                    isSaving &&
                                        styles.disabledButton,
                                ]}
                                value={name}
                                onChangeText={(value) => {

                                    setName(value);

                                    setError('');
                                }}
                                placeholder="Nom de la playlist"
                                placeholderTextColor={
                                    colors.textSecondary
                                }
                                maxLength={50}
                                editable={!isSaving}
                                accessibilityLabel="Nom de la playlist"
                            />

                            <Text style={styles.characterCount}>
                                {name.length}/50
                            </Text>

                            {/* Description */}

                            <Text style={styles.label}>
                                Description
                            </Text>

                            <TextInput
                                style={[
                                    styles.input,
                                    styles.descriptionInput,

                                    isSaving &&
                                        styles.disabledButton,
                                ]}
                                value={description}
                                onChangeText={(value) => {

                                    setDescription(value);

                                    setError('');
                                }}
                                placeholder="Description facultative"
                                placeholderTextColor={
                                    colors.textSecondary
                                }
                                multiline
                                maxLength={200}
                                textAlignVertical="top"
                                editable={!isSaving}
                                accessibilityLabel="Description"
                            />

                            <Text style={styles.characterCount}>
                                {description.length}/200
                            </Text>

                            {/* Message d'erreur */}

                            {error !== '' && (

                                <Text
                                    style={styles.errorText}
                                    accessibilityLiveRegion="polite"
                                >

                                    {error}

                                </Text>

                            )}

                            {/* Enregistrer */}

                            <Pressable
                                style={[
                                    styles.primaryButton,

                                    isSaving &&
                                        styles.disabledButton,
                                ]}
                                onPress={handleSave}
                                disabled={isSaving}
                                accessibilityRole="button"
                                accessibilityState={{
                                    disabled: isSaving,
                                    busy: isSaving,
                                }}
                            >

                                {isSaving && (

                                    <ActivityIndicator
                                        size="small"
                                        color={colors.background}
                                    />

                                )}

                                <Text style={styles.primaryButtonText}>

                                    {
                                        isSaving
                                            ? 'Enregistrement...'
                                            : 'Enregistrer'
                                    }

                                </Text>

                            </Pressable>

                            {/* Annuler */}

                            <Pressable
                                style={[
                                    styles.cancelButton,

                                    isSaving &&
                                        styles.disabledButton,
                                ]}
                                onPress={handleCloseEdit}
                                disabled={isSaving}
                                accessibilityRole="button"
                            >

                                <Text style={styles.cancelButtonText}>
                                    Annuler
                                </Text>

                            </Pressable>

                        </ScrollView>

                    </View>

                </KeyboardAvoidingView>

            </Modal>

            {/* ============================= */}
            {/* MODAL D'AJOUT DE CHANSONS */}
            {/* ============================= */}

            <AddSongsModal
                visible={addSongsVisible}
                playlistId={localPlaylistId}
                onClose={() =>
                    setAddSongsVisible(false)
                }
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

        // En-tête

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            paddingVertical: 10,
            gap: 6,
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
        },

        content: {
            padding: 20,
            paddingBottom: 35,
        },

        // Pochette

        cover: {
            width: '65%',
            maxWidth: 250,
            aspectRatio: 1,
            borderRadius: 16,
            alignSelf: 'center',
            marginBottom: 25,
        },

        coverPlaceholder: {
            width: '65%',
            maxWidth: 250,
            aspectRatio: 1,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginBottom: 25,
        },

        // Informations

        title: {
            color: colors.text,
            fontSize: 30,
            fontWeight: 'bold',
        },

        description: {
            color: colors.textSecondary,
            fontSize: 15,
            marginTop: 8,
            lineHeight: 22,
        },

        summaryRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 20,
            paddingBottom: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },

        summaryInfo: {
            flex: 1,
            gap: 5,
        },

        summaryText: {
            color: colors.textSecondary,
            fontSize: 14,
        },

        // Synchronisation

        syncContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 7,
            marginTop: 12,
        },

        syncText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 12,
            lineHeight: 18,
        },

        // Lecture

        playButton: {
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
        },

        disabledButton: {
            opacity: 0.4,
        },

        // Ajouter des chansons

        addSongsButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 14,
            paddingHorizontal: 15,
            marginTop: 20,
            gap: 10,
        },

        addSongsButtonText: {
            color: colors.primary,
            fontSize: 16,
            fontWeight: '600',
        },

        // Liste des chansons

        songList: {
            marginTop: 20,
        },

        songRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
        },

        songCardContainer: {
            flex: 1,
            minWidth: 0,
        },

        removeSongButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
        },

        // Avertissements

        warningContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            marginBottom: 20,
            gap: 10,
        },

        warningText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

        // Modal de modification

        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            justifyContent: 'center',
            padding: 20,
        },

        modalContent: {
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: 24,
            maxHeight: '90%',
        },

        modalTitle: {
            color: colors.text,
            fontSize: 23,
            fontWeight: 'bold',
            marginBottom: 25,
        },

        label: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
            marginBottom: 10,
        },

        input: {
            backgroundColor: colors.background,
            color: colors.text,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 14,
            fontSize: 16,
            minHeight: 50,
        },

        descriptionInput: {
            minHeight: 110,
        },

        characterCount: {
            color: colors.textSecondary,
            fontSize: 12,
            textAlign: 'right',
            marginTop: 6,
            marginBottom: 18,
        },

        errorText: {
            color: colors.error,
            fontSize: 14,
            marginBottom: 15,
        },

        primaryButton: {
            flexDirection: 'row',
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 15,
            paddingHorizontal: 25,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 10,
            gap: 10,
        },

        primaryButtonText: {
            color: colors.background,
            fontSize: 16,
            fontWeight: 'bold',
        },

        cancelButton: {
            padding: 15,
            alignItems: 'center',
            marginTop: 5,
        },

        cancelButtonText: {
            color: colors.textSecondary,
            fontSize: 15,
            fontWeight: '600',
        },

    });