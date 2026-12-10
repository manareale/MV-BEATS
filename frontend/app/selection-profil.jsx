import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

export default function SelectionProfil() {

  const { colors } = useTheme();

  const {
    user,
    profiles,
    selectProfile,
    createNewProfile,
    logout,
  } = useAuth();

  const safeProfiles = Array.isArray(profiles) ? profiles : [];
  const styles = createStyles(colors);

  const [isCreating, setIsCreating] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreateProfile = async () => {
    setError('');
    const cleanName = newProfileName.trim();

    if (!cleanName) {
      setError('Veuillez entrer un nom de profil.');
      return;
    }

    setSubmitting(true);
    const result = await createNewProfile(cleanName);
    setSubmitting(false);

    if (!result.success) {
      setError(result.message || 'Impossible de créer le profil.');
      return;
    }

    setNewProfileName('');
    setIsCreating(false);
  };

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >

        {/* Logo */}
        <View style={styles.header}>

          <Ionicons
            name="headset"
            size={65}
            color={colors.primary}
          />

          <Text style={styles.logo}>
            MV Beats
          </Text>

        </View>

        <Text style={styles.title}>
          Qui écoute ?
        </Text>

        <Text style={styles.subtitle}>
          Sélectionne ton profil
        </Text>

        {/* Liste des profils */}
        {safeProfiles.map((profile) => {
          const effectiveRole = (
            profile.role || user?.role || 'client'
          ).toLowerCase();

          return (
            <Pressable
              key={profile.id}
              style={styles.profileCard}
              onPress={() => selectProfile(profile)}
              accessibilityRole="button"
              accessibilityLabel={`Sélectionner ${profile.name}`}
            >

              <View style={styles.avatar}>

                <Ionicons
                  name={
                    effectiveRole === 'admin'
                      ? 'shield-checkmark'
                      : 'person'
                  }
                  size={42}
                  color={colors.primary}
                />

              </View>

              <Text style={styles.profileName}>
                {profile.name}
              </Text>

              <Text style={styles.profileRole}>
                {
                  effectiveRole === 'admin'
                    ? 'Profil administrateur'
                    : 'Profil d’écoute'
                }
              </Text>

            </Pressable>
          );
        })}

        {/* Formulaire d'ajout de profil */}
        {isCreating ? (
          <View style={styles.createCard}>
            <Text style={styles.createTitle}>
              Nouveau profil
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Nom du profil"
              placeholderTextColor={colors.textSecondary}
              value={newProfileName}
              onChangeText={setNewProfileName}
              autoFocus
            />

            {error !== '' && (
              <Text style={styles.errorText}>
                {error}
              </Text>
            )}

            <View style={styles.createActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setIsCreating(false);
                  setNewProfileName('');
                  setError('');
                }}
                disabled={submitting}
              >
                <Text style={styles.cancelButtonText}>
                  Annuler
                </Text>
              </Pressable>

              <Pressable
                style={styles.confirmButton}
                onPress={handleCreateProfile}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmButtonText}>
                    Créer
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            style={styles.addProfileButton}
            onPress={() => setIsCreating(true)}
            accessibilityRole="button"
          >
            <Ionicons
              name="add-circle-outline"
              size={22}
              color={colors.primary}
            />

            <Text style={styles.addProfileText}>
              Ajouter un profil
            </Text>
          </Pressable>
        )}

        {/* Retour à la connexion */}
        <Pressable
          style={styles.logoutButton}
          onPress={logout}
          accessibilityRole="button"
        >

          <Ionicons
            name="arrow-back-outline"
            size={20}
            color={colors.textSecondary}
          />

          <Text style={styles.logoutText}>
            Retour à la connexion
          </Text>

        </Pressable>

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
      flexGrow: 1,
      justifyContent: 'center',
      padding: 25,
    },

    header: {
      alignItems: 'center',
      marginBottom: 35,
    },

    logo: {
      color: colors.primary,
      fontSize: 32,
      fontWeight: 'bold',
      marginTop: 10,
    },

    title: {
      color: colors.text,
      fontSize: 30,
      fontWeight: 'bold',
      textAlign: 'center',
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 15,
      textAlign: 'center',
      marginTop: 10,
      marginBottom: 30,
    },

    profileCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      alignItems: 'center',
      padding: 25,
      marginBottom: 18,
    },

    avatar: {
      width: 85,
      height: 85,
      borderRadius: 45,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 15,
    },

    profileName: {
      color: colors.text,
      fontSize: 19,
      fontWeight: 'bold',
    },

    profileRole: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 7,
    },

    addProfileButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 14,
      padding: 15,
      gap: 8,
      marginBottom: 10,
    },

    addProfileText: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: '600',
    },

    createCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 20,
      marginBottom: 15,
      gap: 12,
    },

    createTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: 'bold',
    },

    input: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 48,
      color: colors.text,
      fontSize: 15,
    },

    errorText: {
      color: colors.error,
      fontSize: 13,
    },

    createActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      marginTop: 4,
    },

    cancelButton: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 10,
    },

    cancelButtonText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },

    confirmButton: {
      backgroundColor: colors.primary,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 10,
      minWidth: 80,
      alignItems: 'center',
    },

    confirmButtonText: {
      color: colors.background === '#F5F5F5' ? '#FFFFFF' : '#121212',
      fontSize: 14,
      fontWeight: 'bold',
    },

    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: 15,
      marginTop: 15,
    },

    logoutText: {
      color: colors.textSecondary,
      fontSize: 14,
    },

  });