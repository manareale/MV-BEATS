import React, {
    useState,
    useEffect,
    useMemo,
    useRef,
} from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    FlatList,
    Image,
    Modal,
    ActivityIndicator,
    StyleSheet,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';

import {
    createSong,
    SONG_CATEGORIES,
} from '../../services/songs.api';

import {
    fetchArtists,
} from '../../services/artists.api';

// ==========================================
// 1. CONSTANTES ET VALIDATION
// ==========================================

const CATEGORY_LABELS = {
    hiphop: 'Hip-hop',
    jazz: 'Jazz',
    rock: 'Rock',
    pop: 'Pop',
    electronic: 'Électronique',
    ambient: 'Ambient',
    classical: 'Classique',
    reggae: 'Reggae',
};

function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function isValidUrl(value) {
    try {
        const url = new URL(value.trim());

        return (
            ['http:', 'https:'].includes(url.protocol) &&
            Boolean(url.hostname)
        );
    } catch {
        return false;
    }
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        Number(value.slice(0, 4)) >= 1000 &&
        date.toISOString().slice(0, 10) === value
    );
}

// ==========================================
// 2. COMPOSANT CHAMP DE SAISIE
// ==========================================

function FormInput({
    label,
    value,
    onChangeText,
    placeholder,
    colors,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
    maxLength,
    editable = true,
}) {
    return (
        <View style={styles.field}>
            <Text
                style={[
                    styles.label,
                    { color: colors.text },
                ]}
            >
                {label}
            </Text>

            <TextInput
                style={[
                    styles.input,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                    },
                ]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={colors.textSecondary}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                autoCorrect={false}
                maxLength={maxLength}
                editable={editable}
                accessibilityLabel={label}
            />
        </View>
    );
}

// ==========================================
// 3. COMPOSANT SÉLECTEUR
// ==========================================

function FormSelector({
    label,
    value,
    placeholder,
    onPress,
    colors,
    disabled = false,
}) {
    return (
        <View style={styles.field}>
            <Text
                style={[
                    styles.label,
                    { color: colors.text },
                ]}
            >
                {label}
            </Text>

            <TouchableOpacity
                style={[
                    styles.selector,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: disabled ? 0.5 : 1,
                    },
                ]}
                onPress={onPress}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={label}
            >
                <Text
                    style={[
                        styles.selectorText,
                        {
                            color: value
                                ? colors.text
                                : colors.textSecondary,
                        },
                    ]}
                    numberOfLines={1}
                >
                    {value || placeholder}
                </Text>

                <Ionicons
                    name="chevron-down"
                    size={21}
                    color={colors.textSecondary}
                />
            </TouchableOpacity>
        </View>
    );
}

// ==========================================
// 4. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminAddSongScreen() {
    const router = useRouter();
    const { colors } = useTheme();

    const {
        user,
        token,
        handleSessionExpired,
    } = useAuth();

    const primary = colors.primary ?? '#1DB954';
    const danger = colors.error ?? '#EF4444';

    const isAdmin =
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

    // ======================================
    // 5. ÉTATS DU FORMULAIRE
    // ======================================

    const [title, setTitle] = useState('');
    const [selectedArtist, setSelectedArtist] = useState(null);
    const [category, setCategory] = useState('');
    const [duration, setDuration] = useState('');
    const [audioUrl, setAudioUrl] = useState('');
    const [coverUri, setCoverUri] = useState('');
    const [releaseDate, setReleaseDate] = useState('');

    // Liste des artistes.
    const [artists, setArtists] = useState([]);
    const [artistsLoading, setArtistsLoading] = useState(true);
    const [artistsError, setArtistsError] = useState(null);
    const [artistSearch, setArtistSearch] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    // Fenêtres de sélection.
    const [artistModalVisible, setArtistModalVisible] =
        useState(false);

    const [categoryModalVisible, setCategoryModalVisible] =
        useState(false);

    // Gestion de l'enregistrement.
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState(null);
    const [failedCover, setFailedCover] = useState(null);

    const submitLock = useRef(false);
    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // ======================================
    // 6. CHARGER LES ARTISTES
    // ======================================

    useEffect(() => {
        if (!isAdmin || !token) {
            return;
        }

        let active = true;

        const loadArtists = async () => {
            setArtistsLoading(true);
            setArtistsError(null);

            try {
                const data = await fetchArtists();

                if (active) {
                    setArtists(data);
                }
            } catch (error) {
                if (active) {
                    setArtistsError(
                        error?.message ??
                        'Impossible de charger les artistes.'
                    );
                }
            } finally {
                if (active) {
                    setArtistsLoading(false);
                }
            }
        };

        loadArtists();

        return () => {
            active = false;
        };
    }, [isAdmin, token, reloadKey]);

    // ======================================
    // 7. RECHERCHE DES ARTISTES
    // ======================================

    const filteredArtists = useMemo(() => {
        const query = normalizeText(artistSearch);

        if (!query) {
            return artists;
        }

        return artists.filter((artist) =>
            normalizeText(artist.name).includes(query)
        );
    }, [artists, artistSearch]);

    // ======================================
    // 8. SÉLECTION DES VALEURS
    // ======================================

    const selectArtist = (artist) => {
        setSelectedArtist(artist);
        setArtistModalVisible(false);
        setArtistSearch('');
        setFormError(null);
    };

    const selectCategory = (value) => {
        setCategory(value);
        setCategoryModalVisible(false);
        setFormError(null);
    };

    // ======================================
    // 9. VALIDATION DU FORMULAIRE
    // ======================================

    const validateForm = () => {
        if (!title.trim()) {
            return 'Le titre de la chanson est obligatoire.';
        }

        if (title.trim().length > 255) {
            return 'Le titre ne doit pas dépasser 255 caractères.';
        }

        if (!selectedArtist?.id) {
            return 'Veuillez sélectionner un artiste.';
        }

        if (
            category &&
            !SONG_CATEGORIES.includes(category)
        ) {
            return 'La catégorie sélectionnée est invalide.';
        }

        if (duration.trim()) {
            const seconds = Number(duration);

            if (
                !/^\d+$/.test(duration.trim()) ||
                !Number.isInteger(seconds) ||
                seconds <= 0 ||
                seconds > 4294967295
            ) {
                return 'La durée doit être un nombre entier positif.';
            }
        }

        // Une chanson doit pouvoir être écoutée.
        if (!audioUrl.trim()) {
            return "L'URL audio est obligatoire.";
        }

        if (!isValidUrl(audioUrl)) {
            return "L'URL audio doit être une adresse HTTP ou HTTPS valide.";
        }

        // Une pochette est demandée pour chaque ajout.
        if (!coverUri.trim()) {
            return "L'URL de la pochette est obligatoire.";
        }

        if (!isValidUrl(coverUri)) {
            return "L'URL de la pochette est invalide.";
        }

        if (
            releaseDate.trim() &&
            !isValidDate(releaseDate.trim())
        ) {
            return 'La date doit être valide et respecter le format AAAA-MM-JJ.';
        }

        return null;
    };

    // ======================================
    // 10. ENREGISTRER LA CHANSON
    // ======================================

    const handleSubmit = async () => {
        if (
            !isAdmin ||
            !token ||
            submitLock.current
        ) {
            return;
        }

        setFormError(null);

        const validationError = validateForm();

        if (validationError) {
            setFormError(validationError);

            Alert.alert(
                'Formulaire incomplet',
                validationError
            );

            return;
        }

        submitLock.current = true;
        setSubmitting(true);

        let success = false;

        try {
            // Préparation des données pour l'API.
            const payload = {
                title: title.trim(),
                artistId: selectedArtist.id,
                category: category || null,

                duration: duration.trim()
                    ? Number(duration)
                    : null,

                audioUrl: audioUrl.trim(),
                coverUri: coverUri.trim(),

                releaseDate:
                    releaseDate.trim() || null,
            };

            // POST /songs
            await createSong(payload, { token });

            success = true;

            if (!mountedRef.current) {
                return;
            }

            Alert.alert(
                'Chanson ajoutée',
                `« ${title.trim()} » a été ajoutée au catalogue.`,
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            if (mountedRef.current) {
                                router.replace('/admin/chansons');
                            }
                        },
                    },
                ],
                { cancelable: false }
            );
        } catch (error) {
            if (!mountedRef.current) {
                return;
            }

            if (error?.status === 401) {
                handleSessionExpired?.(token);
                return;
            }

            const message =
                error?.message ??
                "Impossible d'ajouter la chanson.";

            setFormError(message);

            Alert.alert(
                "Erreur d'enregistrement",
                message
            );
        } finally {
            // En cas de succès, garde le formulaire verrouillé
            // jusqu'au retour au catalogue.
            if (!success) {
                submitLock.current = false;

                if (mountedRef.current) {
                    setSubmitting(false);
                }
            }
        }
    };

    // ======================================
    // 11. APERÇU DE LA POCHETTE
    // ======================================

    const validCover =
        coverUri.trim() !== '' &&
        isValidUrl(coverUri);

    const showCover =
        validCover &&
        failedCover !== coverUri.trim();

    // ======================================
    // 12. PROTECTION ADMINISTRATEUR
    // ======================================

    if (!isAdmin || !token) {
        return (
            <SafeAreaView
                style={[
                    styles.container,
                    { backgroundColor: colors.background },
                ]}
            >
                <AdminHeader title="Accès refusé" />

                <View style={styles.center}>
                    <Ionicons
                        name="lock-closed-outline"
                        size={50}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.centerText,
                            { color: colors.text },
                        ]}
                    >
                        Vous ne disposez pas des autorisations
                        nécessaires.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    // ======================================
    // 13. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="Ajouter une chanson" />

            <KeyboardAvoidingView
                style={styles.container}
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
                    {/* INTRODUCTION */}

                    <Text
                        style={[
                            styles.title,
                            { color: colors.text },
                        ]}
                    >
                        Nouvelle chanson
                    </Text>

                    <Text
                        style={[
                            styles.subtitle,
                            { color: colors.textSecondary },
                        ]}
                    >
                        Ajoutez une chanson au catalogue
                        musical de MV Beats.
                    </Text>

                    {/* APERÇU DE LA POCHETTE */}

                    <View style={styles.previewSection}>
                        <View
                            style={[
                                styles.coverPreview,
                                {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                },
                            ]}
                        >
                            {showCover ? (
                                <Image
                                    source={{
                                        uri: coverUri.trim(),
                                    }}
                                    style={styles.coverImage}
                                    resizeMode="cover"
                                    onError={() =>
                                        setFailedCover(
                                            coverUri.trim()
                                        )
                                    }
                                />
                            ) : (
                                <>
                                    <Ionicons
                                        name="image-outline"
                                        size={42}
                                        color={primary}
                                    />

                                    <Text
                                        style={[
                                            styles.previewText,
                                            {
                                                color: colors.textSecondary,
                                            },
                                        ]}
                                    >
                                        Aperçu pochette
                                    </Text>
                                </>
                            )}
                        </View>

                        {validCover &&
                            failedCover === coverUri.trim() && (
                                <Text
                                    style={[
                                        styles.previewError,
                                        { color: danger },
                                    ]}
                                >
                                    Impossible de charger cette image.
                                </Text>
                            )}
                    </View>

                    {/* TITRE */}

                    <FormInput
                        label="Titre de la chanson *"
                        value={title}
                        onChangeText={setTitle}
                        placeholder="Ex. Midnight Dreams"
                        colors={colors}
                        maxLength={255}
                        editable={!submitting}
                    />

                    {/* ARTISTE */}

                    <FormSelector
                        label="Artiste *"
                        value={selectedArtist?.name}
                        placeholder={
                            artistsLoading
                                ? 'Chargement des artistes...'
                                : 'Sélectionner un artiste'
                        }
                        onPress={() =>
                            setArtistModalVisible(true)
                        }
                        colors={colors}
                        disabled={
                            artistsLoading ||
                            submitting ||
                            Boolean(artistsError)
                        }
                    />

                    {artistsLoading && (
                        <ActivityIndicator
                            size="small"
                            color={primary}
                            style={styles.artistLoader}
                        />
                    )}

                    {artistsError && (
                        <View
                            style={[
                                styles.errorCard,
                                {
                                    borderColor: danger,
                                    backgroundColor: `${danger}15`,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.errorText,
                                    { color: danger },
                                ]}
                            >
                                {artistsError}
                            </Text>

                            <TouchableOpacity
                                onPress={() =>
                                    setReloadKey((value) => value + 1)
                                }
                            >
                                <Ionicons
                                    name="refresh"
                                    size={24}
                                    color={danger}
                                />
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* CATÉGORIE */}

                    <FormSelector
                        label="Catégorie"
                        value={CATEGORY_LABELS[category]}
                        placeholder="Sélectionner une catégorie"
                        onPress={() =>
                            setCategoryModalVisible(true)
                        }
                        colors={colors}
                        disabled={submitting}
                    />

                    {/* DURÉE */}

                    <FormInput
                        label="Durée en secondes"
                        value={duration}
                        onChangeText={setDuration}
                        placeholder="Ex. 240"
                        keyboardType="number-pad"
                        colors={colors}
                        maxLength={10}
                        editable={!submitting}
                    />

                    <Text
                        style={[
                            styles.helperText,
                            { color: colors.textSecondary },
                        ]}
                    >
                        Exemple : 240 secondes = 4 minutes.
                    </Text>

                    {/* URL AUDIO */}

                    <FormInput
                        label="URL audio *"
                        value={audioUrl}
                        onChangeText={setAudioUrl}
                        placeholder="https://exemple.com/audio.mp3"
                        keyboardType="url"
                        autoCapitalize="none"
                        colors={colors}
                        editable={!submitting}
                    />

                    {/* URL POCHETTE */}

                    <FormInput
                        label="URL de la pochette *"
                        value={coverUri}
                        onChangeText={(value) => {
                            setCoverUri(value);
                            setFailedCover(null);
                        }}
                        placeholder="https://exemple.com/image.jpg"
                        keyboardType="url"
                        autoCapitalize="none"
                        colors={colors}
                        editable={!submitting}
                    />

                    {/* DATE DE SORTIE */}

                    <FormInput
                        label="Date de sortie"
                        value={releaseDate}
                        onChangeText={setReleaseDate}
                        placeholder="AAAA-MM-JJ"
                        autoCapitalize="none"
                        maxLength={10}
                        colors={colors}
                        editable={!submitting}
                    />

                    {/* ERREUR DU FORMULAIRE */}

                    {formError && (
                        <View
                            style={[
                                styles.errorCard,
                                {
                                    backgroundColor: `${danger}15`,
                                    borderColor: danger,
                                },
                            ]}
                        >
                            <Ionicons
                                name="alert-circle-outline"
                                size={23}
                                color={danger}
                            />

                            <Text
                                style={[
                                    styles.errorText,
                                    { color: danger },
                                ]}
                            >
                                {formError}
                            </Text>
                        </View>
                    )}

                    {/* ENREGISTREMENT */}

                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            {
                                backgroundColor: primary,
                                opacity:
                                    submitting ||
                                    artistsLoading ||
                                    artists.length === 0
                                        ? 0.5
                                        : 1,
                            },
                        ]}
                        onPress={handleSubmit}
                        disabled={
                            submitting ||
                            artistsLoading ||
                            artists.length === 0
                        }
                        accessibilityRole="button"
                    >
                        {submitting ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={25}
                                color="#FFFFFF"
                            />
                        )}

                        <Text style={styles.submitText}>
                            {submitting
                                ? 'Enregistrement...'
                                : 'Enregistrer la chanson'}
                        </Text>
                    </TouchableOpacity>

                    <Text
                        style={[
                            styles.requiredText,
                            { color: colors.textSecondary },
                        ]}
                    >
                        * Champs obligatoires
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* ==================================
                14. MODAL DE SÉLECTION D'ARTISTE
            ================================== */}

            <Modal
                visible={artistModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() =>
                    setArtistModalVisible(false)
                }
            >
                <SafeAreaView
                    style={[
                        styles.container,
                        { backgroundColor: colors.background },
                    ]}
                >
                    <AdminHeader
                        title="Choisir un artiste"
                        onBack={() =>
                            setArtistModalVisible(false)
                        }
                    />

                    <View style={styles.modalContent}>
                        <View
                            style={[
                                styles.searchContainer,
                                {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                },
                            ]}
                        >
                            <Ionicons
                                name="search-outline"
                                size={22}
                                color={colors.textSecondary}
                            />

                            <TextInput
                                style={[
                                    styles.searchInput,
                                    { color: colors.text },
                                ]}
                                placeholder="Rechercher un artiste..."
                                placeholderTextColor={
                                    colors.textSecondary
                                }
                                value={artistSearch}
                                onChangeText={setArtistSearch}
                                autoCorrect={false}
                            />

                            {artistSearch !== '' && (
                                <TouchableOpacity
                                    onPress={() =>
                                        setArtistSearch('')
                                    }
                                >
                                    <Ionicons
                                        name="close-circle"
                                        size={21}
                                        color={colors.textSecondary}
                                    />
                                </TouchableOpacity>
                            )}
                        </View>

                        <Text
                            style={[
                                styles.resultCount,
                                { color: colors.textSecondary },
                            ]}
                        >
                            {filteredArtists.length} artiste(s)
                        </Text>

                        <FlatList
                            data={filteredArtists}
                            keyExtractor={(item) =>
                                String(item.id)
                            }
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={
                                styles.modalList
                            }
                            renderItem={({ item }) => {
                                const selected =
                                    selectedArtist?.id === item.id;

                                return (
                                    <TouchableOpacity
                                        style={[
                                            styles.optionCard,
                                            {
                                                backgroundColor:
                                                    colors.surface,
                                                borderColor: selected
                                                    ? primary
                                                    : colors.border,
                                            },
                                        ]}
                                        onPress={() =>
                                            selectArtist(item)
                                        }
                                    >
                                        <View
                                            style={[
                                                styles.artistIcon,
                                                {
                                                    backgroundColor:
                                                        `${primary}20`,
                                                },
                                            ]}
                                        >
                                            <Ionicons
                                                name="mic-outline"
                                                size={24}
                                                color={primary}
                                            />
                                        </View>

                                        <Text
                                            style={[
                                                styles.optionText,
                                                {
                                                    color: colors.text,
                                                },
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {item.name}
                                        </Text>

                                        {selected && (
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={23}
                                                color={primary}
                                            />
                                        )}
                                    </TouchableOpacity>
                                );
                            }}
                            ListEmptyComponent={
                                <Text
                                    style={[
                                        styles.centerText,
                                        {
                                            color: colors.textSecondary,
                                        },
                                    ]}
                                >
                                    Aucun artiste trouvé.
                                </Text>
                            }
                        />
                    </View>
                </SafeAreaView>
            </Modal>

            {/* ==================================
                15. MODAL DES CATÉGORIES
            ================================== */}

            <Modal
                visible={categoryModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() =>
                    setCategoryModalVisible(false)
                }
            >
                <SafeAreaView
                    style={[
                        styles.container,
                        { backgroundColor: colors.background },
                    ]}
                >
                    <AdminHeader
                        title="Choisir une catégorie"
                        onBack={() =>
                            setCategoryModalVisible(false)
                        }
                    />

                    <ScrollView
                        contentContainerStyle={
                            styles.categoryContent
                        }
                    >
                        {['', ...SONG_CATEGORIES].map(
                            (value) => {
                                const selected =
                                    category === value;

                                return (
                                    <TouchableOpacity
                                        key={value || 'none'}
                                        style={[
                                            styles.optionCard,
                                            {
                                                backgroundColor:
                                                    colors.surface,
                                                borderColor: selected
                                                    ? primary
                                                    : colors.border,
                                            },
                                        ]}
                                        onPress={() =>
                                            selectCategory(value)
                                        }
                                    >
                                        <Ionicons
                                            name="musical-notes-outline"
                                            size={23}
                                            color={primary}
                                        />

                                        <Text
                                            style={[
                                                styles.optionText,
                                                {
                                                    color: colors.text,
                                                },
                                            ]}
                                        >
                                            {CATEGORY_LABELS[value] ??
                                                'Sans catégorie'}
                                        </Text>

                                        {selected && (
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={23}
                                                color={primary}
                                            />
                                        )}
                                    </TouchableOpacity>
                                );
                            }
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

// ==========================================
// 16. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    content: {
        padding: 20,
        paddingBottom: 35,
    },

    title: {
        fontSize: 26,
        fontWeight: '800',
        marginBottom: 8,
    },

    subtitle: {
        fontSize: 14,
        lineHeight: 21,
        marginBottom: 22,
    },

    previewSection: {
        alignItems: 'center',
        marginBottom: 25,
    },

    coverPreview: {
        width: 145,
        height: 145,
        borderRadius: 18,
        borderWidth: 1,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },

    coverImage: {
        width: '100%',
        height: '100%',
    },

    previewText: {
        fontSize: 12,
    },

    previewError: {
        fontSize: 12,
        marginTop: 10,
        textAlign: 'center',
    },

    field: {
        marginBottom: 18,
    },

    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 9,
    },

    input: {
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 52,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
    },

    selector: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 52,
        paddingHorizontal: 14,
        gap: 10,
    },

    selectorText: {
        flex: 1,
        fontSize: 14,
    },

    helperText: {
        fontSize: 12,
        marginTop: -10,
        marginBottom: 18,
    },

    artistLoader: {
        marginBottom: 15,
    },

    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        minHeight: 56,
        padding: 15,
        gap: 10,
        marginTop: 10,
    },

    submitText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    requiredText: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 15,
    },

    errorCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 13,
        gap: 10,
        marginBottom: 15,
    },

    errorText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 19,
    },

    modalContent: {
        flex: 1,
        padding: 20,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 52,
        paddingHorizontal: 14,
        gap: 10,
        marginBottom: 15,
    },

    searchInput: {
        flex: 1,
        fontSize: 14,
    },

    resultCount: {
        fontSize: 12,
        marginBottom: 14,
    },

    modalList: {
        paddingBottom: 20,
    },

    categoryContent: {
        padding: 20,
        paddingBottom: 30,
    },

    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 13,
        minHeight: 60,
        marginBottom: 10,
        gap: 12,
    },

    optionText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
    },

    artistIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },

    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        gap: 15,
    },

    centerText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 21,
        padding: 15,
    },
});