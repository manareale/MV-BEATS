import { useState, useRef, useMemo } from 'react';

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
    ActivityIndicator,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

// Composants
import AnimatedFeedback from '../components/AnimatedFeedback';

// ==========================================
// ECRAN DE CREATION DE PLAYLIST
// ==========================================

export default function CreatePlaylistScreen() {
    const router = useRouter();

    const { colors } = useTheme();

    const {
        createPlaylist,
        refreshLibrary,
    } = useLibrary();

    const styles = useMemo(
        () => createStyles(colors),
        [colors]
    );

    // ==========================================
    // ETATS DU FORMULAIRE
    // ==========================================

    const [name, setName] = useState('');

    const [description, setDescription] =
        useState('');

    const [error, setError] = useState('');

    const [isCreating, setIsCreating] =
        useState(false);

    // Protection immediate contre les doubles clics
    const creatingRef = useRef(false);

    const createdRef = useRef(false);

    // ==========================================
    // CONFIRMATION ANIMEE
    // ==========================================

    const [successVisible, setSuccessVisible] =
        useState(false);

    const [createdPlaylistName, setCreatedPlaylistName] =
        useState('');

    const [createdPlaylistId, setCreatedPlaylistId] =
        useState(null);

    const [creationWarning, setCreationWarning] =
        useState(null);

    const formDisabled =
        isCreating || successVisible;

    // ==========================================
    // RETOUR A LA PAGE PRECEDENTE
    // ==========================================

    const handleBack = () => {
        if (creatingRef.current) {
            return;
        }

        Keyboard.dismiss();

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/playlists');
        }
    };

    // ==========================================
    // MODIFICATION DES CHAMPS
    // ==========================================

    const handleNameChange = (value) => {
        setName(value);
        setError('');
    };

    const handleDescriptionChange = (value) => {
        setDescription(value);
        setError('');
    };

    // ==========================================
    // CREATION ASYNCHRONE DE LA PLAYLIST
    // ==========================================

    const handleCreate = async () => {
        // Empêcher plusieurs créations simultanées
        if (
            creatingRef.current ||
            createdRef.current ||
            successVisible
        ) {
            return;
        }

        setError('');
        setCreationWarning(null);

        const cleanName = name.trim();

        const cleanDescription =
            description.trim();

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

        // Verrouiller le formulaire
        creatingRef.current = true;

        setIsCreating(true);

        Keyboard.dismiss();

        try {
            // Enregistrement dans SQLite
            // via LibraryContext

            const result = await createPlaylist(
                cleanName,
                cleanDescription
            );

            // Vérification du résultat
            if (!result?.success) {
                setError(
                    result?.message ||
                    'Impossible de créer la playlist.'
                );

                return;
            }

            // La playlist est enregistrée localement.
            // Empêcher une nouvelle création.

            createdRef.current = true;

            // Récupérer l'identifiant local SQLite

            const localId =
                result.playlist?.localId ??
                result.playlist?.id ??
                result.playlistId ??
                null;

            setCreatedPlaylistId(
                localId != null
                    ? String(localId)
                    : null
            );

            setCreatedPlaylistName(
                result.playlist?.name ||
                cleanName
            );

            // Une écriture SQLite peut réussir
            // même si le rechargement React échoue.

            setCreationWarning(
                result.warning ?? null
            );

            // Afficher la confirmation animée

            setSuccessVisible(true);

        } catch (exception) {
            console.warn(
                '[CreatePlaylist] Erreur :',
                exception
            );

            setError(
                exception?.message ||
                'Une erreur est survenue pendant la création.'
            );

        } finally {
            creatingRef.current = false;

            setIsCreating(false);
        }
    };

    // ==========================================
    // OUVERTURE DE LA PLAYLIST CREEE
    // ==========================================

    const navigateToPlaylist = () => {
        if (createdPlaylistId != null) {
            router.replace({
                pathname: '/playlist/[id]',
                params: {
                    id: createdPlaylistId,
                },
            });

            return;
        }

        router.replace('/playlists');
    };

    // ==========================================
    // FERMETURE DE LA CONFIRMATION
    // ==========================================

    const handleCloseSuccess = async () => {
        if (creatingRef.current) {
            return;
        }

        creatingRef.current = true;

        try {
            // Réessayer la lecture SQLite si
            // le premier rechargement a échoué.

            if (creationWarning) {
                const refreshed =
                    await refreshLibrary();

                if (!refreshed) {
                    Alert.alert(
                        'Playlist enregistrée',
                        'La playlist a été enregistrée localement, mais la bibliothèque doit être actualisée.',
                        [
                            {
                                text: 'OK',
                                onPress: () => {
                                    setSuccessVisible(false);

                                    router.replace(
                                        '/playlists'
                                    );
                                },
                            },
                        ],
                        {
                            cancelable: false,
                        }
                    );

                    return;
                }
            }

            setSuccessVisible(false);

            navigateToPlaylist();

        } catch (exception) {
            console.warn(
                '[CreatePlaylist] Actualisation :',
                exception
            );

            setSuccessVisible(false);

            router.replace('/playlists');

        } finally {
            creatingRef.current = false;
        }
    };

    // ==========================================
    // INTERFACE PRINCIPALE
    // ==========================================

    return (
        <SafeAreaView style={styles.container}>

            {/* En-tête */}

            <View style={styles.header}>

                <Pressable
                    style={[
                        styles.headerButton,
                        formDisabled &&
                            styles.disabledButton,
                    ]}
                    onPress={handleBack}
                    disabled={formDisabled}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                    accessibilityState={{
                        disabled: formDisabled,
                    }}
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

                            formDisabled
                                ? styles.disabledInput
                                : null,
                        ]}
                        placeholder="Ex. Chill Music"
                        placeholderTextColor={
                            colors.textSecondary
                        }
                        value={name}
                        onChangeText={handleNameChange}
                        maxLength={50}
                        editable={!formDisabled}
                        autoCapitalize="sentences"
                        accessibilityLabel="Nom de la playlist"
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

                            formDisabled
                                ? styles.disabledInput
                                : null,
                        ]}
                        placeholder="Décris ta playlist..."
                        placeholderTextColor={
                            colors.textSecondary
                        }
                        value={description}
                        onChangeText={
                            handleDescriptionChange
                        }
                        maxLength={200}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        editable={!formDisabled}
                        accessibilityLabel="Description de la playlist"
                    />

                    <Text style={styles.counter}>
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
                                size={22}
                                color={colors.error}
                            />

                            <Text style={styles.errorText}>
                                {error}
                            </Text>

                        </View>

                    )}

                    {/* Information sur le stockage local */}

                    <View style={styles.infoContainer}>

                        <Ionicons
                            name="cloud-offline-outline"
                            size={22}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.infoText}>
                            Tu peux créer une playlist même
                            sans connexion Internet.
                        </Text>

                    </View>

                    {/* Bouton de création */}

                    <Pressable
                        style={({ pressed }) => [
                            styles.createButton,
                            {
                                opacity: formDisabled
                                    ? 0.5
                                    : pressed
                                        ? 0.7
                                        : 1,
                            },
                        ]}
                        onPress={handleCreate}
                        disabled={formDisabled}
                        accessibilityRole="button"
                        accessibilityLabel="Créer la playlist"
                        accessibilityState={{
                            disabled: formDisabled,
                            busy: isCreating,
                        }}
                    >

                        {isCreating ? (

                            <ActivityIndicator
                                size="small"
                                color={colors.background}
                            />

                        ) : (

                            <Ionicons
                                name="add-circle-outline"
                                size={24}
                                color={colors.background}
                            />

                        )}

                        <Text style={styles.createButtonText}>
                            {isCreating
                                ? 'Création en cours...'
                                : 'Créer la playlist'}
                        </Text>

                    </Pressable>

                    {/* Bouton Annuler */}

                    <Pressable
                        style={[
                            styles.cancelButton,
                            formDisabled &&
                                styles.disabledButton,
                        ]}
                        onPress={handleBack}
                        disabled={formDisabled}
                        accessibilityRole="button"
                        accessibilityState={{
                            disabled: formDisabled,
                        }}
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
                    'a été enregistrée sur ton appareil.' +
                    (
                        creationWarning
                            ? `\n\n${creationWarning}`
                            : ''
                    )
                }
                buttonText="Voir ma playlist"
                onClose={handleCloseSuccess}
            />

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

        // En-tête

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

        // Pochette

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

        // Formulaire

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
            minHeight: 54,
        },

        inputError: {
            borderColor: colors.error,
        },

        disabledInput: {
            opacity: 0.6,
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

        // Erreurs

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

        // Information offline

        infoContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            marginBottom: 15,
            gap: 10,
        },

        infoText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

        // Boutons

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

        disabledButton: {
            opacity: 0.5,
        },

    });