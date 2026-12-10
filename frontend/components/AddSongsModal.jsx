import { useState, useMemo, useRef } from 'react';

import {
    View,
    Text,
    Image,
    TextInput,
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

// Composants
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import EmptyState from './EmptyState';

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

const normalizeText = (value) =>
    String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

const getArtistName = (song) => {
    return (
        song.artist?.name ||
        song.artistName ||
        song.artist_name ||
        (
            typeof song.artist === 'string'
                ? song.artist
                : 'Artiste inconnu'
        )
    );
};

const getCoverUri = (song) => {
    return [
        song.coverUri,
        song.cover_uri,
        song.cover,
        song.coverUrl,
        song.cover_url,
        song.image,
        song.imageUri,
        song.image_uri,
        song.image_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;
};

// ==========================================
// MODAL D'AJOUT DE CHANSONS
// ==========================================

export default function AddSongsModal({
    visible,
    playlistId,
    onClose,
}) {
    const { colors } = useTheme();

    const {
        catalogSongs,
        catalogLoading,
        catalogLoaded,
        catalogRefreshing,
        catalogError,
        refreshCatalog,

        libraryLoading,
        libraryLoaded,
        libraryError,
        refreshLibrary,

        getPlaylistById,
        addSongToPlaylist,
        isSongInPlaylist,
        getPlaylistSongs,
    } = useLibrary();

    const styles = useMemo(
        () => createStyles(colors),
        [colors]
    );

    // ==========================================
    // ETATS
    // ==========================================

    const [searchQuery, setSearchQuery] =
        useState('');

    const [pendingIds, setPendingIds] =
        useState([]);

    const [failedImages, setFailedImages] =
        useState({});

    // Protection contre les doubles clics
    const pendingRef = useRef(new Set());

    // ==========================================
    // CATALOGUE LOCAL
    // ==========================================

    const songs = useMemo(() => {
        if (!Array.isArray(catalogSongs)) {
            return [];
        }

        return catalogSongs.filter(
            (song) =>
                song?.id != null &&
                song.isActive !== false
        );
    }, [catalogSongs]);

    // ==========================================
    // RECHERCHE LOCALE
    // ==========================================

    const normalizedQuery =
        normalizeText(searchQuery);

    const filteredSongs = useMemo(() => {
        return songs.filter((song) => {
            const title =
                normalizeText(song.title);

            const artist =
                normalizeText(getArtistName(song));

            return (
                title.includes(normalizedQuery) ||
                artist.includes(normalizedQuery)
            );
        });
    }, [songs, normalizedQuery]);

    // ==========================================
    // PLAYLIST ACTIVE
    // ==========================================

    const playlist =
        playlistId != null
            ? getPlaylistById(playlistId)
            : null;

    const playlistAvailable =
        Boolean(playlist);

    const playlistSongs =
        playlistAvailable
            ? getPlaylistSongs(playlistId)
            : [];

    const totalSongs =
        Array.isArray(playlistSongs)
            ? playlistSongs.length
            : 0;

    const isAdding =
        pendingIds.length > 0;

    // ==========================================
    // FERMETURE DU MODAL
    // ==========================================

    const handleClose = () => {
        // Ne pas fermer pendant une ecriture SQLite
        if (pendingRef.current.size > 0) {
            return;
        }

        setSearchQuery('');
        setFailedImages({});

        onClose?.();
    };

    // ==========================================
    // ACTUALISATION DU CATALOGUE
    // ==========================================

    const handleRefresh = async () => {
        if (catalogLoading || isAdding) {
            return;
        }

        setFailedImages({});

        await refreshCatalog();
    };

    // ==========================================
    // AJOUT D'UNE CHANSON
    // ==========================================

    const handleAddSong = async (song) => {
        if (
            playlistId == null ||
            !playlistAvailable ||
            song?.id == null
        ) {
            return;
        }

        const songKey = String(song.id);

        // Empêcher les doublons
        if (
            isSongInPlaylist(
                playlistId,
                song.id
            ) ||
            pendingRef.current.has(songKey)
        ) {
            return;
        }

        pendingRef.current.add(songKey);

        setPendingIds((previous) => [
            ...previous,
            songKey,
        ]);

        try {
            // Le contexte enregistre la chanson
            // et l'operation de synchronisation
            // dans SQLite.

            const result =
                await addSongToPlaylist(
                    playlistId,
                    song
                );

            if (!result?.success) {
                Alert.alert(
                    'Ajout impossible',
                    result?.message ||
                    "Impossible d'ajouter cette chanson."
                );

                return;
            }

            // L'ecriture peut avoir reussi meme
            // si le rechargement React a echoue.

            if (result.warning) {
                Alert.alert(
                    'Chanson enregistrée',
                    result.warning
                );
            }

        } catch (error) {
            console.warn(
                '[AddSongsModal] Erreur :',
                error
            );

            Alert.alert(
                'Erreur',
                error?.message ||
                "Impossible d'ajouter la chanson."
            );

        } finally {
            pendingRef.current.delete(songKey);

            setPendingIds((previous) =>
                previous.filter(
                    (id) => id !== songKey
                )
            );
        }
    };

    // ==========================================
    // AFFICHAGE D'UNE CHANSON
    // ==========================================

    const renderSong = ({ item: song }) => {
        const songKey = String(song.id);

        const alreadyAdded =
            isSongInPlaylist(
                playlistId,
                song.id
            );

        const isPending =
            pendingIds.includes(songKey);

        const disabled =
            alreadyAdded ||
            isPending ||
            !playlistAvailable;

        const coverUri =
            getCoverUri(song);

        const imageKey =
            `${songKey}-${coverUri}`;

        const hasImage =
            Boolean(coverUri) &&
            !failedImages[imageKey];

        return (
            <View style={styles.songCard}>

                {/* Pochette musicale */}

                {hasImage ? (
                    <Image
                        source={{ uri: coverUri }}
                        style={styles.songImage}
                        resizeMode="cover"
                        onError={() =>
                            setFailedImages(
                                (previous) => ({
                                    ...previous,
                                    [imageKey]: true,
                                })
                            )
                        }
                    />
                ) : (
                    <View style={styles.songPlaceholder}>
                        <Ionicons
                            name="musical-notes"
                            size={25}
                            color={colors.primary}
                        />
                    </View>
                )}

                {/* Informations */}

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

                    {alreadyAdded && (
                        <Text style={styles.addedText}>
                            Déjà dans la playlist
                        </Text>
                    )}

                    {isPending && (
                        <Text style={styles.pendingText}>
                            Ajout en cours...
                        </Text>
                    )}

                </View>

                {/* Bouton d'ajout */}

                <Pressable
                    style={({ pressed }) => [
                        styles.addButton,
                        {
                            opacity:
                                pressed
                                    ? 0.6
                                    : disabled &&
                                      !alreadyAdded &&
                                      !isPending
                                        ? 0.5
                                        : 1,
                        },
                    ]}
                    onPress={() =>
                        handleAddSong(song)
                    }
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={
                        alreadyAdded
                            ? `${song.title} déjà ajoutée`
                            : `Ajouter ${song.title}`
                    }
                    accessibilityState={{
                        disabled,
                        busy: isPending,
                    }}
                >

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
                            size={32}
                            color={colors.primary}
                        />
                    )}

                </Pressable>

            </View>
        );
    };

    // ==========================================
    // CHARGEMENT ET ETATS VIDES
    // ==========================================

    const renderEmptyState = () => {
        if (
            catalogLoading &&
            songs.length === 0
        ) {
            return (
                <LoadingState
                    count={4}
                    message="Chargement du catalogue..."
                />
            );
        }

        if (
            catalogError &&
            songs.length === 0
        ) {
            return (
                <ErrorState
                    icon="cloud-offline-outline"
                    title="Catalogue indisponible"
                    message={
                        catalogError ||
                        'Impossible de charger les chansons.'
                    }
                    buttonText="Réessayer"
                    onRetry={handleRefresh}
                    isRetrying={catalogLoading}
                />
            );
        }

        if (!catalogLoaded) {
            return (
                <LoadingState
                    count={4}
                    message="Initialisation du catalogue..."
                />
            );
        }

        if (songs.length === 0) {
            return (
                <EmptyState
                    icon="musical-notes-outline"
                    title="Catalogue vide"
                    message="Aucune chanson disponible actuellement."
                    buttonText="Actualiser"
                    onPress={handleRefresh}
                />
            );
        }

        return (
            <EmptyState
                icon="search-outline"
                title="Aucun résultat"
                message="Essayez un autre titre ou artiste."
                buttonText="Effacer la recherche"
                onPress={() => setSearchQuery('')}
            />
        );
    };

    // ==========================================
    // CONTENU PRINCIPAL
    // ==========================================

    const renderContent = () => {
        // Attendre le chargement SQLite initial

        if (
            !libraryLoaded &&
            !libraryError
        ) {
            return (
                <View style={styles.stateContainer}>
                    <LoadingState
                        count={4}
                        message="Chargement de la playlist..."
                    />
                </View>
            );
        }

        // Erreur de lecture SQLite

        if (
            libraryError &&
            !playlistAvailable
        ) {
            return (
                <View style={styles.stateContainer}>
                    <ErrorState
                        icon="alert-circle-outline"
                        title="Bibliothèque indisponible"
                        message={libraryError}
                        buttonText="Réessayer"
                        onRetry={refreshLibrary}
                        isRetrying={libraryLoading}
                    />
                </View>
            );
        }

        // Playlist supprimee ou introuvable

        if (!playlistAvailable) {
            return (
                <View style={styles.stateContainer}>
                    <EmptyState
                        icon="albums-outline"
                        title="Playlist introuvable"
                        message="Cette playlist n'est plus disponible."
                        buttonText="Fermer"
                        onPress={handleClose}
                    />
                </View>
            );
        }

        return (
            <>

                {/* Barre de recherche */}

                <View style={styles.searchContainer}>

                    <Ionicons
                        name="search-outline"
                        size={23}
                        color={colors.textSecondary}
                    />

                    <TextInput
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="Rechercher une chanson..."
                        placeholderTextColor={
                            colors.textSecondary
                        }
                        autoCapitalize="none"
                        autoCorrect={false}
                        accessibilityLabel="Rechercher une chanson"
                    />

                    {searchQuery.length > 0 && (
                        <Pressable
                            onPress={() =>
                                setSearchQuery('')
                            }
                            style={styles.clearButton}
                            accessibilityRole="button"
                            accessibilityLabel="Effacer la recherche"
                        >
                            <Ionicons
                                name="close-circle"
                                size={22}
                                color={colors.textSecondary}
                            />
                        </Pressable>
                    )}

                </View>

                {/* Compteur dynamique */}

                <Text style={styles.counter}>
                    {totalSongs}{' '}
                    {totalSongs === 1
                        ? 'chanson'
                        : 'chansons'} dans la playlist
                </Text>

                {/* Avertissement du catalogue */}

                {catalogError && songs.length > 0 && (
                    <View style={styles.warningContainer}>

                        <Ionicons
                            name="cloud-offline-outline"
                            size={22}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.warningText}>
                            Actualisation impossible.
                            Catalogue local disponible.
                        </Text>

                        <Pressable
                            onPress={handleRefresh}
                            disabled={
                                catalogLoading ||
                                isAdding
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Actualiser le catalogue"
                        >
                            <Ionicons
                                name="refresh-outline"
                                size={23}
                                color={colors.primary}
                            />
                        </Pressable>

                    </View>
                )}

                {/* Avertissement SQLite */}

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
                            onPress={refreshLibrary}
                            disabled={
                                libraryLoading ||
                                isAdding
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Actualiser la bibliothèque"
                        >
                            <Ionicons
                                name="refresh-outline"
                                size={23}
                                color={colors.primary}
                            />
                        </Pressable>

                    </View>
                )}

                {/* Nombre de resultats */}

                {songs.length > 0 && (
                    <Text style={styles.resultCount}>
                        {filteredSongs.length}{' '}
                        {filteredSongs.length === 1
                            ? 'chanson disponible'
                            : 'chansons disponibles'}
                    </Text>
                )}

                {/* Catalogue musical */}

                <FlatList
                    style={styles.list}
                    data={filteredSongs}
                    keyExtractor={(song) =>
                        String(song.id)
                    }
                    renderItem={renderSong}
                    extraData={{
                        pendingIds,
                        failedImages,
                        playlistSongs,
                    }}
                    contentContainerStyle={
                        styles.listContent
                    }
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={renderEmptyState}
                    refreshing={
                        catalogRefreshing ||
                        false
                    }
                    onRefresh={handleRefresh}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={7}
                />

            </>
        );
    };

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

                {/* En-tete */}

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
                            name="arrow-back"
                            size={26}
                            color={colors.text}
                        />
                    </Pressable>

                    <Text style={styles.headerTitle}>
                        Ajouter des chansons
                    </Text>

                </View>

                {renderContent()}

                {/* Pied de page */}

                <View style={styles.footer}>

                    <Pressable
                        style={[
                            styles.finishButton,
                            {
                                opacity:
                                    isAdding
                                        ? 0.5
                                        : 1,
                            },
                        ]}
                        onPress={handleClose}
                        disabled={isAdding}
                        accessibilityRole="button"
                        accessibilityState={{
                            disabled: isAdding,
                            busy: isAdding,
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
                                size={24}
                                color={colors.background}
                            />
                        )}

                        <Text style={styles.finishButtonText}>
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

        stateContainer: {
            flex: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
        },

        // En-tete

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 10,
            gap: 12,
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
            fontSize: 20,
            fontWeight: '600',
        },

        // Recherche

        searchContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            marginHorizontal: 20,
            marginTop: 15,
            minHeight: 52,
            gap: 10,
        },

        searchInput: {
            flex: 1,
            color: colors.text,
            fontSize: 15,
            paddingVertical: 12,
        },

        clearButton: {
            minWidth: 44,
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        // Compteurs

        counter: {
            color: colors.textSecondary,
            fontSize: 14,
            marginHorizontal: 20,
            marginTop: 20,
            marginBottom: 10,
        },

        resultCount: {
            color: colors.textSecondary,
            fontSize: 12,
            marginHorizontal: 20,
            marginBottom: 15,
        },

        // Catalogue

        list: {
            flex: 1,
        },

        listContent: {
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingBottom: 20,
        },

        // Carte chanson

        songCard: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            marginBottom: 10,
            gap: 12,
        },

        songImage: {
            width: 55,
            height: 55,
            borderRadius: 8,
        },

        songPlaceholder: {
            width: 55,
            height: 55,
            borderRadius: 8,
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
            fontSize: 16,
            fontWeight: '600',
        },

        songArtist: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 4,
        },

        addedText: {
            color: colors.primary,
            fontSize: 11,
            marginTop: 5,
        },

        pendingText: {
            color: colors.textSecondary,
            fontSize: 11,
            marginTop: 5,
        },

        addButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        // Avertissements

        warningContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            marginHorizontal: 20,
            marginBottom: 15,
            padding: 12,
            gap: 10,
        },

        warningText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 18,
        },

        // Pied de page

        footer: {
            padding: 20,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
        },

        finishButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 30,
            paddingVertical: 16,
            gap: 10,
        },

        finishButtonText: {
            color: colors.background,
            fontSize: 16,
            fontWeight: 'bold',
        },

    });