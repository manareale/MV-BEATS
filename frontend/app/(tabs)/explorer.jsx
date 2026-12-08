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

// Catégories temporaires
import { categories } from '../../data/mockData';

// Service API
import { fetchSongs } from '../../services/songs.api';

// ==========================================
// NORMALISATION DES CHANSONS
// ==========================================

const normalizeSong = (song) => {

    const coverUri =
        song.coverUri ||
        song.image ||
        song.cover_uri ||
        song.cover_url ||
        song.image_url ||
        null;

    return {

        ...song,

        title:
            song.title ||
            'Titre inconnu',

        artist:
            song.artist?.name ||
            song.artist_name ||
            (
                typeof song.artist === 'string'
                    ? song.artist
                    : 'Artiste inconnu'
            ),

        album:
            song.album?.name ||
            song.album_name ||
            (
                typeof song.album === 'string'
                    ? song.album
                    : 'Album inconnu'
            ),

        // Compatibilité avec tous les composants
        image: coverUri,

        coverUri: coverUri,

        audioUrl:
            song.audioUrl ||
            song.audio_url ||
            null,

        duration:
            Number.isFinite(Number(song.duration))
                ? Math.max(0, Number(song.duration))
                : 0,

        categoryId:
            song.categoryId ??
            song.category_id ??
            null,

    };
};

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

    const [error, setError] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);

    // ==========================================
    // RECHERCHE ET FILTRAGE
    // ==========================================

    const [searchQuery, setSearchQuery] = useState('');

    const [
        selectedCategory,
        setSelectedCategory,
    ] = useState(null);

    // ==========================================
    // CHARGEMENT DEPUIS LE BACKEND
    // ==========================================

    useEffect(() => {

        let isMounted = true;

        const loadSongs = async () => {

            try {

                setLoading(true);
                setError(null);

                // Appel réel au backend
                const data = await fetchSongs();

                if (!Array.isArray(data)) {

                    throw new Error(
                        'Format du catalogue musical invalide.'
                    );
                }

                if (!isMounted) {
                    return;
                }

                // Normaliser les données reçues
                const normalizedSongs = data
                    .filter(
                        (song) => song?.id != null
                    )
                    .map(normalizeSong);

                // Éviter les chansons dupliquées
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
                    err.message ||
                    'Impossible de charger les chansons.'
                );

            } finally {

                if (isMounted) {

                    setLoading(false);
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

            const artistKey =
                String(song.artist)
                    .trim()
                    .toLowerCase();

            if (!artistKey) {
                return;
            }

            if (!artistsMap.has(artistKey)) {

                artistsMap.set(artistKey, {

                    id: artistKey,

                    name: song.artist,

                    image:
                        song.artist_image ||
                        song.artistImage ||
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
    // CATÉGORIES DISPONIBLES
    // ==========================================

    const availableCategories = useMemo(() => {

        return categories.filter(
            (category) =>
                songs.some(
                    (song) =>
                        song.categoryId != null &&
                        String(song.categoryId) ===
                        String(category.id)
                )
        );

    }, [songs]);

    // ==========================================
    // FILTRAGE DES CHANSONS
    // ==========================================

    const normalizedQuery =
        searchQuery.trim().toLowerCase();

    const filteredSongs = useMemo(() => {

        return songs.filter((song) => {

            const title =
                String(song.title ?? '')
                    .toLowerCase();

            const artist =
                String(song.artist ?? '')
                    .toLowerCase();

            const matchesSearch =
                title.includes(normalizedQuery) ||
                artist.includes(normalizedQuery);

            const matchesCategory =
                selectedCategory === null ||
                (
                    song.categoryId != null &&
                    String(song.categoryId) ===
                    String(selectedCategory)
                );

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

    const activeCategory =
        availableCategories.find(
            (category) =>
                String(category.id) ===
                String(selectedCategory)
        );

    // Retirer une catégorie devenue indisponible
    useEffect(() => {

        if (
            !loading &&
            !error &&
            selectedCategory !== null &&
            !activeCategory
        ) {

            setSelectedCategory(null);
        }

    }, [
        loading,
        error,
        selectedCategory,
        activeCategory,
    ]);

    // ==========================================
    // GESTION DES ACTIONS
    // ==========================================

    // Sélectionner une catégorie
    const handleCategoryPress = (category) => {

        setSelectedCategory(
            (previous) =>
                String(previous) ===
                String(category.id)
                    ? null
                    : category.id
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

            {/* ============================= */}
            {/* BARRE DE RECHERCHE */}
            {/* ============================= */}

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
                        onPress={() => setSearchQuery('')}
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

            {/* ============================= */}
            {/* CATÉGORIE ACTIVE */}
            {/* ============================= */}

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

            {/* ============================= */}
            {/* CATÉGORIES ET ARTISTES */}
            {/* ============================= */}

            {!isFiltering && !loading && !error && (

                <>

                    {/* Catégories disponibles */}
                    {availableCategories.length > 0 && (

                        <View style={styles.section}>

                            <SectionHeader
                                title="Catégories"
                            />

                            <View style={styles.categoriesContainer}>

                                {availableCategories.map(
                                    (category) => (

                                        <CategoryChip
                                            key={String(category.id)}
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

                    )}

                    {/* Artistes du catalogue */}
                    {artists.length > 0 && (

                        <View style={styles.section}>

                            <SectionHeader
                                title="Artistes à découvrir"
                            />

                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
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

            {/* ============================= */}
            {/* TITRE DE LA LISTE */}
            {/* ============================= */}

            <View style={styles.section}>

                <SectionHeader
                    title={
                        isFiltering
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

        // Chargement réel du catalogue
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

                // Actualisation du catalogue
                refreshing={loading}

                onRefresh={retryLoadSongs}

                // Optimisation de la liste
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