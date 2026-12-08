import { useMemo } from 'react';

import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    Alert,
    RefreshControl,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useLibrary } from '../../contexts/LibraryContext';

// Composants
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import PlaylistCard from '../../components/PlaylistCard';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

const EMPTY_ARRAY = [];

const safeArray = (value) =>
    Array.isArray(value) ? value : EMPTY_ARRAY;

// Convertir une date en timestamp
const getTimestamp = (value) => {
    if (!value) {
        return 0;
    }

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
};

// Formater une date
const formatDate = (value) => {
    if (!value) {
        return 'Date inconnue';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Date inconnue';
    }

    const formattedDate = date.toLocaleDateString(
        'fr-CA',
        {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }
    );

    const formattedTime = date.toLocaleTimeString(
        'fr-CA',
        {
            hour: '2-digit',
            minute: '2-digit',
        }
    );

    return `${formattedDate} à ${formattedTime}`;
};

// ==========================================
// ÉCRAN D'ACCUEIL
// ==========================================

export default function HomeScreen() {

    const router = useRouter();

    // ======================================
    // CONTEXTES
    // ======================================

    const { colors } = useTheme();

    const { profile } = useAuth();

    const {
        playOrToggle,
        setPlaybackQueue,
    } = usePlayer();

    const {
        // Bibliothèque personnelle
        playlists,
        favoriteSongs,
        totalPlaylists,
        totalFavorites,
        totalSongsInPlaylists,
        recentPlaylists,
        recentAdditions,

        // États des favoris
        favoritesLoading,
        favoritesError,
        refreshFavorites,

        // Catalogue musical partagé
        catalogSongs,
        catalogLoading,
        catalogLoaded,
        catalogRefreshing,
        catalogError,
        catalogArtists,
        refreshCatalog,
    } = useLibrary();

    const styles = createStyles(colors);

    // ======================================
    // ÉTATS DU CATALOGUE
    // ======================================

    const loading =
        !catalogLoaded && !catalogError;

    const refreshing = catalogRefreshing;

    const error = catalogError;

    const safeCatalog = safeArray(catalogSongs);

    // ======================================
    // DONNÉES DE LA BIBLIOTHÈQUE
    // ======================================

    const safePlaylists = safeArray(playlists);

    const safeFavoriteSongs =
        safeArray(favoriteSongs);

    // Nombre total de playlists
    const playlistCount =
        totalPlaylists ??
        safePlaylists.length;

    // Nombre total de favoris
    const favoriteCount =
        totalFavorites ??
        safeFavoriteSongs.length;

    // Nombre total de chansons dans les playlists
    const playlistSongCount =
        totalSongsInPlaylists ??
        safePlaylists.reduce(
            (total, playlist) =>
                total +
                safeArray(playlist?.songIds).length,
            0
        );

    // ======================================
    // PLAYLISTS RÉCENTES
    // ======================================

    const sortedRecentPlaylists = useMemo(() => {

        const source =
            Array.isArray(recentPlaylists)
                ? recentPlaylists
                : safePlaylists;

        return [...source]
            .filter(
                (playlist) => playlist?.id != null
            )
            .sort((a, b) => {

                const dateA = getTimestamp(
                    a.updatedAt ||
                    a.updated_at ||
                    a.createdAt ||
                    a.created_at
                );

                const dateB = getTimestamp(
                    b.updatedAt ||
                    b.updated_at ||
                    b.createdAt ||
                    b.created_at
                );

                return dateB - dateA;
            })
            .slice(0, 5);

    }, [
        recentPlaylists,
        safePlaylists,
    ]);

    // ======================================
    // AJOUTS RÉCENTS
    // ======================================

    const sortedRecentAdditions = useMemo(() => {

        return [...safeArray(recentAdditions)]
            .filter(
                (addition) =>
                    addition?.song?.id != null
            )
            .sort(
                (a, b) =>
                    getTimestamp(b.addedAt) -
                    getTimestamp(a.addedAt)
            )
            .slice(0, 5);

    }, [recentAdditions]);

    // ======================================
    // SÉLECTION MUSICALE
    // ======================================

    const selectedSongs = useMemo(() => {

        return safeCatalog.slice(0, 5);

    }, [safeCatalog]);

    // ======================================
    // ARTISTES DU CATALOGUE
    // ======================================

    const artists = useMemo(() => {

        return safeArray(catalogArtists)
            .slice(0, 10);

    }, [catalogArtists]);

    // ======================================
    // STATISTIQUES RAPIDES
    // ======================================

    const stats = [
        {
            id: 'playlists',
            label: 'Playlists',
            value: playlistCount,
            icon: 'list-outline',
            route: '/playlists',
        },
        {
            id: 'favorites',
            label: 'Favoris',
            value: favoriteCount,
            icon: 'heart-outline',
            route: '/favoris',
        },
        {
            id: 'songs',
            label: 'Chansons',
            value: playlistSongCount,
            icon: 'musical-notes-outline',
            route: '/statistiques',
        },
    ];

    // ======================================
    // ACTUALISATION
    // ======================================

    const retryLoadCatalog = () => {
        refreshCatalog();
    };

    const handleRefresh = () => {
        refreshCatalog();
        refreshFavorites();
    };

    // ======================================
    // NAVIGATION ET LECTURE AUDIO
    // ======================================

    // Ouvrir le détail d'une chanson
    const handleSongPress = (
        song,
        queue = safeCatalog
    ) => {

        if (song?.id == null) {
            return;
        }

        // Préparer la file de lecture
        setPlaybackQueue?.(queue);

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });
    };

    // Lancer ou mettre en pause une chanson
    const handlePlaySong = (
        song,
        queue = safeCatalog
    ) => {

        if (!song || song.id == null) {
            return;
        }

        playOrToggle(song, queue);
    };

    // Ouvrir une playlist
    const handlePlaylistPress = (playlist) => {

        if (playlist?.id == null) {
            return;
        }

        router.push({
            pathname: '/playlist/[id]',
            params: {
                id: String(playlist.id),
            },
        });
    };

    // Afficher les informations d'un artiste
    const handleArtistPress = (artist) => {

        Alert.alert(
            artist.name,

            `${artist.songCount} chanson(s) dans le catalogue.`,

            [
                {
                    text: 'Fermer',
                    style: 'cancel',
                },
                {
                    text: 'Explorer',
                    onPress: () =>
                        router.navigate('/explorer'),
                },
            ]
        );
    };

    // Ouvrir la destination d'un ajout récent
    const handleAdditionPress = (addition) => {

        if (addition.type === 'favorite') {

            router.push('/favoris');

            return;
        }

        if (addition.playlistId != null) {

            router.push({
                pathname: '/playlist/[id]',
                params: {
                    id: String(
                        addition.playlistId
                    ),
                },
            });
        }
    };

    // ======================================
    // FILE DE LECTURE DES AJOUTS RÉCENTS
    // ======================================

    const recentSongsQueue = useMemo(() => {

        return Array.from(
            new Map(
                sortedRecentAdditions.map(
                    (addition) => [
                        String(addition.song.id),
                        addition.song,
                    ]
                )
            ).values()
        );

    }, [sortedRecentAdditions]);

    // ======================================
    // AFFICHAGE DU CATALOGUE
    // ======================================

    const renderCatalog = () => {

        // Chargement initial
        if (loading) {

            return (
                <LoadingState
                    count={3}
                    message="Chargement de la sélection musicale..."
                />
            );
        }

        // Erreur sans données disponibles
        if (error && safeCatalog.length === 0) {

            return (
                <ErrorState
                    icon="cloud-offline-outline"
                    title="Catalogue indisponible"
                    message={
                        error ||
                        'Impossible de récupérer les chansons.'
                    }
                    buttonText="Réessayer"
                    onRetry={retryLoadCatalog}
                    isRetrying={catalogLoading}
                />
            );
        }

        // Catalogue vide
        if (safeCatalog.length === 0) {

            return (
                <EmptyState
                    icon="musical-notes-outline"
                    title="Aucune chanson disponible"
                    message="Le catalogue musical est actuellement vide."
                    buttonText="Actualiser"
                    onPress={refreshCatalog}
                />
            );
        }

        // Catalogue disponible
        return (
            <>

                {/* Conserver les données après une erreur */}
                {error && (
                    <Pressable
                        style={styles.networkWarning}
                        onPress={refreshCatalog}
                        accessibilityRole="button"
                        accessibilityLabel="Actualiser le catalogue"
                    >

                        <Ionicons
                            name="cloud-offline-outline"
                            size={24}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.networkWarningText}>
                            Impossible d’actualiser le catalogue.
                            Les dernières chansons chargées restent disponibles.
                        </Text>

                        <Ionicons
                            name="refresh-outline"
                            size={20}
                            color={colors.primary}
                        />

                    </Pressable>
                )}

                {selectedSongs.map((song) => (

                    <SongCard
                        key={String(song.id)}
                        song={song}

                        onPress={() =>
                            handleSongPress(
                                song,
                                safeCatalog
                            )
                        }

                        onPlay={() =>
                            handlePlaySong(
                                song,
                                safeCatalog
                            )
                        }
                    />

                ))}

            </>
        );
    };

    // ======================================
    // AFFICHAGE DES FAVORIS
    // ======================================

    const renderFavorites = () => {

        // Chargement initial des favoris
        if (
            favoritesLoading &&
            safeFavoriteSongs.length === 0
        ) {
            return (
                <LoadingState
                    count={2}
                    message="Chargement de vos favoris..."
                />
            );
        }

        // Erreur de chargement
        if (
            favoritesError &&
            safeFavoriteSongs.length === 0
        ) {
            return (
                <ErrorState
                    icon="heart-dislike-outline"
                    title="Favoris indisponibles"
                    message={favoritesError}
                    buttonText="Réessayer"
                    onRetry={refreshFavorites}
                    isRetrying={favoritesLoading}
                />
            );
        }

        // Aucun favori
        if (safeFavoriteSongs.length === 0) {

            return (
                <EmptyState
                    icon="heart-outline"
                    title="Aucun favori"
                    message="Retrouvez ici vos chansons préférées."
                    buttonText="Découvrir des chansons"
                    onPress={() =>
                        router.navigate('/explorer')
                    }
                />
            );
        }

        // Favoris disponibles
        return (
            <>

                {favoritesError && (
                    <Pressable
                        style={styles.networkWarning}
                        onPress={refreshFavorites}
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="cloud-offline-outline"
                            size={22}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.networkWarningText}>
                            Impossible d’actualiser vos favoris.
                            Appuyez pour réessayer.
                        </Text>

                    </Pressable>
                )}

                {safeFavoriteSongs
                    .slice(0, 3)
                    .map((song) => (

                        <SongCard
                            key={String(song.id)}
                            song={song}

                            onPress={() =>
                                handleSongPress(
                                    song,
                                    safeFavoriteSongs
                                )
                            }

                            onPlay={() =>
                                handlePlaySong(
                                    song,
                                    safeFavoriteSongs
                                )
                            }
                        />

                    ))
                }

            </>
        );
    };

    // ======================================
    // AFFICHAGE PRINCIPAL
    // ======================================

    return (

        <SafeAreaView style={styles.container}>

            <ScrollView

                contentContainerStyle={styles.content}

                showsVerticalScrollIndicator={false}

                refreshControl={
                    <RefreshControl
                        refreshing={
                            refreshing ||
                            (
                                catalogLoading &&
                                catalogLoaded
                            )
                        }
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                        progressBackgroundColor={
                            colors.surface
                        }
                    />
                }

            >

                {/* ================================= */}
                {/* EN-TÊTE */}
                {/* ================================= */}

                <View style={styles.header}>

                    <View style={styles.logoContainer}>

                        <Ionicons
                            name="headset"
                            size={30}
                            color={colors.primary}
                        />

                        <Text style={styles.logo}>
                            MV Beats
                        </Text>

                    </View>

                    <Pressable
                        style={styles.profileButton}
                        onPress={() =>
                            router.navigate('/profil')
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Ouvrir mon profil"
                    >

                        <Ionicons
                            name="person-circle-outline"
                            size={34}
                            color={colors.primary}
                        />

                    </Pressable>

                </View>

                {/* ================================= */}
                {/* MESSAGE DE BIENVENUE */}
                {/* ================================= */}

                <View style={styles.welcomeContainer}>

                    <Text style={styles.welcomeTitle}>

                        Bonjour, {profile?.name || 'Mélomane'} !

                    </Text>

                    <Text style={styles.welcomeSubtitle}>

                        Retrouvez votre univers musical.

                    </Text>

                </View>

                {/* ================================= */}
                {/* STATISTIQUES PERSONNELLES */}
                {/* ================================= */}

                <View>

                    <SectionHeader
                        title="Ma bibliothèque"
                    />

                    <View style={styles.statsContainer}>

                        {stats.map((stat) => (

                            <Pressable

                                key={stat.id}

                                style={styles.statCard}

                                onPress={() =>
                                    router.push(stat.route)
                                }

                                accessibilityRole="button"

                                accessibilityLabel={
                                    `${stat.label} : ${stat.value}`
                                }

                            >

                                <Ionicons
                                    name={stat.icon}
                                    size={25}
                                    color={colors.primary}
                                />

                                <Text style={styles.statValue}>
                                    {stat.value}
                                </Text>

                                <Text style={styles.statLabel}>
                                    {stat.label}
                                </Text>

                            </Pressable>

                        ))}

                    </View>

                    <Text style={styles.statsDescription}>

                        Le nombre de chansons correspond au total
                        des chansons présentes dans vos playlists.

                    </Text>

                    <Pressable

                        style={styles.statisticsButton}

                        onPress={() =>
                            router.push('/statistiques')
                        }

                        accessibilityRole="button"

                    >

                        <Ionicons
                            name="stats-chart-outline"
                            size={23}
                            color={colors.primary}
                        />

                        <Text style={styles.statisticsButtonText}>

                            Voir mes statistiques

                        </Text>

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color={colors.textSecondary}
                        />

                    </Pressable>

                </View>

                {/* ================================= */}
                {/* PLAYLISTS RÉCENTES */}
                {/* ================================= */}

                <View style={styles.section}>

                    <SectionHeader

                        title="Playlists récentes"

                        onSeeAll={() =>
                            router.push('/playlists')
                        }

                    />

                    <Text style={styles.sectionDescription}>

                        Retrouvez vos playlists récemment modifiées.

                    </Text>

                    {sortedRecentPlaylists.length > 0 ? (

                        <ScrollView

                            horizontal

                            showsHorizontalScrollIndicator={false}

                            contentContainerStyle={
                                styles.horizontalList
                            }

                        >

                            {sortedRecentPlaylists.map(
                                (playlist) => (

                                    <PlaylistCard

                                        key={String(playlist.id)}

                                        playlist={playlist}

                                        onPress={() =>
                                            handlePlaylistPress(
                                                playlist
                                            )
                                        }

                                    />

                                )
                            )}

                        </ScrollView>

                    ) : (

                        <EmptyState

                            icon="list-outline"

                            title="Aucune playlist"

                            message="Créez votre première playlist pour organiser vos chansons préférées."

                            buttonText="Créer une playlist"

                            onPress={() =>
                                router.push('/creer-playlist')
                            }

                        />

                    )}

                </View>

                {/* ================================= */}
                {/* AJOUTS RÉCENTS */}
                {/* ================================= */}

                <View style={styles.section}>

                    <SectionHeader
                        title="Ajouts récents"
                    />

                    <Text style={styles.sectionDescription}>

                        Vos dernières chansons ajoutées aux favoris
                        ou à vos playlists.

                    </Text>

                    {sortedRecentAdditions.length > 0 ? (

                        sortedRecentAdditions.map(
                            (addition, index) => (

                                <View

                                    key={
                                        addition.id ||
                                        `${addition.type}-${addition.song.id}-${index}`
                                    }

                                    style={styles.additionCard}

                                >

                                    <SongCard

                                        song={addition.song}

                                        onPress={() =>
                                            handleSongPress(
                                                addition.song,
                                                recentSongsQueue
                                            )
                                        }

                                        onPlay={() =>
                                            handlePlaySong(
                                                addition.song,
                                                recentSongsQueue
                                            )
                                        }

                                    />

                                    <View style={styles.additionFooter}>

                                        <Pressable

                                            style={
                                                styles.additionTypeContainer
                                            }

                                            onPress={() =>
                                                handleAdditionPress(
                                                    addition
                                                )
                                            }

                                            accessibilityRole="button"

                                        >

                                            <Ionicons

                                                name={
                                                    addition.type === 'favorite'
                                                        ? 'heart'
                                                        : 'list-outline'
                                                }

                                                size={16}

                                                color={colors.primary}

                                            />

                                            <Text

                                                style={styles.additionLabel}

                                                numberOfLines={1}

                                            >

                                                {
                                                    addition.label ||
                                                    (
                                                        addition.type === 'favorite'
                                                            ? 'Ajoutée aux favoris'
                                                            : `Ajoutée à ${addition.playlistName || 'une playlist'}`
                                                    )
                                                }

                                            </Text>

                                            <Ionicons
                                                name="chevron-forward"
                                                size={15}
                                                color={colors.textSecondary}
                                            />

                                        </Pressable>

                                        <View style={styles.dateContainer}>

                                            <Ionicons
                                                name="time-outline"
                                                size={14}
                                                color={colors.textSecondary}
                                            />

                                            <Text style={styles.dateText}>

                                                {
                                                    formatDate(
                                                        addition.addedAt
                                                    )
                                                }

                                            </Text>

                                        </View>

                                    </View>

                                </View>

                            )
                        )

                    ) : (

                        <EmptyState

                            icon="time-outline"

                            title="Aucun ajout récent"

                            message="Ajoutez des chansons à vos favoris ou à une playlist pour les retrouver ici."

                            buttonText="Explorer les chansons"

                            onPress={() =>
                                router.navigate('/explorer')
                            }

                        />

                    )}

                </View>

                {/* ================================= */}
                {/* MES FAVORIS */}
                {/* ================================= */}

                <View style={styles.section}>

                    <SectionHeader

                        title="Mes favoris"

                        onSeeAll={() =>
                            router.push('/favoris')
                        }

                    />

                    {renderFavorites()}

                </View>

                {/* ================================= */}
                {/* SÉLECTION MUSICALE */}
                {/* ================================= */}

                <View style={styles.section}>

                    <SectionHeader

                        title="Sélection musicale"

                        onSeeAll={() =>
                            router.navigate('/explorer')
                        }

                    />

                    {renderCatalog()}

                </View>

                {/* ================================= */}
                {/* ARTISTES DU CATALOGUE */}
                {/* ================================= */}

                {artists.length > 0 && (

                    <View style={styles.section}>

                        <SectionHeader
                            title="Artistes à découvrir"
                        />

                        <ScrollView

                            horizontal

                            showsHorizontalScrollIndicator={false}

                            contentContainerStyle={
                                styles.horizontalList
                            }

                        >

                            {artists.map((artist) => (

                                <ArtistCard

                                    key={String(artist.id)}

                                    artist={artist}

                                    onPress={() =>
                                        handleArtistPress(artist)
                                    }

                                />

                            ))}

                        </ScrollView>

                    </View>

                )}

            </ScrollView>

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

        content: {
            padding: 20,
            paddingBottom: 30,
        },

        // ======================================
        // EN-TÊTE
        // ======================================

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 25,
        },

        logoContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
        },

        logo: {
            color: colors.primary,
            fontSize: 27,
            fontWeight: 'bold',
        },

        profileButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        // ======================================
        // BIENVENUE
        // ======================================

        welcomeContainer: {
            marginBottom: 25,
        },

        welcomeTitle: {
            color: colors.text,
            fontSize: 27,
            fontWeight: 'bold',
        },

        welcomeSubtitle: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 8,
        },

        // ======================================
        // STATISTIQUES
        // ======================================

        statsContainer: {
            flexDirection: 'row',
            gap: 10,
        },

        statCard: {
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: 18,
            paddingHorizontal: 5,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
        },

        statValue: {
            color: colors.text,
            fontSize: 26,
            fontWeight: 'bold',
        },

        statLabel: {
            color: colors.textSecondary,
            fontSize: 12,
            textAlign: 'center',
        },

        statsDescription: {
            color: colors.textSecondary,
            fontSize: 11,
            lineHeight: 17,
            marginTop: 10,
        },

        statisticsButton: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 15,
            gap: 12,
            marginTop: 15,
        },

        statisticsButtonText: {
            flex: 1,
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },

        // ======================================
        // SECTIONS
        // ======================================

        section: {
            marginTop: 30,
        },

        sectionDescription: {
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 20,
            marginBottom: 15,
        },

        horizontalList: {
            gap: 12,
            paddingRight: 10,
        },

        // ======================================
        // AJOUTS RÉCENTS
        // ======================================

        additionCard: {
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 12,
            overflow: 'hidden',
        },

        additionFooter: {
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 10,
            gap: 7,
        },

        additionTypeContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 30,
        },

        additionLabel: {
            flex: 1,
            color: colors.primary,
            fontSize: 12,
            fontWeight: '600',
        },

        dateContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },

        dateText: {
            color: colors.textSecondary,
            fontSize: 11,
        },

        // ======================================
        // AVERTISSEMENT RÉSEAU
        // ======================================

        networkWarning: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            padding: 12,
            marginBottom: 12,
            gap: 10,
        },

        networkWarningText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

    });