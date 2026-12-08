
import { useState } from 'react';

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

export default function PlaylistDetailScreen() {

    const router = useRouter();

    const { id } = useLocalSearchParams();

    const { colors } = useTheme();

    const {
        getPlaylistById,
        getPlaylistSongs,
        updatePlaylist,
        deletePlaylist,
        removeSongFromPlaylist,
    } = useLibrary();

    const {
        playSong,
        playOrToggle,
    } = usePlayer();

    const styles = createStyles(colors);

    // Récupération de la playlist et de ses chansons
    const playlist = getPlaylistById(id);
    const playlistSongs = getPlaylistSongs(id);

    // Formulaire de modification
    const [editVisible, setEditVisible] = useState(false);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');

    // Fenêtre d'ajout de chansons
    const [addSongsVisible, setAddSongsVisible] =
        useState(false);

    // ==========================================
    // NAVIGATION
    // ==========================================

    const handleBack = () => {

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/playlists');
        }

    };

    // Navigation vers Détail chanson
    const handleSongPress = (song) => {

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // ==========================================
    // MODIFICATION DE LA PLAYLIST
    // ==========================================

    // Ouvrir le formulaire
    const handleOpenEdit = () => {

        setName(playlist.name);
        setDescription(playlist.description || '');
        setError('');
        setEditVisible(true);

    };

    // Enregistrer les modifications
    const handleSave = () => {

        setError('');

        const cleanName = name.trim();
        const cleanDescription = description.trim();

        if (!cleanName) {
            setError('Le nom de la playlist est obligatoire.');
            return;
        }

        if (cleanName.length > 50) {
            setError('Le nom ne doit pas dépasser 50 caractères.');
            return;
        }

        if (cleanDescription.length > 200) {
            setError(
                'La description ne doit pas dépasser 200 caractères.'
            );
            return;
        }

        const result = updatePlaylist(
            playlist.id,
            cleanName,
            cleanDescription
        );

        if (!result.success) {

            setError(
                result.message ||
                'Impossible de modifier la playlist.'
            );

            return;

        }

        setEditVisible(false);

    };

    // ==========================================
    // SUPPRESSION
    // ==========================================

    // Supprimer la playlist
    const handleDelete = () => {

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
                    onPress: () => {

                        deletePlaylist(playlist.id);
                        handleBack();

                    },
                },
            ],
            { cancelable: true }
        );

    };

    // Retirer une chanson
    const handleRemoveSong = (song) => {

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
                    onPress: () => {

                        removeSongFromPlaylist(
                            playlist.id,
                            song.id
                        );

                    },
                },
            ],
            { cancelable: true }
        );

    };

    // ==========================================
    // LECTEUR MUSICAL
    // ==========================================

    // Lecture ou pause
    const handlePlaySong = (song) => {

        playOrToggle(song);

    };

    // Lancer la première chanson
    const handlePlayPlaylist = () => {

        if (playlistSongs.length === 0) {
            return;
        }

        playSong(playlistSongs[0]);

        router.push('/lecteur');

    };

    // ==========================================
    // DURÉE TOTALE
    // ==========================================

    const totalDuration = playlistSongs.reduce(
        (total, song) => total + song.duration,
        0
    );

    const formatDuration = (seconds) => {

        const hours = Math.floor(seconds / 3600);

        const minutes = Math.floor(
            (seconds % 3600) / 60
        );

        const remainingSeconds = Math.floor(
            seconds % 60
        );

        if (hours > 0) {
            return `${hours} h ${minutes} min ${remainingSeconds} s`;
        }

        return `${minutes} min ${remainingSeconds} s`;

    };

    // ==========================================
    // GESTION DE LA PLAYLIST INTROUVABLE
    // ==========================================

    if (!playlist) {

        return (

            <SafeAreaView style={styles.container}>

                <ErrorState
                    icon="alert-circle-outline"
                    title="Playlist introuvable"
                    message="Cette playlist n'existe pas ou a été supprimée."
                    buttonText="Retour aux playlists"
                    onRetry={() => router.replace('/playlists')}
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

                {/* Retour */}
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
                    Détail playlist
                </Text>

                {/* Modifier */}
                <Pressable
                    style={styles.headerButton}
                    onPress={handleOpenEdit}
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
                    style={styles.headerButton}
                    onPress={handleDelete}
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
            >

                {/* ============================= */}
                {/* POCHETTE */}
                {/* ============================= */}

                {playlist.image ? (

                    <Image
                        source={{ uri: playlist.image }}
                        style={styles.cover}
                    />

                ) : (

                    <View
                        style={[
                            styles.coverPlaceholder,
                            {
                                backgroundColor:
                                    playlist.color || colors.card,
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
                    {playlist.description || 'Aucune description'}
                </Text>

                {/* Résumé */}
                <View style={styles.summaryRow}>

                    <View style={styles.summaryInfo}>

                        <Text style={styles.summaryText}>

                            {playlistSongs.length}{' '}

                            {playlistSongs.length <= 1
                                ? 'chanson'
                                : 'chansons'}

                        </Text>

                        <Text style={styles.summaryText}>
                            {formatDuration(totalDuration)}
                        </Text>

                    </View>

                    {/* Bouton lecture */}
                    <Pressable
                        style={[
                            styles.playButton,
                            playlistSongs.length === 0 &&
                                styles.disabledButton,
                        ]}
                        onPress={handlePlayPlaylist}
                        disabled={playlistSongs.length === 0}
                        accessibilityRole="button"
                        accessibilityLabel="Lancer la playlist"
                        accessibilityState={{
                            disabled: playlistSongs.length === 0,
                        }}
                    >

                        <Ionicons
                            name="play"
                            size={30}
                            color={colors.background}
                        />

                    </Pressable>

                </View>

                {/* ============================= */}
                {/* LISTE DES CHANSONS */}
                {/* ============================= */}

                {playlistSongs.length > 0 ? (

                    <>

                        {/* Ajouter des chansons */}
                        <Pressable
                            style={styles.addSongsButton}
                            onPress={() => setAddSongsVisible(true)}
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

                            {playlistSongs.map((song) => (

                                <View
                                    key={song.id}
                                    style={styles.songRow}
                                >

                                    <View style={styles.songCardContainer}>

                                        <SongCard
                                            song={song}
                                            onPress={handleSongPress}
                                            onPlay={handlePlaySong}
                                        />

                                    </View>

                                    {/* Retirer une chanson */}
                                    <Pressable
                                        style={styles.removeSongButton}
                                        onPress={() =>
                                            handleRemoveSong(song)
                                        }
                                        accessibilityRole="button"
                                        accessibilityLabel={
                                            `Retirer ${song.title}`
                                        }
                                    >

                                        <Ionicons
                                            name="remove-circle-outline"
                                            size={26}
                                            color={colors.error}
                                        />

                                    </Pressable>

                                </View>

                            ))}

                        </View>

                    </>

                ) : (

                    // État vide de la playlist
                    <View style={styles.songList}>

                        <EmptyState
                            icon="musical-notes-outline"
                            title="Playlist vide"
                            message="Cette playlist ne contient encore aucune chanson. Ajoutez vos chansons préférées."
                            buttonText="Ajouter des chansons"
                            onPress={() => setAddSongsVisible(true)}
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
                onRequestClose={() => setEditVisible(false)}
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
                                style={styles.input}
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
                                accessibilityLabel="Description"
                            />

                            <Text style={styles.characterCount}>
                                {description.length}/200
                            </Text>

                            {/* Erreur de validation */}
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
                                style={styles.primaryButton}
                                onPress={handleSave}
                                accessibilityRole="button"
                            >

                                <Text style={styles.primaryButtonText}>
                                    Enregistrer
                                </Text>

                            </Pressable>

                            {/* Annuler */}
                            <Pressable
                                style={styles.cancelButton}
                                onPress={() => setEditVisible(false)}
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
                playlistId={playlist.id}
                onClose={() => setAddSongsVisible(false)}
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
        },

        removeSongButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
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
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 15,
            paddingHorizontal: 25,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 10,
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
