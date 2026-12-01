
import { useState } from 'react';

import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    StyleSheet,
    KeyboardAvoidingView,
    Keyboard,
    Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

import AnimatedFeedback from '../components/AnimatedFeedback';

export default function CreatePlaylistScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    const { createPlaylist } = useLibrary();

    const styles = createStyles(colors);

    // Informations du formulaire
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');

    // Gestion de la confirmation animée
    const [successVisible, setSuccessVisible] =
        useState(false);

    const [createdPlaylistName, setCreatedPlaylistName] =
        useState('');

    // Retour à la page précédente
    const handleBack = () => {

        if (router.canGoBack()) {

            router.back();

        } else {

            router.replace('/playlists');

        }

    };

    // Création de la playlist
    const handleCreate = () => {

        if (successVisible) {
            return;
        }

        setError('');

        const cleanName = name.trim();

        const cleanDescription = description.trim();

        // Validation du nom
        if (!cleanName) {

            setError(
                'Le nom de la playlist est obligatoire.'
            );

            return;

        }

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

        // Créer la playlist dans LibraryContext
        const result = createPlaylist(
            cleanName,
            cleanDescription
        );

        if (!result.success) {

            setError(
                result.message ||
                'Impossible de créer la playlist.'
            );

            return;

        }

        // Fermer le clavier
        Keyboard.dismiss();

        // Afficher la confirmation animée
        setCreatedPlaylistName(cleanName);

        setSuccessVisible(true);

    };

    // Fermer la confirmation
    const handleCloseSuccess = () => {

        setSuccessVisible(false);

        handleBack();

    };

    return (

        <SafeAreaView style={styles.container}>

            {/* En-tête */}
            <View style={styles.header}>

                <Pressable
                    style={styles.headerButton}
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
                    Nouvelle playlist
                </Text>

                <View style={styles.headerButton} />

            </View>

            <KeyboardAvoidingView
                style={styles.keyboardContainer}
                behavior={
                    Platform.OS === 'ios'
                        ? 'padding'
                        : undefined
                }
            >

                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >

                    {/* Pochette temporaire */}
                    <View style={styles.cover}>

                        <Ionicons
                            name="musical-notes"
                            size={65}
                            color="#FFFFFF"
                        />

                    </View>

                    <Text style={styles.title}>
                        Crée ta playlist
                    </Text>

                    <Text style={styles.subtitle}>
                        Regroupe tes chansons préférées
                        dans une collection personnalisée.
                    </Text>

                    {/* Nom */}
                    <Text style={styles.label}>
                        Nom de la playlist *
                    </Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Ex. Chill Music"
                        placeholderTextColor={
                            colors.textSecondary
                        }
                        value={name}
                        onChangeText={setName}
                        maxLength={50}
                    />

                    <Text style={styles.counter}>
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
                        placeholder="Décris ta playlist..."
                        placeholderTextColor={
                            colors.textSecondary
                        }
                        value={description}
                        onChangeText={setDescription}
                        maxLength={200}
                        multiline
                        textAlignVertical="top"
                    />

                    <Text style={styles.counter}>
                        {description.length}/200
                    </Text>

                    {/* Message d'erreur */}
                    {error !== '' && (

                        <View style={styles.errorContainer}>

                            <Ionicons
                                name="alert-circle-outline"
                                size={22}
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
                                opacity: pressed
                                    ? 0.7
                                    : 1,
                            },
                        ]}
                        onPress={handleCreate}
                        disabled={successVisible}
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="add-circle-outline"
                            size={24}
                            color={colors.background}
                        />

                        <Text style={styles.createButtonText}>
                            Créer la playlist
                        </Text>

                    </Pressable>

                    {/* Bouton annuler */}
                    <Pressable
                        style={styles.cancelButton}
                        onPress={handleBack}
                        accessibilityRole="button"
                    >

                        <Text style={styles.cancelButtonText}>
                            Annuler
                        </Text>

                    </Pressable>

                </ScrollView>

            </KeyboardAvoidingView>

            {/* Confirmation animée */}
            <AnimatedFeedback
                visible={successVisible}
                title="Playlist créée !"
                message={
                    `La playlist "${createdPlaylistName}" ` +
                    `a été créée avec succès.`
                }
                buttonText="Terminer"
                onClose={handleCloseSuccess}
            />

        </SafeAreaView>

    );

}

const createStyles = (colors) => StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 10,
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
        fontSize: 19,
        fontWeight: '600',
        textAlign: 'center',
    },

    keyboardContainer: {
        flex: 1,
    },

    content: {
        padding: 20,
        paddingBottom: 40,
    },

    cover: {
        width: 140,
        height: 140,
        borderRadius: 20,
        backgroundColor: '#6339B8',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginBottom: 25,
    },

    title: {
        color: colors.text,
        fontSize: 26,
        fontWeight: 'bold',
        textAlign: 'center',
    },

    subtitle: {
        color: colors.textSecondary,
        fontSize: 15,
        lineHeight: 22,
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 30,
    },

    label: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 10,
    },

    input: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 15,
        fontSize: 16,
        color: colors.text,
    },

    descriptionInput: {
        minHeight: 110,
    },

    counter: {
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
        marginBottom: 20,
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
        paddingVertical: 16,
        gap: 10,
        marginTop: 10,
    },

    createButtonText: {
        color: colors.background,
        fontSize: 16,
        fontWeight: 'bold',
    },

    cancelButton: {
        alignItems: 'center',
        paddingVertical: 18,
    },

    cancelButtonText: {
        color: colors.textSecondary,
        fontSize: 15,
        fontWeight: '600',
    },

});
