
import { useState } from 'react';

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import Slider from '@react-native-community/slider';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { usePlayer } from '../contexts/PlayerContext';

// Composants réutilisables
import PlayerControls from '../components/PlayerControls';
import FavoriteButton from '../components/FavoriteButton';

export default function PlayerScreen() {

  const router = useRouter();

  const { colors } = useTheme();

  const {
    currentSong,
    isPlaying,
    position,
    duration,
    seekTo,
  } = usePlayer();

  const styles = createStyles(colors);

  // Gestion du déplacement manuel du curseur
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPosition, setSeekPosition] = useState(0);

  // Fermer le lecteur
  const handleClose = () => {

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }

  };

  // Convertir les secondes en minutes:secondes
  const formatDuration = (seconds) => {

    const totalSeconds = Math.floor(seconds);

    const minutes = Math.floor(totalSeconds / 60);

    const remainingSeconds = String(
      totalSeconds % 60
    ).padStart(2, '0');

    return `${minutes}:${remainingSeconds}`;

  };

  // État vide : aucune chanson sélectionnée
  if (!currentSong) {

    return (
      <SafeAreaView style={styles.container}>

        <View style={styles.emptyContainer}>

          <Ionicons
            name="musical-notes-outline"
            size={80}
            color={colors.textSecondary}
          />

          <Text style={styles.emptyTitle}>
            Aucune chanson sélectionnée
          </Text>

          <Text style={styles.emptyText}>
            Sélectionnez une chanson pour commencer
            votre écoute.
          </Text>

          <Pressable
            style={styles.returnButton}
            onPress={handleClose}
            accessibilityRole="button"
          >

            <Text style={styles.returnButtonText}>
              Retour
            </Text>

          </Pressable>

        </View>

      </SafeAreaView>
    );

  }

  // Position affichée pendant le déplacement
  const displayedPosition = isSeeking
    ? seekPosition
    : position;

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* En-tête */}
        <View style={styles.header}>

          <Pressable
            style={styles.headerButton}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Réduire le lecteur"
          >

            <Ionicons
              name="chevron-down"
              size={30}
              color={colors.text}
            />

          </Pressable>

          <View style={styles.headerText}>

            <Text style={styles.headerLabel}>
              EN COURS D'ÉCOUTE
            </Text>

            <Text
              style={styles.album}
              numberOfLines={1}
            >
              {currentSong.album}
            </Text>

          </View>

          <View style={styles.headerButton}>

            <Ionicons
              name="musical-notes-outline"
              size={25}
              color={colors.primary}
            />

          </View>

        </View>

        {/* Pochette de la chanson */}
        {currentSong.image ? (

          <Image
            source={{ uri: currentSong.image }}
            style={styles.cover}
          />

        ) : (

          <View style={styles.coverPlaceholder}>

            <Ionicons
              name="musical-notes"
              size={110}
              color={colors.primary}
            />

          </View>

        )}

        {/* Informations de la chanson et favoris */}
        <View style={styles.songInfo}>

          {/* Titre et artiste */}
          <View style={styles.songTextContainer}>

            <Text style={styles.title}>
              {currentSong.title}
            </Text>

            <Text style={styles.artist}>
              {currentSong.artist}
            </Text>

          </View>

          {/* Bouton réutilisable des favoris */}
          <FavoriteButton
            songId={currentSong.id}
            size={32}
          />

        </View>

        {/* Barre de progression */}
        <View style={styles.progressContainer}>

          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration || 1}
            value={displayedPosition}
            step={1}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
            accessibilityLabel="Position de lecture"

            onSlidingStart={(value) => {
              setSeekPosition(value);
              setIsSeeking(true);
            }}

            onValueChange={(value) => {
              setSeekPosition(value);
            }}

            onSlidingComplete={(value) => {
              seekTo(value);
              setIsSeeking(false);
            }}
          />

          {/* Temps de lecture */}
          <View style={styles.timeRow}>

            <Text style={styles.timeText}>
              {formatDuration(displayedPosition)}
            </Text>

            <Text style={styles.timeText}>
              {formatDuration(duration)}
            </Text>

          </View>

        </View>

        {/* Contrôles réutilisables */}
        <PlayerControls />

        {/* État de la lecture */}
        <View style={styles.statusContainer}>

          <Ionicons
            name={
              isPlaying
                ? 'musical-notes-outline'
                : 'pause-circle-outline'
            }
            size={18}
            color={colors.textSecondary}
          />

          <Text style={styles.statusText}>
            {isPlaying
              ? 'Lecture simulée en cours'
              : 'En pause'}
          </Text>

        </View>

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
      padding: 24,
      paddingBottom: 35,
      flexGrow: 1,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 35,
    },

    headerButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerText: {
      flex: 1,
      alignItems: 'center',
      marginHorizontal: 10,
    },

    headerLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 1,
    },

    album: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginTop: 5,
    },

    cover: {
      width: '100%',
      maxWidth: 420,
      aspectRatio: 1,
      borderRadius: 16,
      alignSelf: 'center',
    },

    coverPlaceholder: {
      width: '100%',
      maxWidth: 420,
      aspectRatio: 1,
      borderRadius: 16,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
    },

    // Informations et bouton favori
    songInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 30,
      gap: 12,
    },

    // Conteneur du titre et de l'artiste
    songTextContainer: {
      flex: 1,
    },

    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: 'bold',
    },

    artist: {
      color: colors.textSecondary,
      fontSize: 17,
      marginTop: 7,
    },

    progressContainer: {
      marginTop: 20,
    },

    slider: {
      width: '100%',
      height: 40,
    },

    timeRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    timeText: {
      color: colors.textSecondary,
      fontSize: 12,
    },

    statusContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },

    statusText: {
      color: colors.textSecondary,
      fontSize: 13,
    },

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 30,
      gap: 15,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 22,
      fontWeight: 'bold',
      textAlign: 'center',
    },

    emptyText: {
      color: colors.textSecondary,
      fontSize: 15,
      textAlign: 'center',
    },

    returnButton: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 35,
      marginTop: 10,
    },

    returnButtonText: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: '600',
    },

  });
