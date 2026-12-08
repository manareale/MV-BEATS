
import { useState } from 'react';

import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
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

// Données temporaires
import {
    songs,
    artists,
    categories,
} from '../../data/mockData';

export default function ExplorerScreen() {

    const router = useRouter();

    const { colors } = useTheme();
    const { playOrToggle } = usePlayer();

    const styles = createStyles(colors);

    // États de recherche et de filtrage
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    const normalizedQuery =
        searchQuery.trim().toLowerCase();

    // ==========================================
    // FILTRAGE DES CHANSONS
    // ==========================================

    const filteredSongs = songs.filter((song) => {

        const matchesSearch =
            song.title.toLowerCase().includes(normalizedQuery) ||
            song.artist.toLowerCase().includes(normalizedQuery);

        const matchesCategory =
            selectedCategory === null ||
            song.categoryId === selectedCategory;

        return matchesSearch && matchesCategory;

    });

    const isFiltering =
        normalizedQuery !== '' ||
        selectedCategory !== null;

    const activeCategory = categories.find(
        (category) => category.id === selectedCategory
    );

    // ==========================================
    // GESTION DES ACTIONS
    // ==========================================

    // Sélectionner une catégorie
    const handleCategoryPress = (category) => {

        setSelectedCategory((previous) =>
            previous === category.id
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

    // Navigation vers Détail chanson
    const handleSongPress = (song) => {

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // Lecture ou pause
    const handlePlaySong = (song) => {

        playOrToggle(song);

    };

    // ==========================================
    // AFFICHAGE
    // ==========================================

    return (

        <SafeAreaView
            style={styles.container}
            edges={['top', 'left', 'right']}
        >

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >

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
                        placeholderTextColor={colors.textSecondary}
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
                            onPress={() => setSelectedCategory(null)}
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

                {!isFiltering && (

                    <>

                        {/* Catégories musicales */}
                        <View style={styles.section}>

                            <SectionHeader title="Catégories" />

                            <View style={styles.categoriesContainer}>

                                {categories.map((category) => (

                                    <CategoryChip
                                        key={category.id}
                                        category={category}
                                        onPress={handleCategoryPress}
                                    />

                                ))}

                            </View>

                        </View>

                        {/* Artistes populaires */}
                        <View style={styles.section}>

                            <SectionHeader title="Artistes populaires" />

                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                            >

                                {artists.map((artist) => (

                                    <ArtistCard
                                        key={artist.id}
                                        artist={artist}
                                        onPress={handleArtistPress}
                                    />

                                ))}

                            </ScrollView>

                        </View>

                    </>

                )}

                {/* ============================= */}
                {/* LISTE DES CHANSONS */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader
                        title={
                            isFiltering
                                ? 'Résultats de recherche'
                                : 'Toutes les chansons'
                        }
                    />

                    {/* Nombre de résultats */}
                    <Text style={styles.resultCount}>

                        {filteredSongs.length}{' '}

                        {filteredSongs.length <= 1
                            ? 'chanson'
                            : 'chansons'}

                    </Text>

                    {filteredSongs.length > 0 ? (

                        // Affichage des chansons trouvées
                        filteredSongs.map((song) => (

                            <SongCard
                                key={song.id}
                                song={song}
                                onPress={handleSongPress}
                                onPlay={handlePlaySong}
                            />

                        ))

                    ) : (

                        // Composant réutilisable pour l'état vide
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
                                    : null
                            }
                            onPress={
                                isFiltering
                                    ? resetFilters
                                    : null
                            }
                        />

                    )}

                </View>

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
