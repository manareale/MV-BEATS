import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { themes } from '../constants/themes';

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

export default function SettingsScreen() {
    const router = useRouter();

    const { colors, themeName, changeTheme } = useTheme();

    const {
        user,
        profile,
        switchProfile,
        logout,
    } = useAuth();

    const styles = createStyles(colors);

    // Retour vers la page précédente
    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }
    };

    // Changement de profil
    const handleSwitchProfile = () => {
        const result = switchProfile();

        if (!result.success) {
            Alert.alert(
                'Erreur',
                result.message || 'Impossible de changer de profil.'
            );
        }

        // Stack.Protected gère automatiquement la redirection.
    };

    // Déconnexion avec confirmation
    const handleLogout = () => {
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
                    onPress: logout,
                },
            ],
            {
                cancelable: true,
            }
        );
    };

    return (
        <SafeAreaView style={styles.container}>

            {/* En-tête */}
            <View style={styles.header}>
                <Pressable
                    style={styles.backButton}
                    onPress={handleBack}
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

                {/* Informations du compte */}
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
                                {user?.displayName || 'Utilisateur'}
                            </Text>

                            <Text style={styles.rowSubtitle}>
                                {user?.email || 'Courriel indisponible'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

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
                                {profile?.name || 'Aucun profil'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    <Pressable
                        style={({ pressed }) => [
                            styles.row,
                            { opacity: pressed ? 0.6 : 1 },
                        ]}
                        onPress={handleSwitchProfile}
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

                {/* Apparence */}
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
                                accessibilityRole="button"
                                accessibilityLabel={
                                    `Thème ${themes[option.id].name}`
                                }
                                accessibilityState={{
                                    selected: isActive,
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

                {/* Informations sur l'application */}
                <Text style={styles.sectionTitle}>
                    À propos
                </Text>

                <View style={styles.card}>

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

                {/* Déconnexion */}
                <Pressable
                    style={({ pressed }) => [
                        styles.logoutButton,
                        { opacity: pressed ? 0.6 : 1 },
                    ]}
                    onPress={handleLogout}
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

                {/* Pied de page */}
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
        </SafeAreaView>
    );
}

// Styles dynamiques selon le thème actif
const createStyles = (colors) =>
    StyleSheet.create({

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

        footer: {
            alignItems: 'center',
            marginTop: 25,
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