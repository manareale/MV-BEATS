import {
    useEffect,
    useState,
    useMemo,
} from 'react';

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

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import PlaylistCard from '../../components/PlaylistCard';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// Service API
import { fetchSongs } from '../../services/songs.api';

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Sécuriser les tableaux
const EMPTY_ARRAY = [];

const safeArray = (value) =>
    Array.isArray(value)
        ? value
        : EMPTY_ARRAY;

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

// Normaliser les chansons du backend
const normalizeSong = (song) => {

    const coverUri =
        song.coverUri ||
        song.cover_uri ||
        song.image ||
        song.cover_url ||
        song.image_url ||
        null;

    const artist =
        song.artist?.name ||
        song.artistName ||
        song.artist_name ||
        (
            typeof song.artist === 'string'
                ? song.artist
                : 'Artiste inconnu'
        );

    const duration = Number(song.duration);

    return {

        ...song,

        title:
            song.title ||
            'Titre inconnu',

        artist,

        artistId:
            song.artistId ??
            song.artist_id ??
            null,

        coverUri,

        image: coverUri,

        audioUrl:
            song.audioUrl ||
            song.audio_url ||
            null,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        category:
            song.category ??
            null,

        externalId:
            song.externalId ??
            song.external_id ??
            null,

        source:
            song.source ||
            'JAMENDO',

    };

};

// ==========================================
// ÉCRAN D'ACCUEIL
// ==========================================

export default function HomeScreen() {

    const router = useRouter();

    // ==========================================
    // CONTEXTES
    // ==========================================

    const { colors } = useTheme();

    const { profile } = useAuth();

    const {
        playOrToggle,
        setPlaybackQueue,
    } = usePlayer();

    const {
        playlists,
        favoriteSongs,
        totalPlaylists,
        totalFavorites,
        totalSongsInPlaylists,
        recentPlaylists,
        recentAdditions,
    } = useLibrary();

    const styles = createStyles(colors);

    // ==========================================
    // ÉTATS DU CATALOGUE MUSICAL
    // ==========================================

    const [catalogSongs, setCatalogSongs] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState(null);

    const [reloadKey, setReloadKey] =
        useState(0);

    // ==========================================
    // CHARGEMENT DU CATALOGUE RÉEL
    // ==========================================

    useEffect(() => {

        let isMounted = true;

        const loadCatalog = async () => {

            try {

                setError(null);

                // Récupérer les chansons depuis MySQL
                const data = await fetchSongs();

                if (!Array.isArray(data)) {

                    throw new Error(
                        'Format du catalogue invalide.'
                    );

                }

                if (!isMounted) {
                    return;
                }

                // Normaliser les chansons
                const normalizedSongs = data
                    .filter(
                        (song) => song?.id != null
                    )
                    .map(normalizeSong);

                // Éliminer les doublons
                const uniqueSongs = Array.from(

                    new Map(

                        normalizedSongs.map(
                            (song) => [
                                String(song.id),
                                song,
                            ]
                        )

                    ).values()

                );

                setCatalogSongs(uniqueSongs);

            } catch (err) {

                if (!isMounted) {
                    return;
                }

                console.warn(
                    'Erreur catalogue accueil :',
                    err
                );

                setError(
                    err?.message ||
                    'Impossible de charger le catalogue.'
                );

            } finally {

                if (isMounted) {

                    setLoading(false);

                    setRefreshing(false);

                }

            }

        };

        loadCatalog();

        return () => {

            isMounted = false;

        };

    }, [reloadKey]);

    // Réessayer après une erreur
    const retryLoadCatalog = () => {

        setLoading(true);

        setError(null);

        setReloadKey(
            (previous) => previous + 1
        );

    };

    // Actualiser le catalogue
    const refreshCatalog = () => {

        if (loading || refreshing) {
            return;
        }

        setRefreshing(true);

        setError(null);

        setReloadKey(
            (previous) => previous + 1
        );

    };

    // ==========================================
    // DONNÉES DE LA BIBLIOTHÈQUE
    // ==========================================

    const safePlaylists =
        safeArray(playlists);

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
                safeArray(
                    playlist?.songIds
                ).length,

            0

        );

    // ==========================================
    // PLAYLISTS RÉCENTES
    // ==========================================

    const sortedRecentPlaylists = useMemo(() => {

        // Utiliser les données du contexte
        // si elles sont disponibles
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

    // ==========================================
    // AJOUTS RÉCENTS
    // ==========================================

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

    // ==========================================
    // SÉLECTION MUSICALE
    // ==========================================

    const selectedSongs = useMemo(() => {

        return catalogSongs.slice(0, 5);

    }, [catalogSongs]);

    // ==========================================
    // ARTISTES DU CATALOGUE RÉEL
    // ==========================================

    const artists = useMemo(() => {

        const artistsMap = new Map();

        catalogSongs.forEach((song) => {

            if (
                !song.artist ||
                song.artist === 'Artiste inconnu'
            ) {
                return;
            }

            const artistKey =
                song.artistId != null

                    ? `artist-${song.artistId}`

                    : `name-${song.artist
                        .trim()
                        .toLowerCase()}`;

            if (!artistsMap.has(artistKey)) {

                artistsMap.set(artistKey, {

                    id: artistKey,

                    name: song.artist,

                    image:
                        song.artistImage ||
                        song.artist_image ||
                        null,

                    songCount: 1,

                });

            } else {

                artistsMap.get(
                    artistKey
                ).songCount += 1;

            }

        });

        return Array.from(
            artistsMap.values()
        )

            .sort(
                (a, b) =>
                    b.songCount - a.songCount
            )

            .slice(0, 10);

    }, [catalogSongs]);

    // ==========================================
    // STATISTIQUES RAPIDES
    // ==========================================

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

    // ==========================================
    // NAVIGATION ET LECTURE AUDIO
    // ==========================================

    // Ouvrir le détail d'une chanson
    const handleSongPress = (
        song,
        queue = catalogSongs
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
        queue = catalogSongs
    ) => {

        playOrToggle(
            song,
            queue
        );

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

    // File de lecture des ajouts récents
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

    // ==========================================
    // AFFICHAGE DU CATALOGUE
    // ==========================================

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

        // Erreur réseau
        if (error && catalogSongs.length === 0) {

            return (

                <ErrorState

                    icon="cloud-offline-outline"

                    title="Catalogue indisponible"

                    message="Impossible de récupérer les chansons. Vérifiez votre connexion."

                    buttonText="Réessayer"

                    onRetry={retryLoadCatalog}

                />

            );

        }

        // Catalogue vide
        if (selectedSongs.length === 0) {

            return (

                <EmptyState

                    icon="musical-notes-outline"

                    title="Aucune chanson"

                    message="Le catalogue musical est actuellement vide."

                    buttonText="Actualiser"

                    onPress={retryLoadCatalog}

                />

            );

        }

        return (

            <>

                {/* Conserver les anciennes données
                    si une actualisation échoue */}
                {error && (

                    <Pressable

                        style={styles.networkWarning}

                        onPress={refreshCatalog}

                        accessibilityRole="button"

                        accessibilityLabel="Réessayer le chargement"

                    >

                        <Ionicons

                            name="cloud-offline-outline"

                            size={22}

                            color={colors.textSecondary}

                        />

                        <Text style={styles.networkWarningText}>

                            Actualisation impossible.
                            Touchez pour réessayer.

                        </Text>

                    </Pressable>

                )}

                {selectedSongs.map((song) => (

                    <SongCard

                        key={String(song.id)}

                        song={song}

                        onPress={() =>
                            handleSongPress(
                                song,
                                catalogSongs
                            )
                        }

                        onPlay={() =>
                            handlePlaySong(
                                song,
                                catalogSongs
                            )
                        }

                    />

                ))}

            </>

        );

    };

    // ==========================================
    // INTERFACE PRINCIPALE
    // ==========================================

    return (

        <SafeAreaView

            style={styles.container}

            edges={['top', 'left', 'right']}

        >

            <ScrollView

                contentContainerStyle={
                    styles.content
                }

                showsVerticalScrollIndicator={
                    false
                }

                refreshControl={

                    <RefreshControl

                        refreshing={refreshing}

                        onRefresh={refreshCatalog}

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

                            name="musical-notes"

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

                            size={36}

                            color={colors.text}

                        />

                    </Pressable>

                </View>

                {/* ================================= */}
                {/* MESSAGE DE BIENVENUE */}
                {/* ================================= */}

                <View style={styles.welcomeContainer}>

                    <Text style={styles.welcomeTitle}>

                        Bonjour, {
                            profile?.name ||
                            'Utilisateur'
                        }

                    </Text>

                    <Text style={styles.welcomeSubtitle}>

                        Retrouvez votre univers musical.

                    </Text>

                </View>

                {/* ================================= */}
                {/* STATISTIQUES RAPIDES */}
                {/* ================================= */}

                <View style={styles.statsContainer}>

                    {stats.map((stat) => (

                        <Pressable

                            key={stat.id}

                            style={({ pressed }) => [

                                styles.statCard,

                                {
                                    opacity:
                                        pressed
                                            ? 0.7
                                            : 1,
                                },

                            ]}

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

                                size={26}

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

                {/* Statistiques détaillées */}
                <Pressable

                    style={styles.statisticsButton}

                    onPress={() =>
                        router.push('/statistiques')
                    }

                    accessibilityRole="button"

                    accessibilityLabel="Voir mes statistiques"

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

                        Vos playlists les plus récemment modifiées.

                    </Text>

                    {sortedRecentPlaylists.length > 0 ? (

                        <ScrollView

                            horizontal

                            showsHorizontalScrollIndicator={
                                false
                            }

                            contentContainerStyle={
                                styles.horizontalList
                            }

                        >

                            {sortedRecentPlaylists.map(
                                (playlist) => (

                                    <PlaylistCard

                                        key={String(
                                            playlist.id
                                        )}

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

                            message="Créez votre première playlist."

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

                        Les dernières chansons ajoutées à vos
                        favoris et à vos playlists.

                    </Text>

                    {sortedRecentAdditions.length > 0 ? (

                        sortedRecentAdditions.map(
                            (addition) => (

                                <View

                                    key={
                                        addition.id ??
                                        `${addition.type}-${addition.playlistId ?? ''}-${addition.song.id}`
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

                                        {/* Destination de l'ajout */}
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

                                            accessibilityLabel={
                                                addition.label ||
                                                'Voir la destination'
                                            }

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

                                                            : 'Ajoutée à une playlist'
                                                    )
                                                }

                                            </Text>

                                            <Ionicons

                                                name="chevron-forward"

                                                size={14}

                                                color={colors.primary}

                                            />

                                        </Pressable>

                                        {/* Date de l'ajout */}
                                        <View style={styles.dateContainer}>

                                            <Ionicons

                                                name="time-outline"

                                                size={14}

                                                color={
                                                    colors.textSecondary
                                                }

                                            />

                                            <Text style={styles.dateText}>

                                                {formatDate(
                                                    addition.addedAt
                                                )}

                                            </Text>

                                        </View>

                                    </View>

                                </View>

                            )
                        )

                    ) : (

                        <EmptyState

                            icon="time-outline"

                            title={
                                Array.isArray(recentAdditions)

                                    ? 'Aucun ajout récent'

                                    : 'Ajouts récents indisponibles'
                            }

                            message={
                                Array.isArray(recentAdditions)

                                    ? 'Ajoutez des chansons à vos favoris ou à une playlist pour les retrouver ici.'

                                    : 'Les données des ajouts récents ne sont pas encore disponibles.'
                            }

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

                    {safeFavoriteSongs.length > 0 ? (

                        safeFavoriteSongs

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

                    ) : (

                        <EmptyState

                            icon="heart-outline"

                            title="Aucun favori"

                            message="Retrouvez ici vos chansons préférées."

                            buttonText="Découvrir des chansons"

                            onPress={() =>
                                router.navigate('/explorer')
                            }

                        />

                    )}

                </View>

                {/* ================================= */}
                {/* SÉLECTION MUSICALE RÉELLE */}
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

                            showsHorizontalScrollIndicator={
                                false
                            }

                            contentContainerStyle={
                                styles.horizontalList
                            }

                        >

                            {artists.map((artist) => (

                                <ArtistCard

                                    key={artist.id}

                                    artist={artist}

                                    onPress={() =>
                                        handleArtistPress(
                                            artist
                                        )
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