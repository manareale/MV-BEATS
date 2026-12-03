import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

export default function SelectionProfil() {
  const { colors } = useTheme();
  const {
    profiles,
    selectProfile,
    createProfile,
    refreshProfiles,
    logout,
  } = useAuth();

  const styles = createStyles(colors);

  const [newProfileName, setNewProfileName] = useState('');
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoadingProfiles(true);
        await refreshProfiles();
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger les profils.'
          );
        }
      } finally {
        if (active) {
          setLoadingProfiles(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshProfiles]);

  const handleCreateProfile = async () => {
    const clean = newProfileName.trim();
    if (!clean) {
      setError('Entre un nom de profil.');
      return;
    }

    try {
      setCreating(true);
      setError('');
      await createProfile(clean);
      setNewProfileName('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la création du profil.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Logo */}
        <View style={styles.header}>
          <Ionicons
            name="headset"
            size={65}
            color={colors.primary}
          />
          <Text style={styles.logo}>MV Beats</Text>
        </View>

        <Text style={styles.title}>Qui écoute ?</Text>
        <Text style={styles.subtitle}>
          Sélectionne ton profil
        </Text>

        {loadingProfiles ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginVertical: 24 }}
          />
        ) : (
          profiles.map((item) => (
            <Pressable
              key={item.id}
              style={styles.profileCard}
              onPress={() => selectProfile(item)}
              accessibilityRole="button"
              accessibilityLabel={`Sélectionner ${item.name}`}
            >
              <View style={styles.avatar}>
                <Ionicons
                  name={
                    item.role === 'admin'
                      ? 'shield-checkmark'
                      : 'person'
                  }
                  size={42}
                  color={colors.primary}
                />
              </View>

              <Text style={styles.profileName}>
                {item.name}
              </Text>

              <Text style={styles.profileRole}>
                {item.role === 'admin'
                  ? 'Profil administrateur'
                  : 'Profil standard'}
              </Text>
            </Pressable>
          ))
        )}

        {/* Création d'un profil */}
        <View style={styles.createBox}>
          <Text style={styles.createLabel}>
            Nouveau profil
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Nom du profil (ex. Manare)"
            placeholderTextColor={colors.textSecondary}
            value={newProfileName}
            onChangeText={setNewProfileName}
          />
          <Pressable
            style={styles.createButton}
            onPress={handleCreateProfile}
            disabled={creating}
            accessibilityRole="button"
          >
            <Text style={styles.createButtonText}>
              {creating ? 'Création...' : 'Créer et sélectionner'}
            </Text>
          </Pressable>
        </View>

        {error !== '' && (
          <Text style={styles.errorText}>{error}</Text>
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
    createBox: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 18,
      marginTop: 8,
      gap: 12,
    },
    createLabel: {
      color: colors.text,
      fontSize: 15,
      fontWeight: 'bold',
    },
    input: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
      fontSize: 15,
    },
    createButton: {
      backgroundColor: colors.primary,
      borderRadius: 24,
      alignItems: 'center',
      paddingVertical: 13,
    },
    createButtonText: {
      color:
        colors.background === '#F5F5F5'
          ? '#FFFFFF'
          : '#121212',
      fontSize: 15,
      fontWeight: 'bold',
    },
    errorText: {
      color: colors.error,
      fontSize: 13,
      marginTop: 12,
      textAlign: 'center',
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