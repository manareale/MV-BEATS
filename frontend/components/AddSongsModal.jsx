
import { useState } from 'react';

import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  StyleSheet,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

// Catalogue temporaire
import { songs } from '../data/mockData';

export default function AddSongsModal({
  visible,
  playlistId,
  onClose,
}) {

  const { colors } = useTheme();

  const {
    addSongToPlaylist,
    isSongInPlaylist,
    getPlaylistSongs,
  } = useLibrary();

  const styles = createStyles(colors);

  // Recherche
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery
    .trim()
    .toLowerCase();

  // Filtrer par titre ou artiste
  const filteredSongs = songs.filter((song) => {

    return (
      song.title
        .toLowerCase()
        .includes(normalizedQuery) ||

      song.artist
        .toLowerCase()
        .includes(normalizedQuery)
    );

  });

  // Nombre de chansons dans la playlist
  const totalSongs =
    getPlaylistSongs(playlistId).length;

  // Fermer et réinitialiser la recherche
  const handleClose = () => {

    setSearchQuery('');

    onClose();

  };

  // Ajouter une chanson

  const handleAddSong = async (songId) => {
    if (isSongInPlaylist(playlistId, songId)) {
      return;
    }

    const result = await addSongToPlaylist(
      playlistId,
      songId
    );

    if (!result.success) {
      Alert.alert(
        'Erreur',
        result.message || 'Impossible d’ajouter la chanson.'
      );
    }
  };


  // Afficher une chanson du catalogue
  const renderSong = ({ item: song }) => {

    const alreadyAdded = isSongInPlaylist(
      playlistId,
      song.id
    );

    return (
      <View style={styles.songCard}>

        {/* Pochette */}
        {song.image ? (

          <Image
            source={{ uri: song.image }}
            style={styles.songImage}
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
            {song.title}
          </Text>

          <Text
            style={styles.songArtist}
            numberOfLines={1}
          >
            {song.artist}
          </Text>

          {alreadyAdded && (

            <Text style={styles.addedText}>
              Déjà dans la playlist
            </Text>

          )}

        </View>

        {/* Ajouter ou afficher la confirmation */}
        <Pressable
          style={styles.addButton}
          onPress={() => handleAddSong(song.id)}
          disabled={alreadyAdded}
          accessibilityRole="button"
          accessibilityLabel={
            alreadyAdded
              ? `${song.title} déjà ajoutée`
              : `Ajouter ${song.title}`
          }
          accessibilityState={{
            disabled: alreadyAdded,
          }}
        >

          <Ionicons
            name={
              alreadyAdded
                ? 'checkmark-circle'
                : 'add-circle-outline'
            }
            size={32}
            color={colors.primary}
          />

        </Pressable>

      </View>
    );

  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >

      <SafeAreaView style={styles.container}>

        {/* En-tête */}
        <View style={styles.header}>

          <Pressable
            style={styles.headerButton}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Fermer"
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

        {/* Compteur dynamique */}
        <Text style={styles.counter}>

          {totalSongs}{' '}

          {totalSongs === 1
            ? 'chanson'
            : 'chansons'} dans la playlist

        </Text>

        {/* Catalogue */}
        <FlatList
          data={filteredSongs}
          keyExtractor={(song) => String(song.id)}
          renderItem={renderSong}
          extraData={totalSongs}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}

          ListEmptyComponent={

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
                Essayez un autre titre ou artiste.
              </Text>

            </View>

          }
        />

        {/* Bouton Terminer */}
        <View style={styles.footer}>

          <Pressable
            style={styles.finishButton}
            onPress={handleClose}
            accessibilityRole="button"
          >

            <Ionicons
              name="checkmark"
              size={24}
              color={colors.background}
            />

            <Text style={styles.finishButtonText}>
              Terminer
            </Text>

          </Pressable>

        </View>

      </SafeAreaView>

    </Modal>
  );
}

// Styles dynamiques
const createStyles = (colors) =>
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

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

    counter: {
      color: colors.textSecondary,
      fontSize: 14,
      marginHorizontal: 20,
      marginTop: 20,
      marginBottom: 15,
    },

    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 20,
    },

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

    addButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },

    emptyContainer: {
      alignItems: 'center',
      paddingVertical: 50,
      paddingHorizontal: 20,
      gap: 15,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: 'bold',
    },

    emptyText: {
      color: colors.textSecondary,
      fontSize: 15,
      textAlign: 'center',
    },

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
