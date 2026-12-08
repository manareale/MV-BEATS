import { useMemo, useState, useRef } from 'react';

import {
    View,
    Text,
    Pressable,
    ScrollView,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';
import { usePlayer } from '../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../components/SongCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';

export default function FavoritesScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    const {
        favoriteSongs,
        favoritesLoading,
        favoritesError,
        refreshFavorites,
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

    // États locaux
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isStartingPlayback, setIsStartingPlayback] = useState(false);
    const [playbackError, setPlaybackError] = useState(null);

    const refreshLock = useRef(false);
    const playbackLock = useRef(false);

    // Sécuriser les données provenant de SQLite
    const songs = Array.isArray(favoriteSongs)
        ? favoriteSongs.filter(song => song?.id != null)
        : [];

    // Le compteur correspond toujours à la liste affichée
    const totalFavorites = songs.length;

    // Retour
    const handleBack = () => {

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }

    };

    // Rafraîchir les favoris depuis SQLite
    const handleRefresh = async () => {

        if (refreshLock.current) {
            return;
        }

        refreshLock.current = true;
        setIsRefreshing(true);

        try {

            await refreshFavorites();

        } catch (error) {

            console.warn(
                'Erreur de rafraîchissement des favoris :',
                error
            );

        } finally {

            refreshLock.current = false;
            setIsRefreshing(false);

        }

    };

    // Navigation vers le détail d'une chanson
    const handleSongPress = (song) => {

        if (song?.id == null) {
            return;
        }

        setPlaybackQueue?.(songs);

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // Lecture ou pause d'une chanson
    const handlePlaySong = async (song) => {

        if (song?.id == null || playbackLock.current) {
            return;
        }

        playbackLock.current = true;
        setPlaybackError(null);

        try {

            const result = await playOrToggle(song, songs);

            if (result === false) {
                setPlaybackError(
                    'Impossible de lire cette chanson.'
                );
            }

        } catch (error) {

            console.warn('Erreur de lecture :', error);

            setPlaybackError(
                'Impossible de lire cette chanson.'
            );

        } finally {

            playbackLock.current = false;

        }

    };

    // Lancer la lecture des favoris
    const handlePlayFavorites = async () => {

        if (
            songs.length === 0 ||
            playbackLock.current
        ) {
            return;
        }

        playbackLock.current = true;

        setIsStartingPlayback(true);
        setPlaybackError(null);

        try {

            setPlaybackQueue?.(songs);

            const result = await playSong(
                songs[0],
                songs
            );

            if (result === false) {

                setPlaybackError(
                    'Impossible de lancer la lecture.'
                );

                return;
            }

            router.push('/lecteur');

        } catch (error) {

            console.warn(
                'Erreur de lecture des favoris :',
                error
            );

            setPlaybackError(
                'Impossible de lancer la lecture des favoris.'
            );

        } finally {

            playbackLock.current = false;
            setIsStartingPlayback(false);

        }

    };

    // Navigation vers Explorer
    const handleExplore = () => {

        router.navigate('/explorer');

    };

    const isPlayDisabled =
        totalFavorites === 0 ||
        isStartingPlayback ||
        favoritesLoading;

    return (
        <SafeAreaView style={styles.container}>

            {/* En-tête */}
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
                    Mes favoris
                </Text>

                <View style={styles.headerButton} />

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

                {/* Pochette des favoris */}
                <View style={styles.cover}>

                    <Ionicons
                        name="heart"
                        size={90}
                        color="#FFFFFF"
                    />

                </View>

                <Text style={styles.title}>
                    Mes favoris
                </Text>

                <Text style={styles.description}>
                    Retrouvez toutes vos chansons préférées.
                </Text>

                {/* Nombre de favoris et lecture */}
                <View style={styles.summaryRow}>

                    <Text style={styles.summaryText}>

                        {totalFavorites}{' '}

                        {totalFavorites <= 1
                            ? 'chanson'
                            : 'chansons'}

                    </Text>

                    <Pressable
                        style={[
                            styles.playButton,
                            isPlayDisabled &&
                                styles.disabledButton,
                        ]}
                        onPress={handlePlayFavorites}
                        disabled={isPlayDisabled}
                        accessibilityRole="button"
                        accessibilityLabel="Écouter mes favoris"
                        accessibilityState={{
                            disabled: isPlayDisabled,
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

                {/* Erreur de lecture */}
                {playbackError && (

                    <View style={styles.errorBanner}>

                        <Ionicons
                            name="alert-circle-outline"
                            size={22}
                            color={colors.text}
                        />

                        <Text style={styles.errorText}>
                            {playbackError}
                        </Text>

                        <Pressable
                            onPress={() => setPlaybackError(null)}
                            accessibilityRole="button"
                            accessibilityLabel="Fermer le message"
                        >

                            <Ionicons
                                name="close"
                                size={22}
                                color={colors.text}
                            />

                        </Pressable>

                    </View>

                )}

                {/* Liste des chansons favorites */}
                <View style={styles.songList}>

                    {favoritesLoading &&
                    songs.length === 0 ? (

                        <LoadingState
                            count={4}
                            message="Chargement des favoris..."
                        />

                    ) : favoritesError &&
                        songs.length === 0 ? (

                        <ErrorState
                            icon="alert-circle-outline"
                            title="Impossible de charger les favoris"
                            message={
                                typeof favoritesError === 'string'
                                    ? favoritesError
                                    : 'Une erreur est survenue.'
                            }
                            buttonText="Réessayer"
                            onRetry={handleRefresh}
                            isRetrying={isRefreshing}
                        />

                    ) : songs.length > 0 ? (

                        <>

                            {/* Conserver les données locales
                                si le rafraîchissement échoue */}
                            {favoritesError && (

                                <View style={styles.errorBanner}>

                                    <Ionicons
                                        name="alert-circle-outline"
                                        size={22}
                                        color={colors.text}
                                    />

                                    <Text style={styles.errorText}>
                                        Impossible d'actualiser les favoris.
                                    </Text>

                                    <Pressable
                                        onPress={handleRefresh}
                                        disabled={isRefreshing}
                                        accessibilityRole="button"
                                        accessibilityLabel="Réessayer"
                                    >

                                        <Ionicons
                                            name="refresh"
                                            size={22}
                                            color={colors.primary}
                                        />

                                    </Pressable>

                                </View>

                            )}

                            {songs.map((song) => (

                                <SongCard
                                    key={String(song.id)}
                                    song={song}
                                    onPress={() =>
                                        handleSongPress(song)
                                    }
                                    onPlay={() =>
                                        handlePlaySong(song)
                                    }
                                />

                            ))}

                        </>

                    ) : (

                        <EmptyState
                            icon="heart-outline"
                            title="Aucun favori"
                            message="Appuyez sur le cœur d'une chanson pour l'ajouter à vos favoris."
                            buttonText="Explorer la musique"
                            onPress={handleExplore}
                        />

                    )}

                </View>

            </ScrollView>

        </SafeAreaView>
    );
}

// Styles dynamiques selon le thème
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

        // Contenu
        content: {
            padding: 20,
            paddingBottom: 35,
        },

        // Pochette des favoris
        cover: {
            width: '65%',
            maxWidth: 250,
            aspectRatio: 1,
            backgroundColor: '#6339B8',
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginBottom: 25,
        },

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

        // Résumé des favoris
        summaryRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 20,
            paddingBottom: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },

        summaryText: {
            color: colors.textSecondary,
            fontSize: 14,
        },

        // Bouton de lecture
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

        // Liste des chansons
        songList: {
            marginTop: 20,
        },

        // Messages d'erreur
        errorBanner: {
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            gap: 10,
            marginTop: 15,
            marginBottom: 10,
        },

        errorText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

    });