import React, {
    useState,
    useRef,
    useEffect,
} from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Alert,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

// ==========================================
// 1. VALIDATION
// ==========================================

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
// 2. CHAMP RÉUTILISABLE
// ==========================================

function FormInput({
    label,
    value,
    onChangeText,
    placeholder,
    colors,
    editable,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
    maxLength,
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
                editable={editable}
                maxLength={maxLength}
                accessibilityLabel={label}
            />
        </View>
    );
}

// ==========================================
// 3. FORMULAIRE PRINCIPAL
// ==========================================

export default function ArtistForm({
    initialValues = {},
    onSubmit,
    submitLabel = "Enregistrer l'artiste",
    heading = 'Nouvel artiste',
    description = 'Ajoutez un artiste au catalogue de MV Beats.',
}) {
    const { colors } = useTheme();

    const primary = colors.primary ?? '#1DB954';
    const danger = colors.error ?? '#EF4444';

    // ======================================
    // 4. ÉTATS DU FORMULAIRE
    // ======================================

    const [name, setName] = useState(
        initialValues.name ?? ''
    );

    const [image, setImage] = useState(
        initialValues.image ??
        initialValues.imageUri ??
        ''
    );

    const [website, setWebsite] = useState(
        initialValues.website ?? ''
    );

    const [joinDate, setJoinDate] = useState(
        String(
            initialValues.joinDate ??
            initialValues.joindate ??
            ''
        ).slice(0, 10)
    );

    const [shortUrl, setShortUrl] = useState(
        initialValues.shortUrl ??
        initialValues.shorturl ??
        ''
    );

    const [shareUrl, setShareUrl] = useState(
        initialValues.shareUrl ??
        initialValues.shareurl ??
        ''
    );

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [failedImage, setFailedImage] = useState(null);

    const submitLock = useRef(false);
    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // ======================================
    // 5. VALIDATION DES CHAMPS
    // ======================================

    const validateForm = () => {
        if (!name.trim()) {
            return "Le nom de l'artiste est obligatoire.";
        }

        if (name.trim().length > 255) {
            return 'Le nom ne doit pas dépasser 255 caractères.';
        }

        const urls = [
            {
                value: image,
                label: "L'URL de l'image",
            },
            {
                value: website,
                label: 'Le site web',
            },
            {
                value: shortUrl,
                label: 'Le lien court',
            },
            {
                value: shareUrl,
                label: 'Le lien de partage',
            },
        ];

        for (const field of urls) {
            if (
                field.value.trim() &&
                !isValidUrl(field.value)
            ) {
                return `${field.label} doit être une URL HTTP ou HTTPS valide.`;
            }
        }

        if (
            joinDate.trim() &&
            !isValidDate(joinDate.trim())
        ) {
            return 'La date doit être valide et respecter le format AAAA-MM-JJ.';
        }

        return null;
    };

    // ======================================
    // 6. ENREGISTREMENT
    // ======================================

    const handleSubmit = async () => {
        if (submitLock.current) {
            return;
        }

        setError(null);

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);

            Alert.alert(
                'Formulaire invalide',
                validationError
            );

            return;
        }

        submitLock.current = true;
        setSubmitting(true);

        let success = false;

        try {
            // Les noms des propriétés correspondent
            // aux champs attendus par le backend.
            const payload = {
                name: name.trim(),

                image:
                    image.trim() || null,

                website:
                    website.trim() || null,

                joindate:
                    joinDate.trim() || null,

                shorturl:
                    shortUrl.trim() || null,

                shareurl:
                    shareUrl.trim() || null,
            };

            // L'écran parent décide s'il faut
            // créer ou modifier un artiste.
            await onSubmit(payload);

            success = true;

        } catch (err) {
            if (!mountedRef.current) {
                return;
            }

            // L'écran parent gère la session expirée.
            if (err?.status === 401) {
                return;
            }

            const message =
                err?.message ??
                "Impossible d'enregistrer l'artiste.";

            setError(message);

            Alert.alert(
                "Erreur d'enregistrement",
                message
            );

        } finally {
            // Après un succès, le formulaire reste
            // verrouillé jusqu'à la navigation.
            if (!success) {
                submitLock.current = false;

                if (mountedRef.current) {
                    setSubmitting(false);
                }
            }
        }
    };

    // ======================================
    // 7. APERÇU DE L'IMAGE
    // ======================================

    const validImage =
        image.trim() !== '' &&
        isValidUrl(image);

    const showImage =
        validImage &&
        failedImage !== image.trim();

    // ======================================
    // 8. INTERFACE
    // ======================================

    return (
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
                    {heading}
                </Text>

                <Text
                    style={[
                        styles.subtitle,
                        { color: colors.textSecondary },
                    ]}
                >
                    {description}
                </Text>

                {/* IMAGE DE L'ARTISTE */}

                <View style={styles.previewSection}>
                    <View
                        style={[
                            styles.avatar,
                            {
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                            },
                        ]}
                    >
                        {showImage ? (
                            <Image
                                source={{
                                    uri: image.trim(),
                                }}
                                style={styles.avatarImage}
                                resizeMode="cover"
                                onError={() =>
                                    setFailedImage(image.trim())
                                }
                            />
                        ) : (
                            <>
                                <Ionicons
                                    name="mic-outline"
                                    size={45}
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
                                    Photo artiste
                                </Text>
                            </>
                        )}
                    </View>

                    {validImage &&
                        failedImage === image.trim() && (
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

                {/* NOM */}

                <FormInput
                    label="Nom de l'artiste *"
                    value={name}
                    onChangeText={setName}
                    placeholder="Ex. Blue Horizon"
                    colors={colors}
                    editable={!submitting}
                    maxLength={255}
                />

                {/* IMAGE */}

                <FormInput
                    label="URL de l'image"
                    value={image}
                    onChangeText={(value) => {
                        setImage(value);
                        setFailedImage(null);
                    }}
                    placeholder="https://exemple.com/artiste.jpg"
                    colors={colors}
                    keyboardType="url"
                    autoCapitalize="none"
                    editable={!submitting}
                />

                {/* SITE WEB */}

                <FormInput
                    label="Site web"
                    value={website}
                    onChangeText={setWebsite}
                    placeholder="https://exemple.com"
                    colors={colors}
                    keyboardType="url"
                    autoCapitalize="none"
                    editable={!submitting}
                />

                {/* DATE D'INSCRIPTION */}

                <FormInput
                    label="Date d'inscription"
                    value={joinDate}
                    onChangeText={setJoinDate}
                    placeholder="AAAA-MM-JJ"
                    colors={colors}
                    autoCapitalize="none"
                    editable={!submitting}
                    maxLength={10}
                />

                {/* LIEN COURT */}

                <FormInput
                    label="Lien court"
                    value={shortUrl}
                    onChangeText={setShortUrl}
                    placeholder="https://..."
                    colors={colors}
                    keyboardType="url"
                    autoCapitalize="none"
                    editable={!submitting}
                />

                {/* LIEN DE PARTAGE */}

                <FormInput
                    label="Lien de partage"
                    value={shareUrl}
                    onChangeText={setShareUrl}
                    placeholder="https://..."
                    colors={colors}
                    keyboardType="url"
                    autoCapitalize="none"
                    editable={!submitting}
                />

                {/* MESSAGE D'ERREUR */}

                {error && (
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
                            {error}
                        </Text>
                    </View>
                )}

                {/* BOUTON ENREGISTRER */}

                <TouchableOpacity
                    style={[
                        styles.submitButton,
                        {
                            backgroundColor: primary,
                            opacity: submitting ? 0.5 : 1,
                        },
                    ]}
                    onPress={handleSubmit}
                    disabled={submitting}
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
                            : submitLabel}
                    </Text>
                </TouchableOpacity>

                <Text
                    style={[
                        styles.requiredText,
                        { color: colors.textSecondary },
                    ]}
                >
                    * Champ obligatoire
                </Text>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

// ==========================================
// 9. STYLES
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
        marginBottom: 25,
    },

    previewSection: {
        alignItems: 'center',
        marginBottom: 25,
    },

    avatar: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 1,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },

    avatarImage: {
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
});