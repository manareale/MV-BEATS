
// app/parametres.jsx

import { useState, useRef } from 'react';

import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
    Modal,
    TextInput,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { themes } from '../constants/themes';

// ==========================================
// THEMES DISPONIBLES
// ==========================================

const themeOptions = [
    {
        id: 'light',
        icon: 'sunny-outline',
    },
    {
        id: 'dark',
        icon: 'moon-outline',
    },
    {
        id: 'midnight',
        icon: 'sparkles-outline',
    },
];

// ==========================================
// ECRAN PARAMETRES
// ==========================================

export default function SettingsScreen() {

    const router = useRouter();

    const {
        colors,
        themeName,
        changeTheme,
    } = useTheme();

    const {
        user,
        profile,
        switchProfile,
        logout,
        deleteAccount,
        isDeletingAccount,
    } = useAuth();

    // ======================================
    // ETATS DE SUPPRESSION
    // ======================================

    const [deleteModalVisible, setDeleteModalVisible] =
        useState(false);

    const [password, setPassword] =
        useState('');

    const [showPassword, setShowPassword] =
        useState(false);

    const [deleteError, setDeleteError] =
        useState('');

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const submitLockRef = useRef(false);

    const isClient =
        String(user?.role ?? '').toUpperCase()
        === 'CLIENT';

    const isBusy =
        isDeletingAccount || isSubmitting;

    const styles = createStyles(colors);

    // ======================================
    // RETOUR
    // ======================================

    const handleBack = () => {

        if (isBusy || submitLockRef.current) {
            return;
        }

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }
    };

    // ======================================
    // CHANGEMENT DE PROFIL
    // ======================================

    const handleSwitchProfile = () => {

        if (isBusy || submitLockRef.current) {
            return;
        }

        const result = switchProfile();

        if (!result.success) {
            Alert.alert(
                'Erreur',
                result.message ||
                'Impossible de changer de profil.'
            );
        }

        // Stack.Protected gère la redirection.
    };

    // ======================================
    // DECONNEXION
    // ======================================

    const handleLogout = () => {

        if (isBusy || submitLockRef.current) {
            return;
        }

        Alert.alert(
            'Déconnexion',
            'Voulez-vous vraiment vous déconnecter ?',
            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Se déconnecter',
                    style: 'destructive',
                    onPress: async () => {

                        const result = await logout();

                        if (result?.success === false) {
                            Alert.alert(
                                'Erreur',
                                result.message ||
                                'Impossible de se déconnecter.'
                            );
                        }
                    },
                },
            ],
            {
                cancelable: true,
            }
        );
    };

    // ======================================
    // OUVRIR LA FENETRE DE SUPPRESSION
    // ======================================

    const openDeleteModal = () => {

        if (
            !isClient ||
            isBusy ||
            submitLockRef.current
        ) {
            return;
        }

        setPassword('');
        setShowPassword(false);
        setDeleteError('');
        setDeleteModalVisible(true);
    };

    // ======================================
    // FERMER LA FENETRE
    // ======================================

    const closeDeleteModal = () => {

        if (isBusy || submitLockRef.current) {
            return;
        }

        setPassword('');
        setShowPassword(false);
        setDeleteError('');
        setDeleteModalVisible(false);
    };

    // ======================================
    // SUPPRIMER LE COMPTE
    // ======================================

    const handleDeleteAccount = async () => {

        // Protéger le compte administrateur.
        if (!isClient) {
            setDeleteError(
                'Ce compte ne peut pas être supprimé.'
            );
            return;
        }

        // Empêcher les doubles soumissions.
        if (isBusy || submitLockRef.current) {
            return;
        }

        // Vérifier le mot de passe.
        if (password.length === 0) {
            setDeleteError(
                'Veuillez saisir votre mot de passe.'
            );
            return;
        }

        submitLockRef.current = true;

        setIsSubmitting(true);
        setDeleteError('');
        setShowPassword(false);

        try {

            // Appeler AuthContext.
            const result = await deleteAccount(
                password
            );

            // Effacer le mot de passe après la demande.
            setPassword('');

            // ==================================
            // SUPPRESSION REUSSIE
            // ==================================

            if (result?.success) {

                setDeleteModalVisible(false);

                if (result.localCleanup === false) {

                    Alert.alert(
                        'Compte supprimé',
                        'Votre compte a été supprimé du serveur, mais certaines données locales n’ont pas pu être nettoyées.'
                    );

                } else {

                    Alert.alert(
                        'Compte supprimé',
                        'Votre compte a été supprimé définitivement.'
                    );
                }

                // AuthContext efface la session.
                // Stack.Protected redirige automatiquement
                // vers la page de connexion.

                return;
            }

            // ==================================
            // RESULTAT INCERTAIN
            // ==================================

            if (result?.uncertain) {

                setDeleteError(
                    result.message ||
                    'Impossible de confirmer la suppression. Vérifiez votre connexion.'
                );

                return;
            }

            // ==================================
            // MOT DE PASSE INCORRECT
            // ==================================

            if (result?.code === 'INVALID_PASSWORD') {

                setDeleteError(
                    'Le mot de passe est incorrect.'
                );

                return;
            }

            // ==================================
            // AUTRE ERREUR
            // ==================================

            setDeleteError(
                result?.message ||
                'Impossible de supprimer votre compte.'
            );

        } catch (error) {

            setPassword('');

            setDeleteError(
                error?.message ||
                'Une erreur inattendue est survenue.'
            );

        } finally {

            submitLockRef.current = false;

            setIsSubmitting(false);
        }
    };

    // ======================================
    // INTERFACE
    // ======================================

    return (
        <SafeAreaView style={styles.container}>

            {/* EN-TETE */}

            <View style={styles.header}>

                <Pressable
                    style={[
                        styles.backButton,
                        isBusy && styles.disabledButton,
                    ]}
                    onPress={handleBack}
                    disabled={isBusy}
                    accessibilityRole="button"
                    accessibilityLabel="Retour au profil"
                >
                    <Ionicons
                        name="arrow-back"
                        size={26}
                        color={colors.text}
                    />
                </Pressable>

                <Text style={styles.pageTitle}>
                    Paramètres
                </Text>

            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* ==================================
                    MON COMPTE
                ================================== */}

                <Text style={styles.sectionTitle}>
                    Mon compte
                </Text>

                <View style={styles.card}>

                    <View style={styles.accountRow}>

                        <View style={styles.avatar}>
                            <Ionicons
                                name="person-outline"
                                size={28}
                                color={colors.primary}
                            />
                        </View>

                        <View style={styles.rowContent}>

                            <Text style={styles.rowTitle}>
                                {user?.displayName ||
                                    'Utilisateur'}
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                {user?.email ||
                                    'Courriel indisponible'}
                            </Text>

                        </View>

                    </View>

                    <View style={styles.divider} />

                    {/* Profil actif */}

                    <View style={styles.row}>

                        <Ionicons
                            name="person-circle-outline"
                            size={24}
                            color={colors.primary}
                        />

                        <View style={styles.rowContent}>

                            <Text style={styles.rowTitle}>
                                Profil actif
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                {profile?.name ||
                                    'Aucun profil'}
                            </Text>

                        </View>

                    </View>

                    <View style={styles.divider} />

                    {/* Changer de profil */}

                    <Pressable
                        style={({ pressed }) => [
                            styles.row,
                            {
                                opacity:
                                    pressed || isBusy
                                        ? 0.6
                                        : 1,
                            },
                        ]}
                        onPress={handleSwitchProfile}
                        disabled={isBusy}
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="people-outline"
                            size={24}
                            color={colors.primary}
                        />

                        <Text style={styles.rowTitle}>
                            Changer de profil
                        </Text>

                        <View style={styles.spacer} />

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color={colors.textSecondary}
                        />

                    </Pressable>

                </View>

                {/* ==================================
                    APPARENCE
                ================================== */}

                <Text style={styles.sectionTitle}>
                    Apparence
                </Text>

                <Text style={styles.description}>
                    Personnalisez votre expérience musicale.
                </Text>

                <View style={styles.themeContainer}>

                    {themeOptions.map((option) => {

                        const isActive =
                            themeName === option.id;

                        return (
                            <Pressable
                                key={option.id}
                                style={[
                                    styles.themeCard,
                                    isActive &&
                                        styles.activeThemeCard,
                                ]}
                                onPress={() =>
                                    changeTheme(option.id)
                                }
                                disabled={isBusy}
                                accessibilityRole="button"
                                accessibilityLabel={
                                    `Thème ${themes[option.id].name}`
                                }
                                accessibilityState={{
                                    selected: isActive,
                                    disabled: isBusy,
                                }}
                            >

                                <Ionicons
                                    name={option.icon}
                                    size={28}
                                    color={
                                        isActive
                                            ? colors.primary
                                            : colors.textSecondary
                                    }
                                />

                                <Text
                                    style={[
                                        styles.themeLabel,
                                        isActive &&
                                            styles.activeThemeLabel,
                                    ]}
                                >
                                    {themes[option.id].name}
                                </Text>

                                {isActive && (
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={18}
                                        color={colors.primary}
                                        style={styles.themeCheck}
                                    />
                                )}

                            </Pressable>
                        );
                    })}

                </View>

                {/* ==================================
                    A PROPOS
                ================================== */}

                <Text style={styles.sectionTitle}>
                    À propos
                </Text>

                <View style={styles.card}>

                    {/* Version */}

                    <View style={styles.row}>

                        <Ionicons
                            name="information-circle-outline"
                            size={24}
                            color={colors.primary}
                        />

                        <View style={styles.rowContent}>

                            <Text style={styles.rowTitle}>
                                Version
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                1.0.0
                            </Text>

                        </View>

                    </View>

                    <View style={styles.divider} />

                    {/* Source musicale */}

                    <View style={styles.row}>

                        <Ionicons
                            name="musical-notes-outline"
                            size={24}
                            color={colors.primary}
                        />

                        <View style={styles.rowContent}>

                            <Text style={styles.rowTitle}>
                                Source musicale
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                Jamendo
                            </Text>

                        </View>

                    </View>

                    <View style={styles.divider} />

                    {/* Equipe */}

                    <View style={styles.row}>

                        <Ionicons
                            name="code-slash-outline"
                            size={24}
                            color={colors.primary}
                        />

                        <View style={styles.rowContent}>

                            <Text style={styles.rowTitle}>
                                Équipe de développement
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                Dusly, Manare, Alben et Ellyn
                            </Text>

                        </View>

                    </View>

                </View>

                {/* ==================================
                    DECONNEXION
                ================================== */}

                <Pressable
                    style={({ pressed }) => [
                        styles.logoutButton,
                        {
                            opacity:
                                pressed || isBusy
                                    ? 0.6
                                    : 1,
                        },
                    ]}
                    onPress={handleLogout}
                    disabled={isBusy}
                    accessibilityRole="button"
                >

                    <Ionicons
                        name="log-out-outline"
                        size={24}
                        color={colors.error}
                    />

                    <Text style={styles.logoutText}>
                        Se déconnecter
                    </Text>

                </Pressable>

                {/* ==================================
                    ZONE DE DANGER
                    UNIQUEMENT POUR LES CLIENTS
                ================================== */}

                {isClient && (

                    <View style={styles.dangerSection}>

                        <View style={styles.dangerHeading}>

                            <Ionicons
                                name="warning-outline"
                                size={22}
                                color={colors.error}
                            />

                            <Text style={styles.dangerTitle}>
                                Zone de danger
                            </Text>

                        </View>

                        <View style={styles.dangerCard}>

                            <Text style={styles.dangerCardTitle}>
                                Supprimer mon compte
                            </Text>

                            <Text style={styles.dangerDescription}>
                                Supprimez définitivement votre
                                compte, vos profils, vos favoris,
                                vos playlists et votre historique
                                d'écoute.
                            </Text>

                            <Text style={styles.dangerWarning}>
                                Cette action est irréversible.
                            </Text>

                            <Pressable
                                style={({ pressed }) => [
                                    styles.deleteButton,
                                    {
                                        opacity:
                                            pressed || isBusy
                                                ? 0.6
                                                : 1,
                                    },
                                ]}
                                onPress={openDeleteModal}
                                disabled={isBusy}
                                accessibilityRole="button"
                                accessibilityLabel="Supprimer définitivement mon compte"
                            >

                                <Ionicons
                                    name="trash-outline"
                                    size={21}
                                    color="#FFFFFF"
                                />

                                <Text style={styles.deleteButtonText}>
                                    Supprimer mon compte
                                </Text>

                            </Pressable>

                        </View>

                    </View>

                )}

                {/* ==================================
                    PIED DE PAGE
                ================================== */}

                <View style={styles.footer}>

                    <Text style={styles.footerTitle}>
                        MV Beats
                    </Text>

                    <Text style={styles.footerText}>
                        Votre univers musical
                    </Text>

                    <Text style={styles.footerText}>
                        © 2026 MV Beats
                    </Text>

                </View>

            </ScrollView>

            {/* ======================================
                MODAL DE CONFIRMATION
            ====================================== */}

            <Modal
                visible={deleteModalVisible}
                transparent
                animationType="fade"
                onRequestClose={closeDeleteModal}
                statusBarTranslucent
            >

                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : undefined
                    }
                >

                    <View style={styles.modalCard}>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            bounces={false}
                        >

                            {/* Icône d'avertissement */}

                            <View style={styles.modalIcon}>

                                <Ionicons
                                    name="trash-outline"
                                    size={34}
                                    color={colors.error}
                                />

                            </View>

                            <Text style={styles.modalTitle}>
                                Supprimer votre compte ?
                            </Text>

                            <Text style={styles.modalDescription}>
                                Cette action supprimera définitivement
                                votre compte MV Beats et les données
                                qui lui sont associées.
                            </Text>

                            {/* Compte concerné */}

                            <View style={styles.modalAccount}>

                                <Ionicons
                                    name="person-circle-outline"
                                    size={25}
                                    color={colors.primary}
                                />

                                <View style={styles.rowContent}>

                                    <Text style={styles.rowTitle}>
                                        {user?.displayName ||
                                            'Utilisateur'}
                                    </Text>

                                    <Text style={styles.rowSubtitle}>
                                        {user?.email}
                                    </Text>

                                </View>

                            </View>

                            {/* Données supprimées */}

                            <View style={styles.warningBox}>

                                <Text style={styles.warningTitle}>
                                    Données concernées :
                                </Text>

                                {[
                                    'Votre compte utilisateur',
                                    'Tous vos profils',
                                    'Vos chansons favorites',
                                    'Toutes vos playlists',
                                    'Votre historique d’écoute',
                                    'Vos données de synchronisation',
                                ].map((item) => (

                                    <View
                                        key={item}
                                        style={styles.warningRow}
                                    >

                                        <Ionicons
                                            name="close-circle-outline"
                                            size={17}
                                            color={colors.error}
                                        />

                                        <Text style={styles.warningText}>
                                            {item}
                                        </Text>

                                    </View>

                                ))}

                            </View>

                            {/* Mot de passe */}

                            <Text style={styles.passwordLabel}>
                                Confirmez votre mot de passe
                            </Text>

                            <View
                                style={[
                                    styles.passwordContainer,
                                    deleteError
                                        ? styles.passwordError
                                        : null,
                                ]}
                            >

                                <Ionicons
                                    name="lock-closed-outline"
                                    size={21}
                                    color={colors.textSecondary}
                                />

                                <TextInput
                                    style={styles.passwordInput}
                                    placeholder="Mot de passe"
                                    placeholderTextColor={
                                        colors.textSecondary
                                    }
                                    value={password}
                                    onChangeText={(value) => {
                                        setPassword(value);
                                        setDeleteError('');
                                    }}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    autoComplete="current-password"
                                    editable={!isBusy}
                                    accessibilityLabel="Mot de passe de confirmation"
                                />

                                <Pressable
                                    onPress={() =>
                                        setShowPassword(
                                            (previous) => !previous
                                        )
                                    }
                                    disabled={isBusy}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                        showPassword
                                            ? 'Masquer le mot de passe'
                                            : 'Afficher le mot de passe'
                                    }
                                >

                                    <Ionicons
                                        name={
                                            showPassword
                                                ? 'eye-off-outline'
                                                : 'eye-outline'
                                        }
                                        size={22}
                                        color={colors.textSecondary}
                                    />

                                </Pressable>

                            </View>

                            {/* Message d'erreur */}

                            {!!deleteError && (

                                <View style={styles.errorContainer}>

                                    <Ionicons
                                        name="alert-circle-outline"
                                        size={19}
                                        color={colors.error}
                                    />

                                    <Text
                                        style={styles.errorText}
                                        accessibilityLiveRegion="polite"
                                    >
                                        {deleteError}
                                    </Text>

                                </View>

                            )}

                            <Text style={styles.irreversibleText}>
                                Une fois votre compte supprimé,
                                vous ne pourrez plus le récupérer.
                            </Text>

                            {/* Bouton de confirmation */}

                            <Pressable
                                style={({ pressed }) => [
                                    styles.confirmDeleteButton,
                                    (
                                        isBusy ||
                                        !password.length ||
                                        pressed
                                    ) && styles.disabledButton,
                                ]}
                                onPress={handleDeleteAccount}
                                disabled={
                                    isBusy ||
                                    !password.length
                                }
                                accessibilityRole="button"
                            >

                                {isBusy ? (

                                    <>
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />

                                        <Text style={styles.deleteButtonText}>
                                            Suppression en cours...
                                        </Text>
                                    </>

                                ) : (

                                    <>
                                        <Ionicons
                                            name="trash-outline"
                                            size={20}
                                            color="#FFFFFF"
                                        />

                                        <Text style={styles.deleteButtonText}>
                                            Supprimer définitivement
                                        </Text>
                                    </>

                                )}

                            </Pressable>

                            {/* Bouton d'annulation */}

                            <Pressable
                                style={[
                                    styles.cancelButton,
                                    isBusy &&
                                        styles.disabledButton,
                                ]}
                                onPress={closeDeleteModal}
                                disabled={isBusy}
                                accessibilityRole="button"
                            >

                                <Text style={styles.cancelButtonText}>
                                    Annuler
                                </Text>

                            </Pressable>

                        </ScrollView>

                    </View>

                </KeyboardAvoidingView>

            </Modal>

        </SafeAreaView>
    );
}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>
    StyleSheet.create({

        // ==================================
        // STRUCTURE PRINCIPALE
        // ==================================

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 12,
            gap: 15,
        },

        backButton: {
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
        },

        pageTitle: {
            color: colors.text,
            fontSize: 26,
            fontWeight: 'bold',
        },

        content: {
            paddingHorizontal: 20,
            paddingBottom: 30,
        },

        sectionTitle: {
            color: colors.text,
            fontSize: 20,
            fontWeight: 'bold',
            marginTop: 25,
            marginBottom: 12,
        },

        card: {
            backgroundColor: colors.surface,
            borderRadius: 14,
            paddingHorizontal: 15,
        },

        // ==================================
        // INFORMATIONS DU COMPTE
        // ==================================

        accountRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingVertical: 18,
        },

        avatar: {
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 16,
            minHeight: 60,
        },

        rowContent: {
            flex: 1,
            gap: 5,
        },

        rowTitle: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },

        rowSubtitle: {
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 19,
        },

        spacer: {
            flex: 1,
        },

        divider: {
            height: StyleSheet.hairlineWidth,
            backgroundColor: colors.border,
        },

        description: {
            color: colors.textSecondary,
            fontSize: 14,
            marginBottom: 15,
        },

        // ==================================
        // THEMES
        // ==================================

        themeContainer: {
            flexDirection: 'row',
            gap: 10,
        },

        themeCard: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: colors.border,
            paddingVertical: 22,
            paddingHorizontal: 5,
            gap: 10,
        },

        activeThemeCard: {
            borderColor: colors.primary,
        },

        themeLabel: {
            color: colors.textSecondary,
            fontSize: 13,
            fontWeight: '500',
        },

        activeThemeLabel: {
            color: colors.primary,
            fontWeight: 'bold',
        },

        themeCheck: {
            position: 'absolute',
            top: 5,
            right: 5,
        },

        // ==================================
        // DECONNEXION
        // ==================================

        logoutButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.error,
            borderRadius: 12,
            padding: 16,
            marginTop: 30,
            gap: 10,
        },

        logoutText: {
            color: colors.error,
            fontSize: 16,
            fontWeight: '600',
        },

        // ==================================
        // ZONE DE DANGER
        // ==================================

        dangerSection: {
            marginTop: 30,
        },

        dangerHeading: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            marginBottom: 12,
        },

        dangerTitle: {
            color: colors.error,
            fontSize: 20,
            fontWeight: 'bold',
        },

        dangerCard: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.error,
            borderRadius: 14,
            padding: 16,
        },

        dangerCardTitle: {
            color: colors.text,
            fontSize: 16,
            fontWeight: 'bold',
            marginBottom: 8,
        },

        dangerDescription: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 21,
        },

        dangerWarning: {
            color: colors.error,
            fontSize: 13,
            fontWeight: '600',
            marginTop: 10,
            marginBottom: 16,
        },

        deleteButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#DC2626',
            borderRadius: 10,
            paddingVertical: 14,
            paddingHorizontal: 10,
            gap: 9,
        },

        deleteButtonText: {
            color: '#FFFFFF',
            fontSize: 14,
            fontWeight: 'bold',
            textAlign: 'center',
            flexShrink: 1,
        },

        disabledButton: {
            opacity: 0.45,
        },

        // ==================================
        // MODAL
        // ==================================

        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 30,
        },

        modalCard: {
            width: '100%',
            maxWidth: 450,
            maxHeight: '95%',
            backgroundColor: colors.surface,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 22,
        },

        modalIcon: {
            width: 68,
            height: 68,
            borderRadius: 34,
            backgroundColor: 'rgba(220, 38, 38, 0.12)',
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginBottom: 16,
        },

        modalTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: 10,
        },

        modalDescription: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 21,
            textAlign: 'center',
            marginBottom: 16,
        },

        modalAccount: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: 12,
            padding: 12,
            gap: 10,
            marginBottom: 15,
        },

        // ==================================
        // AVERTISSEMENT
        // ==================================

        warningBox: {
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            borderWidth: 1,
            borderColor: 'rgba(220, 38, 38, 0.3)',
            borderRadius: 12,
            padding: 12,
            gap: 8,
            marginBottom: 18,
        },

        warningTitle: {
            color: colors.error,
            fontSize: 14,
            fontWeight: 'bold',
            marginBottom: 4,
        },

        warningRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
        },

        warningText: {
            color: colors.text,
            fontSize: 13,
            flex: 1,
        },

        // ==================================
        // MOT DE PASSE
        // ==================================

        passwordLabel: {
            color: colors.text,
            fontSize: 14,
            fontWeight: '600',
            marginBottom: 9,
        },

        passwordContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            minHeight: 52,
            gap: 10,
        },

        passwordInput: {
            flex: 1,
            color: colors.text,
            fontSize: 15,
            paddingVertical: 12,
        },

        passwordError: {
            borderColor: colors.error,
        },

        errorContainer: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 7,
            marginTop: 10,
        },

        errorText: {
            flex: 1,
            color: colors.error,
            fontSize: 13,
            lineHeight: 19,
        },

        irreversibleText: {
            color: colors.error,
            fontSize: 12,
            textAlign: 'center',
            lineHeight: 18,
            marginTop: 16,
            marginBottom: 16,
        },

        // ==================================
        // BOUTONS DU MODAL
        // ==================================

        confirmDeleteButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#DC2626',
            borderRadius: 12,
            minHeight: 50,
            padding: 14,
            gap: 9,
        },

        cancelButton: {
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            minHeight: 48,
            padding: 12,
            marginTop: 10,
        },

        cancelButtonText: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },

        // ==================================
        // PIED DE PAGE
        // ==================================

        footer: {
            alignItems: 'center',
            marginTop: 30,
            gap: 5,
        },

        footerTitle: {
            color: colors.primary,
            fontSize: 18,
            fontWeight: 'bold',
        },

        footerText: {
            color: colors.textSecondary,
            fontSize: 12,
        },
    });
