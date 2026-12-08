
import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

export default function CreatePlaylistScreen() {

  const router = useRouter();

  const { colors } = useTheme();

  const { createPlaylist } = useLibrary();

  const styles = createStyles(colors);

  // États du formulaire
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  // Retour à la page précédente
  const handleBack = () => {

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/playlists');
    }

  };

  // Création de la playlist
  const handleCreate = async () => {

    // Réinitialiser les erreurs
    setError('');

    // Nettoyer les champs
    const cleanName = name.trim();
    const cleanDescription = description.trim();

    // Validation du nom
    if (!cleanName) {

      setError(
        'Le nom de la playlist est obligatoire.'
      );

      return;

    }

    // Validation de la longueur du nom
    if (cleanName.length > 50) {

      setError(
        'Le nom ne doit pas dépasser 50 caractères.'
      );

      return;

    }

    // Validation de la description
    if (cleanDescription.length > 200) {

      setError(
        'La description ne doit pas dépasser 200 caractères.'
      );

      return;

    }

    // Enregistrer dans LibraryContext
    const result = await createPlaylist(
      cleanName,
      cleanDescription
    );

    // Vérifier le résultat
    if (!result.success) {

      setError(
        result.message ||
        'Impossible de créer la playlist.'
      );

      return;

    }

    // Confirmation de création
    Alert.alert(
      'Playlist créée',
      `La playlist "${cleanName}" a été créée avec succès.`,
      [
        {
          text: 'OK',
          onPress: handleBack,
        },
      ],
      {
        cancelable: false,
      }
    );

  };

  return (
    <SafeAreaView style={styles.container}>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >

        {/* En-tête */}
        <View style={styles.header}>

          <Pressable
            style={styles.backButton}
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >

            <Ionicons
              name="arrow-back"
              size={26}
              color={colors.text}
            />

          </Pressable>

          <Text style={styles.headerTitle}>
            Créer une playlist
          </Text>

        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* Pochette temporaire */}
          <View style={styles.cover}>

            <Ionicons
              name="musical-notes"
              size={75}
              color="#FFFFFF"
            />

          </View>

          <Text style={styles.title}>
            Nouvelle playlist
          </Text>

          <Text style={styles.subtitle}>
            Créez votre propre univers musical.
          </Text>

          {/* Formulaire */}
          <View style={styles.form}>

            {/* Nom de la playlist */}
            <Text style={styles.label}>
              Nom de la playlist *
            </Text>

            <TextInput
              style={[
                styles.input,
                error && !name.trim()
                  ? styles.inputError
                  : null,
              ]}
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError('');
              }}
              placeholder="Ex. Summer Vibes"
              placeholderTextColor={
                colors.textSecondary
              }
              maxLength={50}
              autoCapitalize="sentences"
              accessibilityLabel="Nom de la playlist"
            />

            <Text style={styles.characterCount}>
              {name.length}/50
            </Text>

            {/* Description */}
            <Text style={styles.label}>
              Description (facultative)
            </Text>

            <TextInput
              style={[
                styles.input,
                styles.descriptionInput,
              ]}
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                setError('');
              }}
              placeholder="Décrivez votre playlist..."
              placeholderTextColor={
                colors.textSecondary
              }
              multiline
              numberOfLines={4}
              maxLength={200}
              textAlignVertical="top"
              accessibilityLabel="Description de la playlist"
            />

            <Text style={styles.characterCount}>
              {description.length}/200
            </Text>

            {/* Message d'erreur */}
            {error !== '' && (

              <View
                style={styles.errorContainer}
                accessibilityLiveRegion="polite"
              >

                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={colors.error}
                />

                <Text style={styles.errorText}>
                  {error}
                </Text>

              </View>

            )}

            {/* Bouton de création */}
            <Pressable
              style={({ pressed }) => [
                styles.createButton,
                {
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              onPress={handleCreate}
              accessibilityRole="button"
              accessibilityLabel="Créer la playlist"
            >

              <Ionicons
                name="checkmark"
                size={24}
                color={colors.background}
              />

              <Text style={styles.createButtonText}>
                Créer la playlist
              </Text>

            </Pressable>

            {/* Bouton Annuler */}
            <Pressable
              style={styles.cancelButton}
              onPress={handleBack}
              accessibilityRole="button"
            >

              <Text style={styles.cancelButtonText}>
                Annuler
              </Text>

            </Pressable>

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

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

    keyboardContainer: {
      flex: 1,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      gap: 12,
    },

    backButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '600',
    },

    content: {
      padding: 24,
      paddingBottom: 35,
    },

    cover: {
      width: 160,
      height: 160,
      backgroundColor: '#6339B8',
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 25,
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
    },

    form: {
      marginTop: 30,
    },

    label: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginBottom: 10,
    },

    input: {
      backgroundColor: colors.surface,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 15,
      fontSize: 16,
      minHeight: 54,
    },

    inputError: {
      borderColor: colors.error,
    },

    descriptionInput: {
      minHeight: 120,
    },

    characterCount: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: 'right',
      marginTop: 6,
      marginBottom: 20,
    },

    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 15,
    },

    errorText: {
      flex: 1,
      color: colors.error,
      fontSize: 14,
    },

    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      borderRadius: 30,
      paddingVertical: 17,
      gap: 10,
      marginTop: 10,
    },

    createButtonText: {
      color: colors.background,
      fontSize: 17,
      fontWeight: 'bold',
    },

    cancelButton: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      marginTop: 10,
    },

    cancelButtonText: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '600',
    },

  });
