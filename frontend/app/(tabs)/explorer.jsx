
import { useState, useMemo } from 'react';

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

import Animated, {
    FadeInDown,
} from 'react-native-reanimated';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useLibrary } from '../../contexts/LibraryContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import CategoryChip from '../../components/CategoryChip';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';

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

// Normaliser le texte pour faciliter la recherche.
// Ignore les majuscules, les espaces aux extrémités
// et les accents.
const normalizeText = (value) => {
    return String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
};

// Récupérer l'identifiant d'une catégorie.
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

// ==========================================
// ANIMATIONS DES CHANSONS
// ==========================================

// Préparer les animations en dehors du composant
// pour éviter de les recréer à chaque rendu.
const SONG_ENTERING_ANIMATIONS = Array.from(
    { length: 6 },
    (_, index) =>
        FadeInDown
            .duration(500)
            .delay(index * 100)
);

// ==========================================
// ÉCRAN EXPLORER
// ==========================================

export default function ExplorerScreen() {

    const router = useRouter();

    // ======================================
    // CONTEXTES
    // ======================================

    const { colors } = useTheme();

    const {
        playOrToggle,
        setPlaybackQueue,
    } = usePlayer();

    // Catalogue partagé avec l'écran Accueil.
    const {
        catalogSongs: songs,
        catalogLoading,
        catalogLoaded,
        catalogRefreshing,
        catalogError,
        catalogArtists,
        refreshCatalog,
    } = useLibrary();

    const styles = useMemo(
        () => createStyles(colors),
        [colors]
    );

    // ======================================
    // ÉTATS DU CATALOGUE
    // ======================================

    // Chargement initial uniquement.
    const loading =
        !catalogLoaded && !catalogError;

    const refreshing = catalogRefreshing;

    // Une erreur ne doit pas masquer les
    // chansons précédemment chargées.
    const error =
        songs.length > 0
            ? null
            : catalogError;

    // ======================================
    // RECHERCHE ET FILTRES
    // ======================================

    const [searchQuery, setSearchQuery] =
        useState('');

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    // ======================================
    // ACTUALISATION DU CATALOGUE
    // ======================================

    const retryLoadSongs = () => {
        refreshCatalog();
    };

    const refreshSongs = () => {
        refreshCatalog();
    };

    // ======================================
    // ARTISTES DU CATALOGUE
    // ======================================

    const artists = useMemo(() => {
        return catalogArtists.slice(0, 10);
    }, [catalogArtists]);

    // ======================================
    // FILTRAGE DES CHANSONS
    // ======================================

    const normalizedQuery =
        normalizeText(searchQuery);

    const filteredSongs = useMemo(() => {

        return songs.filter((song) => {

            const title =
                normalizeText(song.title);

            const artist =
                normalizeText(song.artist);

            // Recherche par titre ou artiste.
            const matchesSearch =
                title.includes(normalizedQuery) ||
                artist.includes(normalizedQuery);

            // Filtrage par catégorie.
            const matchesCategory =
                selectedCategory === null ||
                normalizeText(song.category) ===
                    selectedCategory;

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

    // Vérifier si un filtre est actif.
    const isFiltering =
        normalizedQuery !== '' ||
        selectedCategory !== null;

    // Récupérer les informations de la catégorie.
    const activeCategory = CATEGORIES.find(
        (category) =>
            getCategoryKey(category) ===
            selectedCategory
    );

    // ======================================
    // GESTION DES ACTIONS
    // ======================================

    // Sélectionner ou désélectionner une catégorie.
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

    // Rechercher les chansons d'un artiste.
    const handleArtistPress = (artist) => {

        if (!artist?.name) {
            return;
        }

        setSearchQuery(artist.name);

        setSelectedCategory(null);

    };

    // Réinitialiser tous les filtres.
    const resetFilters = () => {

        setSearchQuery('');

        setSelectedCategory(null);

    };

    // ======================================
    // NAVIGATION ET LECTURE AUDIO
    // ======================================

    // Navigation vers le détail d'une chanson.
    const handleSongPress = (song) => {

        if (song?.id == null) {
            return;
        }

        // Préparer la file de lecture avec
        // les chansons actuellement affichées.
        setPlaybackQueue(filteredSongs);

        router.push({
            pathname: '/chanson/[id]',

            params: {
                id: String(song.id),
            },
        });

    };

    // Lecture ou pause d'une chanson.
    const handlePlaySong = (song) => {

        if (song?.id == null) {
            return;
        }

        playOrToggle(
            song,
            filteredSongs
        );

    };

    // ======================================
    // AFFICHAGE ANIMÉ D'UNE CHANSON
    // ======================================

    const renderSongItem = ({ item, index }) => (

        <Animated.View
            entering={
                SONG_ENTERING_ANIMATIONS[
                    Math.min(index, 5)
                ]
            }
        >

            <SongCard

                song={item}

                onPress={() =>
                    handleSongPress(item)
                }

                onPlay={() =>
                    handlePlaySong(item)
                }

            />

        </Animated.View>

    );

    // ======================================
    // EN-TÊTE DU CATALOGUE
    // ======================================

    const renderHeader = () => (

        <View>

            {/* ================================= */}
            {/* TITRE */}
            {/* ================================= */}

            <Text style={styles.title}>

                Explorer

            </Text>

            <Text style={styles.subtitle}>

                Découvrez votre prochaine chanson préférée.

            </Text>

            {/* ================================= */}
            {/* BARRE DE RECHERCHE */}
            {/* ================================= */}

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

                    autoCapitalize="none"

                    returnKeyType="search"

                    accessibilityLabel="Rechercher une chanson"

                />

                {/* Effacer la recherche */}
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

            {/* ================================= */}
            {/* AVERTISSEMENT RÉSEAU */}
            {/* ================================= */}

            {catalogError && songs.length > 0 && (

                <Pressable

                    style={styles.networkWarning}

                    onPress={refreshSongs}

                    disabled={catalogLoading}

                    accessibilityRole="button"

                    accessibilityLabel="Réessayer de charger le catalogue"

                >

                    <Ionicons

                        name="cloud-offline-outline"

                        size={24}

                        color={colors.textSecondary}

                    />

                    <Text style={styles.networkWarningText}>

                        Impossible d'actualiser le catalogue.
                        Les dernières chansons chargées restent
                        disponibles.

                    </Text>

                    <Ionicons

                        name="refresh-outline"

                        size={21}

                        color={colors.primary}

                    />

                </Pressable>

            )}

            {/* ================================= */}
            {/* CATÉGORIE ACTIVE */}
            {/* ================================= */}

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

            {/* ================================= */}
            {/* RÉINITIALISATION DES FILTRES */}
            {/* ================================= */}

            {isFiltering && (

                <Pressable

                    style={styles.resetFiltersButton}

                    onPress={resetFilters}

                    accessibilityRole="button"

                >

                    <Ionicons

                        name="close-circle-outline"

                        size={18}

                        color={colors.primary}

                    />

                    <Text style={styles.resetFiltersText}>

                        Réinitialiser les filtres

                    </Text>

                </Pressable>

            )}

            {/* ================================= */}
            {/* CATÉGORIES ET ARTISTES */}
            {/* ================================= */}

            {!isFiltering && !loading && !error && (

                <>

                    {/* Catégories musicales */}
                    <View style={styles.section}>

                        <SectionHeader
                            title="Catégories"
                        />

                        <View style={styles.categoriesContainer}>

                            {CATEGORIES.map((category) => (

                                <CategoryChip

                                    key={category.id}

                                    category={category}

                                    onPress={() =>
                                        handleCategoryPress(
                                            category
                                        )
                                    }

                                />

                            ))}

                        </View>

                    </View>

                    {/* ================================= */}
                    {/* ARTISTES DU CATALOGUE RÉEL */}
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
                                    styles.artistsContainer
                                }

                            >

                                {artists.map((artist) => (

                                    <ArtistCard

                                        key={String(artist.id)}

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

            {/* ================================= */}
            {/* TITRE DE LA LISTE DE CHANSONS */}
            {/* ================================= */}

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

    // ======================================
    // CHARGEMENT, ERREUR OU LISTE VIDE
    // ======================================

    const renderEmptyState = () => {

        // ==================================
        // CHARGEMENT INITIAL
        // ==================================

        if (loading) {

            return (

                <LoadingState

                    count={5}

                    message="Chargement des chansons..."

                />

            );

        }

        // ==================================
        // ERREUR DU BACKEND
        // ==================================

        if (error) {

            return (

                <ErrorState

                    icon="cloud-offline-outline"

                    title="Erreur de chargement"

                    message={
                        error ||
                        'Impossible de récupérer le catalogue musical. Vérifiez votre connexion et réessayez.'
                    }

                    buttonText="Réessayer"

                    onRetry={retryLoadSongs}

                    isRetrying={catalogLoading}

                />

            );

        }

        // ==================================
        // AUCUN RÉSULTAT
        // ==================================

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

    // ======================================
    // AFFICHAGE PRINCIPAL
    // ======================================

    return (

        <SafeAreaView

            style={styles.container}

            edges={['top', 'left', 'right']}

        >

            <FlatList

                // Afficher les chansons filtrées.
                data={
                    loading || error
                        ? []
                        : filteredSongs
                }

                // Identifiant unique de chaque chanson.
                keyExtractor={(song) =>
                    String(song.id)
                }

                // Affichage animé des chansons.
                renderItem={renderSongItem}

                // En-tête : recherche, catégories et artistes.
                ListHeaderComponent={renderHeader()}

                // Chargement, erreur ou aucun résultat.
                ListEmptyComponent={renderEmptyState}

                contentContainerStyle={styles.content}

                showsVerticalScrollIndicator={false}

                keyboardShouldPersistTaps="handled"

                keyboardDismissMode="on-drag"

                // Actualisation par glissement vers le bas.
                refreshing={refreshing}

                onRefresh={refreshSongs}

                // Couleurs de l'indicateur d'actualisation.
                tintColor={colors.primary}

                // Optimisation de la liste.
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

        // ==================================
        // CONTENEUR PRINCIPAL
        // ==================================

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        content: {
            padding: 20,
            paddingBottom: 30,
        },

        // ==================================
        // EN-TÊTE
        // ==================================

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

        // ==================================
        // BARRE DE RECHERCHE
        // ==================================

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

        // ==================================
        // FILTRE ACTIF
        // ==================================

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

        // ==================================
        // RÉINITIALISATION DES FILTRES
        // ==================================

        resetFiltersButton: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            marginTop: 15,
            paddingVertical: 5,
            gap: 6,
        },

        resetFiltersText: {
            color: colors.primary,
            fontSize: 13,
            fontWeight: '600',
        },

        // ==================================
        // SECTIONS
        // ==================================

        section: {
            marginTop: 25,
        },

        // ==================================
        // CATÉGORIES
        // ==================================

        categoriesContainer: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            rowGap: 12,
        },

        // ==================================
        // ARTISTES
        // ==================================

        artistsContainer: {
            gap: 12,
            paddingRight: 10,
        },

        // ==================================
        // NOMBRE DE RÉSULTATS
        // ==================================

        resultCount: {
            color: colors.textSecondary,
            fontSize: 13,
            marginBottom: 12,
        },

        // ==================================
        // AVERTISSEMENT RÉSEAU
        // ==================================

        networkWarning: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            marginTop: 15,
            gap: 10,
        },

        networkWarningText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

    });
