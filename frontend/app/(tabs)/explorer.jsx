import {
    useEffect,
    useState,
    useMemo,
} from 'react';

import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    FlatList,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import CategoryChip from '../../components/CategoryChip';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

// Service API
import { fetchSongs } from '../../services/songs.api';

// ==========================================
// CATÉGORIES MUSICALES
// ==========================================

const CATEGORIES = [
    {
        id: 'hiphop',
        slug: 'hiphop',
        name: 'Hip-Hop',
        color: '#BA5D07',
    },
    {
        id: 'pop',
        slug: 'pop',
        name: 'Pop',
        color: '#E13300',
    },
    {
        id: 'rock',
        slug: 'rock',
        name: 'Rock',
        color: '#8D67AB',
    },
    {
        id: 'jazz',
        slug: 'jazz',
        name: 'Jazz',
        color: '#B49BC8',
    },
    {
        id: 'electronic',
        slug: 'electronic',
        name: 'Électronique',
        color: '#477D95',
    },
    {
        id: 'ambient',
        slug: 'ambient',
        name: 'Ambient',
        color: '#148A08',
    },
    {
        id: 'classical',
        slug: 'classical',
        name: 'Classique',
        color: '#1E3264',
    },
    {
        id: 'reggae',
        slug: 'reggae',
        name: 'Reggae',
        color: '#E8115B',
    },
];

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Normaliser le texte pour faciliter la recherche
const normalizeText = (value) => {

    return String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

};

// Récupérer l'identifiant d'une catégorie
const getCategoryKey = (category) => {

    if (!category) {
        return '';
    }

    const value =
        typeof category === 'object'
            ? category.slug ??
              category.id ??
              category.name
            : category;

    return normalizeText(value);

};

// Normaliser les chansons provenant du backend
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

    const album =
        song.album?.name ||
        song.album_name ||
        (
            typeof song.album === 'string'
                ? song.album
                : 'Album inconnu'
        );

    const duration = Number(song.duration);

    return {

        // Conserver les propriétés originales
        ...song,

        title:
            song.title ||
            'Titre inconnu',

        artist,

        album,

        artistId:
            song.artistId ??
            song.artist_id ??
            null,

        // Compatibilité avec les composants existants
        image: coverUri,

        coverUri,

        audioUrl:
            song.audioUrl ||
            song.audio_url ||
            null,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        // Catégorie réelle provenant de MySQL
        category:
            getCategoryKey(song.category) ||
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
// ÉCRAN EXPLORER
// ==========================================

export default function ExplorerScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    const {
        playOrToggle,
        setPlaybackQueue,
    } = usePlayer();

    const styles = createStyles(colors);

    // ==========================================
    // ÉTATS DU CATALOGUE
    // ==========================================

    const [songs, setSongs] = useState([]);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);

    // ==========================================
    // RECHERCHE ET FILTRES
    // ==========================================

    const [searchQuery, setSearchQuery] =
        useState('');

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    // ==========================================
    // CHARGEMENT DU CATALOGUE RÉEL
    // ==========================================

    useEffect(() => {

        let isMounted = true;

        const loadSongs = async () => {

            try {

                setError(null);

                // Charger toutes les chansons
                // depuis le backend
                const data = await fetchSongs();

                if (!Array.isArray(data)) {

                    throw new Error(
                        'Format du catalogue musical invalide.'
                    );

                }

                if (!isMounted) {
                    return;
                }

                // Normaliser les données
                const normalizedSongs = data
                    .filter(
                        (song) => song?.id != null
                    )
                    .map(normalizeSong);

                // Supprimer les doublons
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

                setSongs(uniqueSongs);

            } catch (err) {

                if (!isMounted) {
                    return;
                }

                console.warn(
                    'Erreur chargement catalogue :',
                    err
                );

                setError(
                    err?.message ||
                    'Impossible de charger les chansons.'
                );

            } finally {

                if (isMounted) {

                    setLoading(false);
                    setRefreshing(false);

                }

            }

        };

        loadSongs();

        return () => {

            isMounted = false;

        };

    }, [reloadKey]);

    // Réessayer après une erreur
    const retryLoadSongs = () => {

        setLoading(true);
        setError(null);

        setReloadKey(
            (previous) => previous + 1
        );

    };

    // Actualiser en tirant la liste vers le bas
    const refreshSongs = () => {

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
    // ARTISTES DU CATALOGUE RÉEL
    // ==========================================

    const artists = useMemo(() => {

        const artistsMap = new Map();

        songs.forEach((song) => {

            if (
                !song.artist ||
                song.artist === 'Artiste inconnu'
            ) {
                return;
            }

            // Utiliser l'identifiant MySQL
            // lorsqu'il est disponible
            const artistKey =
                song.artistId != null
                    ? `artist-${song.artistId}`
                    : `name-${normalizeText(song.artist)}`;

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

    }, [songs]);

    // ==========================================
    // FILTRAGE DES CHANSONS
    // ==========================================

    const normalizedQuery =
        normalizeText(searchQuery);

    const filteredSongs = useMemo(() => {

        return songs.filter((song) => {

            const title =
                normalizeText(song.title);

            const artist =
                normalizeText(song.artist);

            // Recherche par titre ou artiste
            const matchesSearch =
                title.includes(normalizedQuery) ||
                artist.includes(normalizedQuery);

            // Filtrage strict par catégorie
            const matchesCategory =
                selectedCategory === null ||
                song.category === selectedCategory;

            return (
                matchesSearch &&
                matchesCategory
            );

        });

    }, [
        songs,
        normalizedQuery,
        selectedCategory,
    ]);

    const isFiltering =
        normalizedQuery !== '' ||
        selectedCategory !== null;

    const activeCategory = CATEGORIES.find(
        (category) =>
            getCategoryKey(category) ===
            selectedCategory
    );

    // ==========================================
    // GESTION DES ACTIONS
    // ==========================================

    // Sélectionner ou désélectionner une catégorie
    const handleCategoryPress = (category) => {

        const categoryKey =
            getCategoryKey(category);

        if (!categoryKey) {
            return;
        }

        setSelectedCategory(
            (previous) =>
                previous === categoryKey
                    ? null
                    : categoryKey
        );

    };

    // Rechercher les chansons d'un artiste
    const handleArtistPress = (artist) => {

        setSearchQuery(artist.name);

        setSelectedCategory(null);

    };

    // Réinitialiser les filtres
    const resetFilters = () => {

        setSearchQuery('');

        setSelectedCategory(null);

    };

    // Navigation vers le détail d'une chanson
    const handleSongPress = (song) => {

        // Préparer la file de lecture
        setPlaybackQueue(filteredSongs);

        router.push({

            pathname: '/chanson/[id]',

            params: {
                id: String(song.id),
            },

        });

    };

    // Lecture ou pause avec la file de lecture
    const handlePlaySong = (song) => {

        playOrToggle(
            song,
            filteredSongs
        );

    };

    // ==========================================
    // EN-TÊTE DU CATALOGUE
    // ==========================================

    const renderHeader = () => (

        <View>

            {/* En-tête */}
            <Text style={styles.title}>

                Explorer

            </Text>

            <Text style={styles.subtitle}>

                Découvrez votre prochaine chanson préférée.

            </Text>

            {/* Barre de recherche */}
            <View style={styles.searchContainer}>

                <Ionicons
                    name="search-outline"
                    size={23}
                    color={colors.textSecondary}
                />

                <TextInput

                    style={styles.searchInput}

                    placeholder="Chanson ou artiste..."

                    placeholderTextColor={
                        colors.textSecondary
                    }

                    value={searchQuery}

                    onChangeText={setSearchQuery}

                    autoCorrect={false}

                    returnKeyType="search"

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

            {/* Catégorie active */}
            {activeCategory && (

                <View style={styles.activeFilter}>

                    <Text style={styles.activeFilterText}>

                        {activeCategory.name}

                    </Text>

                    <Pressable

                        onPress={() =>
                            setSelectedCategory(null)
                        }

                        accessibilityRole="button"

                        accessibilityLabel="Retirer le filtre"

                    >

                        <Ionicons
                            name="close"
                            size={20}
                            color={colors.primary}
                        />

                    </Pressable>

                </View>

            )}

            {/* Catégories et artistes */}
            {!isFiltering && !loading && !error && (

                <>

                    {/* Catégories musicales */}
                    <View style={styles.section}>

                        <SectionHeader
                            title="Catégories"
                        />

                        <View style={styles.categoriesContainer}>

                            {CATEGORIES.map(
                                (category) => (

                                    <CategoryChip

                                        key={category.id}

                                        category={category}

                                        onPress={() =>
                                            handleCategoryPress(
                                                category
                                            )
                                        }

                                    />

                                )
                            )}

                        </View>

                    </View>

                    {/* Artistes du catalogue réel */}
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

                </>

            )}

            {/* Titre de la liste */}
            <View style={styles.section}>

                <SectionHeader

                    title={
                        activeCategory
                            ? `Catégorie : ${activeCategory.name}`
                            : isFiltering
                                ? 'Résultats de recherche'
                                : 'Toutes les chansons'
                    }

                />

                {!loading && !error && (

                    <Text style={styles.resultCount}>

                        {filteredSongs.length}{' '}

                        {filteredSongs.length <= 1
                            ? 'chanson'
                            : 'chansons'}

                    </Text>

                )}

            </View>

        </View>

    );

    // ==========================================
    // CHARGEMENT, ERREUR OU LISTE VIDE
    // ==========================================

    const renderEmptyState = () => {

        // Chargement du catalogue
        if (loading) {

            return (

                <LoadingState
                    count={5}
                    message="Chargement des chansons..."
                />

            );

        }

        // Erreur de communication avec le backend
        if (error) {

            return (

                <ErrorState

                    icon="cloud-offline-outline"

                    title="Erreur de chargement"

                    message="Impossible de récupérer le catalogue musical. Vérifiez votre connexion et réessayez."

                    buttonText="Réessayer"

                    onRetry={retryLoadSongs}

                />

            );

        }

        // Aucun résultat
        return (

            <EmptyState

                icon={
                    isFiltering
                        ? 'search-outline'
                        : 'musical-notes-outline'
                }

                title={
                    isFiltering
                        ? 'Aucun résultat'
                        : 'Aucune chanson'
                }

                message={
                    isFiltering
                        ? 'Essayez une autre recherche ou retirez les filtres.'
                        : 'Aucune chanson disponible pour le moment.'
                }

                buttonText={
                    isFiltering
                        ? 'Réinitialiser les filtres'
                        : 'Actualiser'
                }

                onPress={
                    isFiltering
                        ? resetFilters
                        : retryLoadSongs
                }

            />

        );

    };

    // ==========================================
    // AFFICHAGE PRINCIPAL
    // ==========================================

    return (

        <SafeAreaView

            style={styles.container}

            edges={['top', 'left', 'right']}

        >

            <FlatList

                data={
                    loading || error
                        ? []
                        : filteredSongs
                }

                keyExtractor={(song) =>
                    String(song.id)
                }

                renderItem={({ item }) => (

                    <SongCard

                        song={item}

                        onPress={handleSongPress}

                        onPlay={handlePlaySong}

                    />

                )}

                ListHeaderComponent={renderHeader()}

                ListEmptyComponent={renderEmptyState}

                contentContainerStyle={styles.content}

                showsVerticalScrollIndicator={false}

                keyboardShouldPersistTaps="handled"

                refreshing={refreshing}

                onRefresh={refreshSongs}

                initialNumToRender={10}

                maxToRenderPerBatch={10}

                windowSize={7}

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

        content: {
            padding: 20,
            paddingBottom: 30,
        },

        // En-tête
        title: {
            color: colors.text,
            fontSize: 28,
            fontWeight: 'bold',
        },

        subtitle: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 8,
            marginBottom: 20,
        },

        // Barre de recherche
        searchContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 15,
            minHeight: 52,
            gap: 10,
            borderWidth: 1,
            borderColor: colors.border,
        },

        searchInput: {
            flex: 1,
            color: colors.text,
            fontSize: 16,
            paddingVertical: 12,
        },

        clearButton: {
            padding: 5,
        },

        // Filtre actif
        activeFilter: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 20,
            paddingHorizontal: 15,
            paddingVertical: 8,
            marginTop: 15,
            gap: 10,
        },

        activeFilterText: {
            color: colors.primary,
            fontWeight: '600',
        },

        // Sections
        section: {
            marginTop: 25,
        },

        // Catégories
        categoriesContainer: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            rowGap: 12,
        },

        // Nombre de résultats
        resultCount: {
            color: colors.textSecondary,
            fontSize: 13,
            marginBottom: 12,
        },

    });