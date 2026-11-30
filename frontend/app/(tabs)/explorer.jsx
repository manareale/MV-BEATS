
import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import CategoryChip from '../../components/CategoryChip';
import SectionHeader from '../../components/SectionHeader';

// Données temporaires
import {
  songs,
  artists,
  categories,
} from '../../data/mockData';

export default function ExplorerScreen() {

  // Thème actif
  const { colors } = useTheme();

  // Lecteur musical
  const { playOrToggle } = usePlayer();

  // États de recherche et de filtrage
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const styles = createStyles(colors);

  // Normaliser la recherche
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Vérifier si un filtre est actif
  const isFiltering =
    normalizedQuery.length > 0 ||
    selectedCategory !== null;

  // Filtrer les chansons
  const filteredSongs = songs.filter((song) => {

    const matchesSearch =
      song.title.toLowerCase().includes(normalizedQuery) ||
      song.artist.toLowerCase().includes(normalizedQuery);

    const matchesCategory =
      selectedCategory === null ||
      song.categoryId === selectedCategory.id;

    return matchesSearch && matchesCategory;

  });

  // Sélectionner une catégorie
  const handleCategoryPress = (category) => {
    setSelectedCategory(category);
  };

  // Rechercher les chansons d'un artiste
  const handleArtistPress = (artist) => {
    setSelectedCategory(null);
    setSearchQuery(artist.name);
  };

  // Réinitialiser les filtres
  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
  };

  // Informations temporaires de la chanson
  // En attendant la page Détail chanson
  const handleSongPress = (song) => {
    Alert.alert(
      song.title,
      `${song.artist}\nAlbum : ${song.album}`
    );
  };

  // Démarrer, mettre en pause ou reprendre
  // la lecture musicale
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
            placeholder="Chansons, artistes..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            accessibilityLabel="Rechercher une chanson ou un artiste"
          />

          {searchQuery.length > 0 && (

            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Effacer la recherche"
            >

              <Ionicons
                name="close-circle"
                size={23}
                color={colors.textSecondary}
              />

            </Pressable>

          )}

        </View>

        {/* Catégorie actuellement sélectionnée */}
        {selectedCategory && (

          <View style={styles.activeCategory}>

            <Text style={styles.activeCategoryText}>
              {selectedCategory.name}
            </Text>

            <Pressable
              onPress={() => setSelectedCategory(null)}
              accessibilityRole="button"
              accessibilityLabel="Supprimer le filtre de catégorie"
            >

              <Ionicons
                name="close"
                size={20}
                color={colors.primary}
              />

            </Pressable>

          </View>

        )}

        {/* Résultats de recherche */}
        {isFiltering ? (

          <View>

            <SectionHeader title="Résultats" />

            <Text style={styles.resultCount}>
              {filteredSongs.length} résultat(s)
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

              /* Aucun résultat */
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
                  Essayez une autre recherche ou
                  sélectionnez une autre catégorie.
                </Text>

              </View>

            )}

            <Pressable
              style={styles.resetButton}
              onPress={resetFilters}
              accessibilityRole="button"
            >

              <Ionicons
                name="arrow-back-outline"
                size={20}
                color={colors.primary}
              />

              <Text style={styles.resetButtonText}>
                Retour aux catégories
              </Text>

            </Pressable>

          </View>

        ) : (

          /* Contenu par défaut */
          <View>

            {/* Catégories musicales */}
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

            {/* Artistes populaires */}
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

            {/* Toutes les chansons */}
            <SectionHeader title="Toutes les chansons" />

            {songs.map((song) => (

              <SongCard
                key={song.id}
                song={song}
                onPress={handleSongPress}
                onPlay={handlePlaySong}
              />

            ))}

          </View>

        )}

      </ScrollView>

    </SafeAreaView>
  );
}

// Styles dynamiques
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
      fontSize: 15,
      marginTop: 8,
      marginBottom: 20,
    },

    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 15,
      height: 52,
      gap: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },

    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 16,
    },

    categoriesContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 12,
    },

    activeCategory: {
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

    activeCategoryText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '600',
    },

    resultCount: {
      color: colors.textSecondary,
      fontSize: 13,
      marginBottom: 15,
    },

    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
      gap: 12,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: 'bold',
    },

    emptyText: {
      color: colors.textSecondary,
      fontSize: 14,
      textAlign: 'center',
      lineHeight: 22,
    },

    resetButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 15,
      marginTop: 20,
      gap: 10,
    },

    resetButtonText: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: '600',
    },

  });
