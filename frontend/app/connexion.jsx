import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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

export default function Connexion() {
  const { colors } = useTheme();
  const { login, signUp } = useAuth();

  const styles = createStyles(colors);

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');

    if (!email.trim() || !password) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    if (isRegisterMode && !displayName.trim()) {
      setError('Veuillez entrer un nom affiché.');
      return;
    }

    if (isRegisterMode && password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    try {
      setSubmitting(true);
      const result = isRegisterMode
        ? await signUp(email, password, displayName)
        : await login(email, password);

      if (!result?.success) {
        setError(
          result?.message ||
            (isRegisterMode
              ? 'Impossible de créer le compte.'
              : 'Courriel ou mot de passe incorrect.')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Une erreur est survenue.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Ionicons name="headset" size={80} color={colors.primary} />
            <Text style={styles.logo}>MV Beats</Text>
            <Text style={styles.subtitle}>Ton univers musical</Text>
          </View>

          <Text style={styles.title}>
            {isRegisterMode ? 'Créer un compte' : 'Connexion'}
          </Text>

          {isRegisterMode && (
            <>
              <Text style={styles.label}>Nom affiché</Text>
              <View style={styles.inputContainer}>
                <Ionicons
                  name="person-outline"
                  size={22}
                  color={colors.textSecondary}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Ton prénom ou pseudo"
                  placeholderTextColor={colors.textSecondary}
                  value={displayName}
                  onChangeText={setDisplayName}
                  autoCapitalize="words"
                />
              </View>
            </>
          )}

          <Text style={styles.label}>Adresse courriel</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="mail-outline"
              size={22}
              color={colors.textSecondary}
            />
            <TextInput
              style={styles.input}
              placeholder="exemple@email.com"
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="lock-closed-outline"
              size={22}
              color={colors.textSecondary}
            />
            <TextInput
              style={styles.input}
              placeholder={
                isRegisterMode
                  ? 'Mot de passe (min. 6 caractères)'
                  : 'Mot de passe'
              }
              placeholderTextColor={colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              accessibilityRole="button"
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={22}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          {error !== '' && (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={colors.error}
              />
              <Text style={styles.error}>{error}</Text>
            </View>
          )}

          <Pressable
            style={styles.button}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>
              {submitting
                ? isRegisterMode
                  ? 'Création...'
                  : 'Connexion...'
                : isRegisterMode
                  ? 'Créer mon compte'
                  : 'Se connecter'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.switchModeButton}
            onPress={() => {
              setError('');
              setIsRegisterMode((prev) => !prev);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.switchModeText}>
              {isRegisterMode
                ? 'Déjà un compte ? Se connecter'
                : 'Pas encore de compte ? Créer un compte'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
    logoContainer: {
      alignItems: 'center',
      marginBottom: 40,
    },
    logo: {
      fontSize: 36,
      fontWeight: 'bold',
      color: colors.primary,
      marginTop: 12,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 15,
      marginTop: 8,
    },
    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: 'bold',
      marginBottom: 25,
    },
    label: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 8,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 15,
      height: 58,
      marginBottom: 20,
      gap: 12,
    },
    input: {
      flex: 1,
      color: colors.text,
      fontSize: 15,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 15,
    },
    error: {
      flex: 1,
      color: colors.error,
      fontSize: 13,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 30,
      alignItems: 'center',
      padding: 17,
      marginTop: 10,
    },
    buttonText: {
      color:
        colors.background === '#F5F5F5' ? '#FFFFFF' : '#121212',
      fontSize: 16,
      fontWeight: 'bold',
    },
    switchModeButton: {
      alignItems: 'center',
      paddingVertical: 16,
      marginTop: 12,
    },
    switchModeText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '600',
    },
  });