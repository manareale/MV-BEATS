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

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLibrary } from '../../contexts/LibraryContext';
import { useHistory } from '../../contexts/HistoryContext';

// Thèmes disponibles
import { themes } from '../../constants/themes';

export default function ProfileScreen() {
    const router = useRouter();

    // Gestion du thème
    const {
        colors,
        themeName,
        changeTheme,
    } = useTheme();

    // Informations du compte et du profil actif
    const {
        user,
        profile,
        logout,
        isAuthenticated,
    } = useAuth();

    // Vérifier le rôle du compte authentifié
    const isAdmin =
        isAuthenticated &&
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

    // Statistiques de la bibliothèque
    const {
        totalFavorites,
        totalPlaylists,
    } = useLibrary();

    // Statistiques de l'historique
    const { totalListens } = useHistory();

    const styles = createStyles(colors);

    // Sections du profil
    const sections = [
        {
            id: 'favorites',
            titre: 'Mes favoris',
            icone: 'heart-outline',
            route: '/favoris',
            count: totalFavorites,
        },
        {
            id: 'playlists',
            titre: 'Mes playlists',
            icone: 'musical-notes-outline',
            route: '/playlists',
            count: totalPlaylists,
        },
        {
            id: 'history',
            titre: "Historique d'écoute",
            icone: 'time-outline',
            route: '/historique',
            count: totalListens,
        },
        {
            id: 'statistics',
            titre: 'Mes statistiques',
            icone: 'stats-chart-outline',
            route: '/statistiques',
            count: null,
        },
        {
            id: 'settings',
            titre: 'Paramètres',
            icone: 'settings-outline',
            route: null,
            count: null,
        },
    ];

    // Options de thèmes
    const themeOptions = [
        {
            id: 'dark',
            icone: 'moon-outline',
        },
        {
            id: 'light',
            icone: 'sunny-outline',
        },
        {
            id: 'midnight',
            icone: 'sparkles-outline',
        },
    ];

    // Navigation vers une section
    const handleSectionPress = (section) => {
        if (section.route) {
            router.push(section.route);
            return;
        }

        Alert.alert(
            section.titre,
            'Cette fonctionnalité sera bientôt disponible.'
        );
    };

    // Accès à l'administration
    const handleAdminPress = () => {
        if (!isAdmin) {
            Alert.alert(
                'Accès refusé',
                "Vous ne disposez pas des permissions nécessaires."
            );
            return;
        }

        router.push('/admin');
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
        <SafeAreaView
            style={styles.container}
            edges={['top', 'left', 'right']}
        >
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Titre de la page */}
                <Text style={styles.pageTitle}>
                    Profil
                </Text>

                {/* Informations du profil */}
                <View style={styles.profileContainer}>
                    <View style={styles.avatar}>
                        <Ionicons
                            name={
                                isAdmin
                                    ? 'shield-checkmark-outline'
                                    : 'person-outline'
                            }
                            size={45}
                            color={colors.primary}
                        />
                    </View>

                    <Text style={styles.profileName}>
                        {profile?.name || 'Utilisateur'}
                    </Text>

                    <Text style={styles.profileSubtitle}>
                        {isAdmin
                            ? 'Administrateur'
                            : 'Mon univers musical'}
                    </Text>
                </View>

                {/* Bibliothèque */}
                <Text style={styles.sectionTitle}>
                    Ma bibliothèque
                </Text>

                <View style={styles.sectionsContainer}>
                    {sections.map((section) => (
                        <Pressable
                            key={section.id}
                            style={({ pressed }) => [
                                styles.sectionRow,
                                {
                                    opacity: pressed ? 0.7 : 1,
                                },
                            ]}
                            onPress={() =>
                                handleSectionPress(section)
                            }
                            accessibilityRole="button"
                            accessibilityLabel={
                                section.count !== null
                                    ? `${section.titre}, ${section.count}`
                                    : section.titre
                            }
                        >
                            {/* Icône */}
                            <View style={styles.sectionIcon}>
                                <Ionicons
                                    name={section.icone}
                                    size={24}
                                    color={colors.primary}
                                />
                            </View>

                            {/* Nom de la section */}
                            <Text style={styles.sectionText}>
                                {section.titre}
                            </Text>

                            {/* Compteur dynamique */}
                            {section.count !== null && (
                                <View style={styles.countContainer}>
                                    <Text style={styles.countText}>
                                        {section.count}
                                    </Text>
                                </View>
                            )}

                            {/* Indicateur de navigation */}
                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color={colors.textSecondary}
                            />
                        </Pressable>
                    ))}
                </View>

                {/* ADMINISTRATION : réservée au compte ADMIN */}
                {isAdmin && (
                    <View style={styles.adminSection}>
                        <Text style={styles.sectionTitle}>
                            Administration
                        </Text>

                        <Pressable
                            style={({ pressed }) => [
                                styles.adminCard,
                                {
                                    opacity: pressed ? 0.7 : 1,
                                },
                            ]}
                            onPress={handleAdminPress}
                            accessibilityRole="button"
                            accessibilityLabel="Ouvrir l'administration"
                        >
                            <View style={styles.adminIcon}>
                                <Ionicons
                                    name="shield-checkmark-outline"
                                    size={28}
                                    color={colors.primary}
                                />
                            </View>

                            <View style={styles.adminContent}>
                                <Text style={styles.adminTitle}>
                                    Espace administrateur
                                </Text>

                                <Text style={styles.adminDescription}>
                                    Gérer la plateforme MV Beats
                                </Text>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={22}
                                color={colors.primary}
                            />
                        </Pressable>
                    </View>
                )}

                {/* Apparence */}
                <Text style={styles.sectionTitle}>
                    Apparence
                </Text>

                <Text style={styles.themeDescription}>
                    Personnalisez votre expérience musicale.
                </Text>

                <View style={styles.themesContainer}>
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
                                    name={option.icone}
                                    size={28}
                                    color={
                                        isActive
                                            ? colors.primary
                                            : colors.textSecondary
                                    }
                                />

                                <Text
                                    style={[
                                        styles.themeName,
                                        isActive &&
                                            styles.activeThemeName,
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

                {/* Déconnexion */}
                <Pressable
                    style={styles.logoutButton}
                    onPress={handleLogout}
                    accessibilityRole="button"
                    accessibilityLabel="Se déconnecter"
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

                {/* Informations de l'application */}
                <View style={styles.footer}>
                    <Text style={styles.footerTitle}>
                        MV Beats
                    </Text>

                    <Text style={styles.footerText}>
                        Votre univers musical
                    </Text>

                    <Text style={styles.versionText}>
                        Version 1.0.0
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

// Styles dynamiques
const createStyles = (colors) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        content: {
            padding: 20,
            paddingBottom: 30,
        },

        pageTitle: {
            color: colors.text,
            fontSize: 28,
            fontWeight: 'bold',
            marginBottom: 25,
        },

        // Informations du profil
        profileContainer: {
            alignItems: 'center',
            marginBottom: 30,
        },

        avatar: {
            width: 95,
            height: 95,
            borderRadius: 47.5,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.primary,
            marginBottom: 15,
        },

        profileName: {
            color: colors.text,
            fontSize: 24,
            fontWeight: 'bold',
        },

        profileSubtitle: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 6,
        },

        // Titres des sections
        sectionTitle: {
            color: colors.text,
            fontSize: 21,
            fontWeight: 'bold',
            marginTop: 10,
            marginBottom: 15,
        },

        // Bibliothèque
        sectionsContainer: {
            gap: 10,
            marginBottom: 25,
        },

        sectionRow: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 14,
            minHeight: 65,
            gap: 12,
        },

        sectionIcon: {
            width: 38,
            height: 38,
            borderRadius: 10,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        sectionText: {
            flex: 1,
            color: colors.text,
            fontSize: 16,
            fontWeight: '500',
        },

        // Compteurs dynamiques
        countContainer: {
            minWidth: 30,
            height: 28,
            borderRadius: 14,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 8,
        },

        countText: {
            color: colors.textSecondary,
            fontSize: 13,
            fontWeight: '600',
        },

        // Administration
        adminSection: {
            marginBottom: 25,
        },

        adminCard: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            minHeight: 80,
            gap: 12,
        },

        adminIcon: {
            width: 48,
            height: 48,
            borderRadius: 14,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        adminContent: {
            flex: 1,
            gap: 5,
        },

        adminTitle: {
            color: colors.primary,
            fontSize: 16,
            fontWeight: '700',
        },

        adminDescription: {
            color: colors.textSecondary,
            fontSize: 12,
            lineHeight: 18,
        },

        // Apparence
        themeDescription: {
            color: colors.textSecondary,
            fontSize: 14,
            marginBottom: 15,
        },

        themesContainer: {
            flexDirection: 'row',
            gap: 10,
        },

        themeCard: {
            flex: 1,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingVertical: 20,
            paddingHorizontal: 5,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            position: 'relative',
        },

        activeThemeCard: {
            borderColor: colors.primary,
            borderWidth: 2,
        },

        themeName: {
            color: colors.textSecondary,
            fontSize: 13,
            fontWeight: '500',
        },

        activeThemeName: {
            color: colors.primary,
            fontWeight: '600',
        },

        themeCheck: {
            position: 'absolute',
            top: 5,
            right: 5,
        },

        // Déconnexion
        logoutButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            padding: 16,
            marginTop: 30,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.error,
            borderRadius: 12,
        },

        logoutText: {
            color: colors.error,
            fontSize: 16,
            fontWeight: '600',
        },

        // Pied de page
        footer: {
            alignItems: 'center',
            marginTop: 10,
            paddingVertical: 15,
            gap: 5,
        },

        footerTitle: {
            color: colors.primary,
            fontSize: 18,
            fontWeight: 'bold',
        },

        footerText: {
            color: colors.textSecondary,
            fontSize: 13,
        },

        versionText: {
            color: colors.textSecondary,
            fontSize: 11,
            marginTop: 5,
        },
    });