import React, {
    useState,
    useEffect,
    useRef,
} from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
    useRouter,
    useLocalSearchParams,
} from 'expo-router';

import { useTheme } from '../../../contexts/ThemeContext';
import { useAuth } from '../../../contexts/AuthContext';

import AdminHeader from '../../../components/admin/AdminHeader';

import {
    fetchUsers,
    updateUser,
} from '../../../services/users.api';

// ==========================================
// 1. CHAMP NON MODIFIABLE
// ==========================================

function ReadOnlyField({
    label,
    value,
    icon,
    colors,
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

            <View
                style={[
                    styles.readOnlyInput,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                <Ionicons
                    name={icon}
                    size={21}
                    color={colors.textSecondary}
                />

                <Text
                    selectable
                    style={[
                        styles.readOnlyText,
                        { color: colors.textSecondary },
                    ]}
                >
                    {value}
                </Text>

                <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={colors.textSecondary}
                />
            </View>
        </View>
    );
}

// ==========================================
// 2. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminEditUserScreen() {
    const router = useRouter();

    const { id } = useLocalSearchParams();

    const { colors } = useTheme();

    const {
        user,
        token,
        handleSessionExpired,
    } = useAuth();

    const primary =
        colors.primary ?? '#1DB954';

    const danger =
        colors.error ?? '#EF4444';

    const isAdmin =
        String(user?.role ?? '').toUpperCase()
        === 'ADMIN';

    const userId = Array.isArray(id)
        ? Number(id[0])
        : Number(id);

    const validId =
        Number.isSafeInteger(userId) &&
        userId > 0;

    // ======================================
    // 3. ÉTATS
    // ======================================

    const [selectedUser, setSelectedUser] =
        useState(null);

    const [displayName, setDisplayName] =
        useState('');

    const [loading, setLoading] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState(null);

    const [formError, setFormError] =
        useState(null);

    const [reloadKey, setReloadKey] =
        useState(0);

    const submitLock = useRef(false);
    const mountedRef = useRef(false);

    const sessionExpiredRef =
        useRef(handleSessionExpired);

    sessionExpiredRef.current =
        handleSessionExpired;

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // ======================================
    // 4. CHARGER L'UTILISATEUR
    // ======================================

    useEffect(() => {
        if (!isAdmin || !token) {
            return;
        }

        if (!validId) {
            setError(
                'Identifiant utilisateur invalide.'
            );

            setLoading(false);
            return;
        }

        let active = true;

        const loadUser = async () => {
            setLoading(true);
            setError(null);
            setFormError(null);
            setSelectedUser(null);

            try {
                // GET /users
                const users = await fetchUsers({
                    token,
                });

                // Recherche par identifiant.
                const foundUser = users.find(
                    (item) => item.id === userId
                );

                if (!active) {
                    return;
                }

                if (!foundUser) {
                    setError(
                        'Utilisateur introuvable.'
                    );

                    return;
                }

                setSelectedUser(foundUser);

                // Préremplir le formulaire.
                setDisplayName(
                    foundUser.displayName ?? ''
                );

            } catch (err) {
                if (!active) {
                    return;
                }

                if (err?.status === 401) {
                    sessionExpiredRef.current?.(
                        token
                    );

                    return;
                }

                setError(
                    err?.message ??
                    "Impossible de charger l'utilisateur."
                );

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadUser();

        return () => {
            active = false;
        };

    }, [
        userId,
        validId,
        isAdmin,
        token,
        reloadKey,
    ]);

    // ======================================
    // 5. NAVIGATION
    // ======================================

    const goBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/admin/utilisateurs');
        }
    };

    const hasChanges =
        selectedUser !== null &&
        displayName.trim() !==
            String(
                selectedUser.displayName ?? ''
            ).trim();

    const handleCancel = () => {
        if (submitLock.current) {
            return;
        }

        if (!hasChanges) {
            goBack();
            return;
        }

        Alert.alert(
            'Annuler les modifications ?',
            'Les modifications non enregistrées seront perdues.',
            [
                {
                    text: 'Continuer',
                    style: 'cancel',
                },
                {
                    text: 'Quitter',
                    style: 'destructive',
                    onPress: goBack,
                },
            ]
        );
    };

    // ======================================
    // 6. VALIDATION ET ENREGISTREMENT
    // ======================================

    const handleSubmit = async () => {
        if (
            !isAdmin ||
            !token ||
            !validId ||
            !selectedUser ||
            submitLock.current
        ) {
            return;
        }

        const name = displayName.trim();

        setFormError(null);

        if (!name) {
            setFormError(
                "Le nom d'affichage est obligatoire."
            );

            return;
        }

        if (name.length > 100) {
            setFormError(
                'Le nom ne doit pas dépasser 100 caractères.'
            );

            return;
        }

        if (!hasChanges) {
            return;
        }

        submitLock.current = true;

        setSubmitting(true);

        let success = false;

        try {
            // PUT /users/:id
            await updateUser(
                userId,
                {
                    displayName: name,
                },
                { token }
            );

            success = true;

            if (!mountedRef.current) {
                return;
            }

            Alert.alert(
                'Utilisateur modifié',
                `Le nom d'affichage a été remplacé par « ${name} ».`,
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            if (mountedRef.current) {
                                goBack();
                            }
                        },
                    },
                ],
                { cancelable: false }
            );

        } catch (err) {
            if (err?.status === 401) {
                sessionExpiredRef.current?.(
                    token
                );

                return;
            }

            if (!mountedRef.current) {
                return;
            }

            const message =
                err?.message ??
                "Impossible de modifier l'utilisateur.";

            setFormError(message);

            Alert.alert(
                'Erreur',
                message
            );

        } finally {
            if (!success) {
                submitLock.current = false;

                if (mountedRef.current) {
                    setSubmitting(false);
                }
            }
        }
    };

    // ======================================
    // 7. PROTECTION ADMINISTRATEUR
    // ======================================

    if (!isAdmin || !token) {
        return (
            <SafeAreaView
                style={[
                    styles.container,
                    {
                        backgroundColor:
                            colors.background,
                    },
                ]}
            >
                <AdminHeader title="Accès refusé" />

                <View style={styles.center}>
                    <Ionicons
                        name="lock-closed-outline"
                        size={55}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.messageTitle,
                            { color: colors.text },
                        ]}
                    >
                        Accès refusé
                    </Text>

                    <Text
                        style={[
                            styles.message,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        Cette section est réservée
                        aux administrateurs.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    // ======================================
    // 8. INFORMATIONS VISUELLES
    // ======================================

    const selectedIsAdmin =
        selectedUser?.role === 'ADMIN';

    const isCurrentUser =
        selectedUser !== null &&
        String(selectedUser.id) ===
            String(user?.id);

    const avatarColor = selectedIsAdmin
        ? '#A78BFA'
        : primary;

    const statusColor = selectedUser?.isActive
        ? '#22C55E'
        : danger;

    const canSubmit =
        hasChanges &&
        displayName.trim().length > 0 &&
        displayName.trim().length <= 100 &&
        !submitting;

    // ======================================
    // 9. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            style={[
                styles.container,
                {
                    backgroundColor: colors.background,
                },
            ]}
        >
            <AdminHeader
                title="Modifier un utilisateur"
                onBack={handleCancel}
            />

            {loading ? (

                /* CHARGEMENT */

                <View style={styles.center}>
                    <ActivityIndicator
                        size="large"
                        color={primary}
                    />

                    <Text
                        style={[
                            styles.message,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        Chargement de l'utilisateur...
                    </Text>
                </View>

            ) : error || !selectedUser ? (

                /* ERREUR */

                <View style={styles.center}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={55}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.messageTitle,
                            { color: colors.text },
                        ]}
                    >
                        Une erreur est survenue
                    </Text>

                    <Text
                        style={[
                            styles.message,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        {error ??
                            'Utilisateur introuvable.'}
                    </Text>

                    {validId && (
                        <TouchableOpacity
                            onPress={() =>
                                setReloadKey(
                                    (value) => value + 1
                                )
                            }
                            style={[
                                styles.submitButton,
                                {
                                    backgroundColor:
                                        primary,
                                },
                            ]}
                        >
                            <Ionicons
                                name="refresh-outline"
                                size={21}
                                color="#FFFFFF"
                            />

                            <Text style={styles.submitText}>
                                Réessayer
                            </Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={goBack}
                    >
                        <Text
                            style={[
                                styles.cancelText,
                                { color: primary },
                            ]}
                        >
                            Retour aux utilisateurs
                        </Text>
                    </TouchableOpacity>
                </View>

            ) : (

                /* FORMULAIRE */

                <KeyboardAvoidingView
                    style={styles.container}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : undefined
                    }
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={
                            styles.content
                        }
                    >
                        {/* CARTE UTILISATEUR */}

                        <View
                            style={[
                                styles.profileCard,
                                {
                                    backgroundColor:
                                        colors.surface,

                                    borderColor:
                                        colors.border,
                                },
                            ]}
                        >
                            <View
                                style={[
                                    styles.avatar,
                                    {
                                        backgroundColor:
                                            `${avatarColor}20`,
                                    },
                                ]}
                            >
                                <Ionicons
                                    name={
                                        selectedIsAdmin
                                            ? 'shield-checkmark'
                                            : 'person'
                                    }
                                    size={42}
                                    color={avatarColor}
                                />
                            </View>

                            <Text
                                style={[
                                    styles.profileName,
                                    { color: colors.text },
                                ]}
                            >
                                {selectedUser.displayName}

                                {isCurrentUser
                                    ? ' (Vous)'
                                    : ''}
                            </Text>

                            <Text
                                style={[
                                    styles.profileEmail,
                                    {
                                        color:
                                            colors.textSecondary,
                                    },
                                ]}
                            >
                                {selectedUser.email}
                            </Text>

                            <View style={styles.badges}>
                                <View
                                    style={[
                                        styles.badge,
                                        {
                                            backgroundColor:
                                                `${avatarColor}20`,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            {
                                                color:
                                                    avatarColor,
                                            },
                                        ]}
                                    >
                                        {selectedUser.role}
                                    </Text>
                                </View>

                                <View
                                    style={[
                                        styles.badge,
                                        {
                                            backgroundColor:
                                                `${statusColor}20`,
                                        },
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.statusDot,
                                            {
                                                backgroundColor:
                                                    statusColor,
                                            },
                                        ]}
                                    />

                                    <Text
                                        style={[
                                            styles.badgeText,
                                            {
                                                color:
                                                    statusColor,
                                            },
                                        ]}
                                    >
                                        {selectedUser.isActive
                                            ? 'Actif'
                                            : 'Inactif'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* INFORMATIONS MODIFIABLES */}

                        <Text
                            style={[
                                styles.sectionTitle,
                                { color: colors.text },
                            ]}
                        >
                            Informations personnelles
                        </Text>

                        <View style={styles.field}>
                            <Text
                                style={[
                                    styles.label,
                                    { color: colors.text },
                                ]}
                            >
                                Nom d'affichage *
                            </Text>

                            <View
                                style={[
                                    styles.inputContainer,
                                    {
                                        backgroundColor:
                                            colors.surface,

                                        borderColor: formError
                                            ? danger
                                            : colors.border,
                                    },
                                ]}
                            >
                                <Ionicons
                                    name="person-outline"
                                    size={22}
                                    color={primary}
                                />

                                <TextInput
                                    value={displayName}
                                    onChangeText={(value) => {
                                        setDisplayName(value);
                                        setFormError(null);
                                    }}
                                    editable={!submitting}
                                    maxLength={100}
                                    autoCapitalize="words"
                                    placeholder="Nom de l'utilisateur"
                                    placeholderTextColor={
                                        colors.textSecondary
                                    }
                                    style={[
                                        styles.input,
                                        {
                                            color: colors.text,
                                        },
                                    ]}
                                />
                            </View>

                            <Text
                                style={[
                                    styles.counter,
                                    {
                                        color:
                                            colors.textSecondary,
                                    },
                                ]}
                            >
                                {displayName.length}/100
                            </Text>
                        </View>

                        {/* INFORMATIONS PROTÉGÉES */}

                        <Text
                            style={[
                                styles.sectionTitle,
                                { color: colors.text },
                            ]}
                        >
                            Informations du compte
                        </Text>

                        <ReadOnlyField
                            label="Identifiant"
                            value={String(selectedUser.id)}
                            icon="finger-print-outline"
                            colors={colors}
                        />

                        <ReadOnlyField
                            label="Adresse courriel"
                            value={selectedUser.email}
                            icon="mail-outline"
                            colors={colors}
                        />

                        <ReadOnlyField
                            label="Rôle"
                            value={
                                selectedIsAdmin
                                    ? 'Administrateur'
                                    : 'Client'
                            }
                            icon="shield-outline"
                            colors={colors}
                        />

                        <ReadOnlyField
                            label="Statut du compte"
                            value={
                                selectedUser.isActive
                                    ? 'Actif'
                                    : 'Inactif'
                            }
                            icon="checkmark-circle-outline"
                            colors={colors}
                        />

                        {/* INFORMATION DE SÉCURITÉ */}

                        <View
                            style={[
                                styles.infoBox,
                                {
                                    backgroundColor:
                                        colors.surface,

                                    borderColor:
                                        colors.border,
                                },
                            ]}
                        >
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={25}
                                color={primary}
                            />

                            <Text
                                style={[
                                    styles.infoText,
                                    {
                                        color:
                                            colors.textSecondary,
                                    },
                                ]}
                            >
                                Pour des raisons de sécurité,
                                seul le nom d'affichage peut
                                être modifié depuis cette
                                interface.
                            </Text>
                        </View>

                        {/* MESSAGE D'ERREUR */}

                        {formError && (
                            <View
                                style={[
                                    styles.errorBox,
                                    {
                                        backgroundColor:
                                            `${danger}15`,

                                        borderColor: danger,
                                    },
                                ]}
                            >
                                <Ionicons
                                    name="alert-circle-outline"
                                    size={21}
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

                        {/* ENREGISTRER */}

                        <TouchableOpacity
                            activeOpacity={0.8}
                            disabled={!canSubmit}
                            onPress={handleSubmit}
                            style={[
                                styles.submitButton,
                                {
                                    backgroundColor: primary,

                                    opacity: canSubmit
                                        ? 1
                                        : 0.45,
                                },
                            ]}
                        >
                            {submitting ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            ) : (
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={23}
                                    color="#FFFFFF"
                                />
                            )}

                            <Text style={styles.submitText}>
                                {submitting
                                    ? 'Enregistrement...'
                                    : 'Enregistrer les modifications'}
                            </Text>
                        </TouchableOpacity>

                        {/* ANNULER */}

                        <TouchableOpacity
                            disabled={submitting}
                            onPress={handleCancel}
                            style={[
                                styles.cancelButton,
                                {
                                    borderColor: colors.border,

                                    opacity: submitting
                                        ? 0.5
                                        : 1,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.cancelText,
                                    { color: colors.text },
                                ]}
                            >
                                Annuler
                            </Text>
                        </TouchableOpacity>

                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </SafeAreaView>
    );
}

// ==========================================
// 10. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    content: {
        padding: 20,
        paddingBottom: 40,
        gap: 18,
    },

    profileCard: {
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 18,
        padding: 23,
        gap: 10,
    },

    avatar: {
        width: 90,
        height: 90,
        borderRadius: 45,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 5,
    },

    profileName: {
        fontSize: 21,
        fontWeight: '700',
        textAlign: 'center',
    },

    profileEmail: {
        fontSize: 13,
        textAlign: 'center',
    },

    badges: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 8,
        marginTop: 5,
    },

    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 6,
    },

    badgeText: {
        fontSize: 11,
        fontWeight: '700',
    },

    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },

    sectionTitle: {
        fontSize: 19,
        fontWeight: '700',
        marginTop: 5,
    },

    field: {
        gap: 8,
    },

    label: {
        fontSize: 14,
        fontWeight: '600',
    },

    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 54,
        paddingHorizontal: 14,
        gap: 12,
    },

    input: {
        flex: 1,
        fontSize: 15,
        paddingVertical: 14,
    },

    counter: {
        fontSize: 11,
        textAlign: 'right',
    },

    readOnlyInput: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 54,
        paddingHorizontal: 14,
        paddingVertical: 13,
        gap: 12,
    },

    readOnlyText: {
        flex: 1,
        fontSize: 14,
    },

    infoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 15,
        gap: 12,
    },

    infoText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 19,
    },

    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 13,
        gap: 10,
    },

    errorText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 20,
    },

    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 13,
        minHeight: 54,
        paddingHorizontal: 15,
        paddingVertical: 14,
        gap: 10,
    },

    submitText: {
        flexShrink: 1,
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
        textAlign: 'center',
    },

    cancelButton: {
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderRadius: 13,
        minHeight: 50,
        padding: 13,
    },

    cancelText: {
        fontSize: 14,
        fontWeight: '600',
    },

    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 25,
        gap: 15,
    },

    messageTitle: {
        fontSize: 19,
        fontWeight: '700',
        textAlign: 'center',
    },

    message: {
        fontSize: 14,
        lineHeight: 22,
        textAlign: 'center',
    },
});