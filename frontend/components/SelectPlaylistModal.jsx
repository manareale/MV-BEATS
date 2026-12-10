import { useState, useRef } from 'react';

import {
    View,
    Text,
    Image,
    Pressable,
    FlatList,
    Modal,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

const getCoverUri = (song) => {
    return [
        song?.coverUri,
        song?.cover_uri,
        song?.cover,
        song?.coverUrl,
        song?.cover_url,
        song?.image,
        song?.imageUri,
        song?.image_uri,
        song?.image_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;
};

const getArtistName = (song) => {
    return (
        song?.artist?.name ||
        song?.artistName ||
        song?.artist_name ||
        (
            typeof song?.artist === 'string'
                ? song.artist
                : 'Artiste inconnu'
        )
    );
};

// ==========================================
// MODAL DE SÉLECTION DES PLAYLISTS
// ==========================================

export default function SelectPlaylistModal({
    visible,
    song,
    onClose,
    onCreatePlaylist,
}) {
    const { colors } = useTheme();

    const {
        playlists,
        addSongToPlaylist,
        isSongInPlaylist,
    } = useLibrary();

    const styles = createStyles(colors);

    // ==========================================
    // ÉTATS
    // ==========================================

    const [pendingIds, setPendingIds] = useState([]);
    const [failedImages, setFailedImages] = useState({});

    // Protection contre les doubles clics
    const pendingRef = useRef(new Set());

    const safePlaylists = Array.isArray(playlists)
        ? playlists
        : [];

    const isAdding = pendingIds.length > 0;

    // ==========================================
    // GESTION DES IMAGES
    // ==========================================

    const markImageFailed = (key) => {
        setFailedImages((previous) => ({
            ...previous,
            [key]: true,
        }));
    };

    // ==========================================
    // FERMETURE DU MODAL
    // ==========================================

    const handleClose = () => {
        if (pendingRef.current.size > 0) {
            return;
        }

        setFailedImages({});

        onClose();
    };

    // ==========================================
    // CRÉATION D'UNE PLAYLIST
    // ==========================================

    const handleCreatePlaylist = () => {
        if (pendingRef.current.size > 0) {
            return;
        }

        setFailedImages({});

        onCreatePlaylist?.();
    };

    // ==========================================
    // AJOUT À UNE PLAYLIST
    // ==========================================

    const handleAddToPlaylist = async (playlist) => {
        if (song?.id == null || playlist?.id == null) {
            return;
        }

        const operationKey =
            `${playlist.id}:${song.id}`;

        // Empêcher les doublons
        if (
            isSongInPlaylist(playlist.id, song.id) ||
            pendingRef.current.has(operationKey)
        ) {
            return;
        }

        pendingRef.current.add(operationKey);

        setPendingIds((previous) => [
            ...previous,
            operationKey,
        ]);

        try {
            // Transmettre la chanson complète
            const result = await addSongToPlaylist(
                playlist.id,
                song
            );

            if (result?.success === false) {
                Alert.alert(
                    'Ajout impossible',
                    result.message ||
                    "Impossible d'ajouter cette chanson."
                );
            }

        } catch (error) {
            console.warn(
                'Erreur ajout à la playlist :',
                error
            );

            Alert.alert(
                'Erreur',
                "Impossible d'ajouter la chanson à cette playlist."
            );

        } finally {
            pendingRef.current.delete(operationKey);

            setPendingIds((previous) =>
                previous.filter(
                    (id) => id !== operationKey
                )
            );
        }
    };

    // ==========================================
    // AFFICHAGE D'UNE PLAYLIST
    // ==========================================

    const renderPlaylist = ({ item }) => {
        const operationKey =
            `${item.id}:${song.id}`;

        const alreadyAdded = isSongInPlaylist(
            item.id,
            song.id
        );

        const isPending =
            pendingIds.includes(operationKey);

        const disabled =
            alreadyAdded || isPending;

        const totalSongs = Array.isArray(item.songIds)
            ? item.songIds.length
            : 0;

        const playlistImage =
            typeof item.image === 'string' &&
            item.image.trim()
                ? item.image.trim()
                : null;

        const imageKey =
            `playlist-${item.id}-${playlistImage}`;

        const hasImage =
            Boolean(playlistImage) &&
            !failedImages[imageKey];

        return (
            <Pressable
                style={({ pressed }) => [
                    styles.playlistRow,
                    {
                        opacity: pressed ? 0.7 : 1,
                    },
                ]}
                onPress={() => handleAddToPlaylist(item)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={
                    alreadyAdded
                        ? `${item.name}, chanson déjà ajoutée`
                        : `Ajouter à ${item.name}`
                }
                accessibilityState={{
                    disabled,
                    busy: isPending,
                    selected: alreadyAdded,
                }}
            >

                {/* Pochette de la playlist */}
                {hasImage ? (
                    <Image
                        source={{ uri: playlistImage }}
                        style={styles.playlistImage}
                        resizeMode="cover"
                        onError={() =>
                            markImageFailed(imageKey)
                        }
                    />
                ) : (
                    <View
                        style={[
                            styles.playlistPlaceholder,
                            {
                                backgroundColor:
                                    item.color || colors.card,
                            },
                        ]}
                    >
                        <Ionicons
                            name="musical-notes"
                            size={27}
                            color={
                                item.color
                                    ? '#FFFFFF'
                                    : colors.primary
                            }
                        />
                    </View>
                )}

                {/* Informations de la playlist */}
                <View style={styles.playlistInfo}>

                    <Text
                        style={styles.playlistName}
                        numberOfLines={1}
                    >
                        {item.name || 'Playlist sans nom'}
                    </Text>

                    <Text style={styles.playlistCount}>
                        {totalSongs}{' '}
                        {totalSongs === 1
                            ? 'chanson'
                            : 'chansons'}
                    </Text>

                    {alreadyAdded && (
                        <Text style={styles.addedText}>
                            Déjà ajoutée
                        </Text>
                    )}

                    {isPending && (
                        <Text style={styles.pendingText}>
                            Ajout en cours...
                        </Text>
                    )}

                </View>

                {/* Indicateur d'ajout */}
                {isPending ? (
                    <ActivityIndicator
                        size="small"
                        color={colors.primary}
                    />
                ) : (
                    <Ionicons
                        name={
                            alreadyAdded
                                ? 'checkmark-circle'
                                : 'add-circle-outline'
                        }
                        size={30}
                        color={colors.primary}
                    />
                )}

            </Pressable>
        );
    };

    // Aucune chanson sélectionnée
    if (song?.id == null) {
        return null;
    }

    const coverUri = getCoverUri(song);

    const songImageKey =
        `song-${song.id}-${coverUri}`;

    const hasSongImage =
        Boolean(coverUri) &&
        !failedImages[songImageKey];

    // Nombre de playlists contenant cette chanson
    const totalSelectedPlaylists = safePlaylists.filter(
        (playlist) =>
            isSongInPlaylist(playlist.id, song.id)
    ).length;

    // ==========================================
    // INTERFACE PRINCIPALE
    // ==========================================

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={handleClose}
        >

            <SafeAreaView style={styles.container}>

                {/* En-tête */}
                <View style={styles.header}>

                    <Pressable
                        style={styles.headerButton}
                        onPress={handleClose}
                        disabled={isAdding}
                        accessibilityRole="button"
                        accessibilityLabel="Fermer"
                        accessibilityState={{
                            disabled: isAdding,
                        }}
                    >
                        <Ionicons
                            name="close"
                            size={28}
                            color={colors.text}
                        />
                    </Pressable>

                    <Text style={styles.headerTitle}>
                        Ajouter à une playlist
                    </Text>

                    <View style={styles.headerButton} />

                </View>

                {/* Chanson sélectionnée */}
                <View style={styles.songContainer}>

                    {hasSongImage ? (
                        <Image
                            source={{ uri: coverUri }}
                            style={styles.songImage}
                            resizeMode="cover"
                            onError={() =>
                                markImageFailed(songImageKey)
                            }
                        />
                    ) : (
                        <View style={styles.songPlaceholder}>
                            <Ionicons
                                name="musical-notes"
                                size={30}
                                color={colors.primary}
                            />
                        </View>
                    )}

                    <View style={styles.songInfo}>

                        <Text
                            style={styles.songTitle}
                            numberOfLines={1}
                        >
                            {song.title || 'Titre inconnu'}
                        </Text>

                        <Text
                            style={styles.songArtist}
                            numberOfLines={1}
                        >
                            {getArtistName(song)}
                        </Text>

                    </View>

                </View>

                {/* Section playlists */}
                <Text style={styles.sectionTitle}>
                    Mes playlists
                </Text>

                <Text style={styles.description}>
                    Sélectionnez les playlists dans lesquelles
                    vous souhaitez ajouter cette chanson.
                </Text>

                {/* Compteur dynamique */}
                <Text style={styles.selectionCount}>
                    Présente dans {totalSelectedPlaylists}{' '}
                    {totalSelectedPlaylists === 1
                        ? 'playlist'
                        : 'playlists'}
                </Text>

                {/* Liste des playlists */}
                <FlatList
                    style={styles.list}
                    data={safePlaylists}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderPlaylist}
                    extraData={{
                        songId: song.id,
                        pendingIds,
                        failedImages,
                    }}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}

                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>

                            <Ionicons
                                name="musical-notes-outline"
                                size={70}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.emptyTitle}>
                                Aucune playlist
                            </Text>

                            <Text style={styles.emptyText}>
                                Créez une playlist pour pouvoir
                                y ajouter cette chanson.
                            </Text>

                        </View>
                    }
                />

                {/* Pied de page */}
                <View style={styles.footer}>

                    {/* Créer une playlist */}
                    <Pressable
                        style={[
                            styles.createButton,
                            {
                                opacity: isAdding ? 0.5 : 1,
                            },
                        ]}
                        onPress={handleCreatePlaylist}
                        disabled={
                            isAdding ||
                            typeof onCreatePlaylist !== 'function'
                        }
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="add-circle-outline"
                            size={23}
                            color={colors.primary}
                        />

                        <Text style={styles.createButtonText}>
                            Créer une playlist
                        </Text>

                    </Pressable>

                    {/* Terminer */}
                    <Pressable
                        style={[
                            styles.doneButton,
                            {
                                opacity: isAdding ? 0.5 : 1,
                            },
                        ]}
                        onPress={handleClose}
                        disabled={isAdding}
                        accessibilityRole="button"
                        accessibilityState={{
                            disabled: isAdding,
                        }}
                    >

                        {isAdding ? (
                            <ActivityIndicator
                                size="small"
                                color={colors.background}
                            />
                        ) : (
                            <Ionicons
                                name="checkmark"
                                size={23}
                                color={colors.background}
                            />
                        )}

                        <Text style={styles.doneButtonText}>
                            {isAdding
                                ? 'Ajout en cours...'
                                : 'Terminer'}
                        </Text>

                    </Pressable>

                </View>

            </SafeAreaView>

        </Modal>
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
            fontSize: 18,
            fontWeight: '600',
            textAlign: 'center',
        },

        // Chanson sélectionnée
        songContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 15,
            marginHorizontal: 20,
            marginTop: 15,
            gap: 12,
        },

        songImage: {
            width: 65,
            height: 65,
            borderRadius: 10,
        },

        songPlaceholder: {
            width: 65,
            height: 65,
            borderRadius: 10,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        songInfo: {
            flex: 1,
            minWidth: 0,
        },

        songTitle: {
            color: colors.text,
            fontSize: 18,
            fontWeight: 'bold',
        },

        songArtist: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 5,
        },

        // Section playlists
        sectionTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            marginHorizontal: 20,
            marginTop: 25,
        },

        description: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 20,
            marginHorizontal: 20,
            marginTop: 8,
            marginBottom: 12,
        },

        selectionCount: {
            color: colors.primary,
            fontSize: 13,
            fontWeight: '500',
            marginHorizontal: 20,
            marginBottom: 15,
        },

        list: {
            flex: 1,
        },

        listContent: {
            paddingHorizontal: 20,
            paddingBottom: 20,
            flexGrow: 1,
        },

        // Carte playlist
        playlistRow: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            marginBottom: 10,
            gap: 12,
        },

        playlistImage: {
            width: 60,
            height: 60,
            borderRadius: 10,
        },

        playlistPlaceholder: {
            width: 60,
            height: 60,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
        },

        playlistInfo: {
            flex: 1,
            minWidth: 0,
        },

        playlistName: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },

        playlistCount: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 4,
        },

        addedText: {
            color: colors.primary,
            fontSize: 12,
            fontWeight: '500',
            marginTop: 4,
        },

        pendingText: {
            color: colors.textSecondary,
            fontSize: 12,
            marginTop: 4,
        },

        // État vide
        emptyContainer: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 40,
            paddingHorizontal: 20,
            gap: 15,
        },

        emptyTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            textAlign: 'center',
        },

        emptyText: {
            color: colors.textSecondary,
            fontSize: 15,
            textAlign: 'center',
            lineHeight: 22,
        },

        // Pied de page
        footer: {
            padding: 20,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            gap: 12,
        },

        createButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 14,
            gap: 10,
        },

        createButtonText: {
            color: colors.primary,
            fontSize: 15,
            fontWeight: '600',
        },

        doneButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 15,
            gap: 10,
        },

        doneButtonText: {
            color: colors.background,
            fontSize: 16,
            fontWeight: 'bold',
        },

    });