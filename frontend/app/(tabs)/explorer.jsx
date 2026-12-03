import { useEffect, useState } from 'react';

import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';

import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import CategoryChip from '../../components/CategoryChip';
import SectionHeader from '../../components/SectionHeader';

import {
    artists,
    categories,
} from '../../data/mockData';
import { fetchSongs } from '../../services/songs.api';

export default function ExplorerScreen() {

    const router = useRouter();

    const { colors } = useTheme();
    const { playOrToggle } = usePlayer();

    const styles = createStyles(colors);

    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function loadSongs() {
            try {
                setLoading(true);
                setError(null);
                const data = await fetchSongs();
                if (isMounted) setSongs(Array.isArray(data) ? data : []);
            } catch (err) {
                if (isMounted) setError(err.message || 'Impossible de charger les chansons.');
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        loadSongs();
        return () => {
            isMounted = false;
        };
    }, []);

    const normalizedQuery = searchQuery.trim().toLowerCase();

    // Filtrer les chansons
    const filteredSongs = songs.filter((song) => {
        const title = (song.title ?? '').toLowerCase();
        const artist = (song.artist ?? '').toLowerCase();

        const matchesSearch =
            title.includes(normalizedQuery) ||
            artist.includes(normalizedQuery);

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

                {/* Catégorie active */}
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

                {/* Catégories et artistes */}
                {!isFiltering && (
                    <>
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

                {/* Liste des chansons */}
                <View style={styles.section}>
                    <SectionHeader
                        title={
                            isFiltering
                                ? 'Résultats de recherche'
                                : 'Toutes les chansons'
                        }
                    />

                    {loading ? (
                        <View style={styles.emptyContainer}>
                            <ActivityIndicator
                                size="large"
                                color={colors.primary}
                            />
                            <Text style={styles.emptyText}>
                                Chargement des chansons...
                            </Text>
                        </View>
                    ) : error ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name="alert-circle-outline"
                                size={65}
                                color={colors.textSecondary}
                            />
                            <Text style={styles.emptyTitle}>
                                Erreur de chargement
                            </Text>
                            <Text style={styles.emptyText}>
                                {error}
                            </Text>
                        </View>
                    ) : (
                        <>
                            <Text style={styles.resultCount}>
                                {filteredSongs.length}{' '}
                                {filteredSongs.length === 1
                                    ? 'chanson'
                                    : 'chansons'}
                            </Text>

                            {filteredSongs.length > 0 ? (
                                filteredSongs.map((song) => (
                                    <SongCard
                                        key={song.id}
                                        song={song}
                                        onPress={handleSongPress}
                                        onPlay={handlePlaySong}
                                    />
                                ))
                            ) : (
                                <View style={styles.emptyContainer}>
                                    <Ionicons
                                        name="search-outline"
                                        size={65}
                                        color={colors.textSecondary}
                                    />

                                    <Text style={styles.emptyTitle}>
                                        Aucun résultat
                                    </Text>

                                    <Text style={styles.emptyText}>
                                        Essayez une autre recherche
                                        ou retirez les filtres.
                                    </Text>

                                    <Pressable
                                        style={styles.resetButton}
                                        onPress={resetFilters}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.resetButtonText}>
                                            Réinitialiser les filtres
                                        </Text>
                                    </Pressable>
                                </View>
                            )}
                        </>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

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
        section: {
            marginTop: 25,
        },
        categoriesContainer: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            rowGap: 12,
        },
        resultCount: {
            color: colors.textSecondary,
            fontSize: 13,
            marginBottom: 12,
        },
        emptyContainer: {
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
        },
        emptyText: {
            color: colors.textSecondary,
            fontSize: 15,
            textAlign: 'center',
            lineHeight: 22,
        },
        resetButton: {
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 25,
            paddingHorizontal: 20,
            paddingVertical: 12,
            marginTop: 5,
        },
        resetButtonText: {
            color: colors.primary,
            fontSize: 15,
            fontWeight: '600',
        },
    });