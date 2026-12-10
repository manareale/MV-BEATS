import React from 'react';

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import Animated, {
    FadeInDown,
} from 'react-native-reanimated';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminCard from '../../components/admin/AdminCard';
import AdminHeader from '../../components/admin/AdminHeader';

// ==========================================
// 1. TABLEAU DE BORD ADMINISTRATEUR
// ==========================================

export default function AdminDashboard() {
    const router = useRouter();

    const { colors } = useTheme();
    const { user, profile } = useAuth();

    const primary = colors.primary ?? '#1DB954';

    const secondaryText =
        colors.textSecondary ?? colors.text;

    const displayName =
        profile?.name ??
        user?.displayName ??
        user?.name ??
        'Administrateur';

    // ======================================
    // 2. FONCTIONS DE NAVIGATION
    // ======================================

    const openSongs = () => {
        router.push('/admin/chansons');
    };

    // Temporaire : fonctionnalités à venir.
    const openComingSoon = (feature) => {
        Alert.alert(
            feature,
            'Cette interface sera disponible prochainement.'
        );
    };

    // ======================================
    // 3. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="MV BEATS" />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
            >
                {/* ==================================
                    SECTION DE BIENVENUE
                ================================== */}

                <Animated.View
                    entering={FadeInDown.duration(500)}
                    style={[
                        styles.welcomeCard,
                        {
                            backgroundColor: colors.surface,
                            borderColor: primary,
                        },
                    ]}
                >
                    <View
                        style={[
                            styles.welcomeIcon,
                            {
                                backgroundColor: `${primary}20`,
                            },
                        ]}
                    >
                        <Ionicons
                            name="shield-checkmark"
                            size={32}
                            color={primary}
                        />
                    </View>

                    <Text
                        style={[
                            styles.welcomeTitle,
                            { color: colors.text },
                        ]}
                    >
                        Administration
                    </Text>

                    <Text
                        style={[
                            styles.welcomeText,
                            { color: secondaryText },
                        ]}
                    >
                        Bienvenue, {displayName}.
                    </Text>

                    <Text
                        style={[
                            styles.welcomeText,
                            { color: secondaryText },
                        ]}
                    >
                        Gérez le contenu et les utilisateurs
                        de MV Beats.
                    </Text>

                    <View
                        style={[
                            styles.roleBadge,
                            {
                                backgroundColor: `${primary}20`,
                            },
                        ]}
                    >
                        <Ionicons
                            name="checkmark-circle"
                            size={16}
                            color={primary}
                        />

                        <Text
                            style={[
                                styles.roleText,
                                { color: primary },
                            ]}
                        >
                            Compte administrateur
                        </Text>
                    </View>
                </Animated.View>

                {/* ==================================
                    SECTION DE GESTION
                ================================== */}

                <Text
                    style={[
                        styles.sectionTitle,
                        { color: colors.text },
                    ]}
                >
                    Gestion de la plateforme
                </Text>

                {/* Première rangée : chansons et artistes */}

                <Animated.View
                    entering={FadeInDown
                        .duration(500)
                        .delay(100)}
                    style={styles.cardRow}
                >
                    <AdminCard
                        title="Chansons"
                        description="Gérer le catalogue musical"
                        icon="musical-notes-outline"
                        accentColor={primary}
                        onPress={openSongs}
                    />

                    <AdminCard
                        title="Artistes"
                        description="Gérer les artistes"
                        icon="mic-outline"
                        accentColor="#A78BFA"
                        onPress={() =>
                            router.push('/admin/artistes')
                        }
                    />
                </Animated.View>

                {/* Deuxième rangée : utilisateurs et catégories */}

                <Animated.View
                    entering={FadeInDown
                        .duration(500)
                        .delay(200)}
                    style={styles.cardRow}
                >
                    <AdminCard
                        title="Utilisateurs"
                        description="Gérer les comptes utilisateurs"
                        icon="people-outline"
                        accentColor="#60A5FA"
                        onPress={() =>
                            router.push('/admin/utilisateurs')
                        }
                    />

                    <AdminCard
                        title="Catégories"
                        description="Consulter les catégories musicales"
                        icon="grid-outline"
                        accentColor="#F59E0B"
                        onPress={() =>
                            router.push('/admin/categories')
                        }
                    />
                </Animated.View>

                {/* ==================================
                    ACTIONS RAPIDES
                ================================== */}

                <Text
                    style={[
                        styles.sectionTitle,
                        { color: colors.text },
                    ]}
                >
                    Actions rapides
                </Text>

                <Animated.View
                    entering={FadeInDown
                        .duration(500)
                        .delay(300)}
                >
                    <TouchableOpacity
                        style={[
                            styles.addButton,
                            { backgroundColor: primary },
                        ]}
                        activeOpacity={0.8}
                        onPress={() =>
                            router.push('/admin/ajouter-chanson')
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Ajouter une chanson"
                    >
                        <Ionicons
                            name="add-circle-outline"
                            size={24}
                            color="#FFFFFF"
                        />

                        <Text style={styles.addButtonText}>
                            Ajouter une chanson
                        </Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* ==================================
                    DEMANDES DE CHANSONS
                ================================== */}

                <Animated.View
                    entering={FadeInDown
                        .duration(500)
                        .delay(400)}
                >
                    <View
                        style={[
                            styles.requestCard,
                            {
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                            },
                        ]}
                    >
                        <View
                            style={[
                                styles.requestIcon,
                                {
                                    backgroundColor: `${primary}20`,
                                },
                            ]}
                        >
                            <Ionicons
                                name="mail-outline"
                                size={25}
                                color={primary}
                            />
                        </View>

                        <View style={styles.requestContent}>
                            <Text
                                style={[
                                    styles.requestTitle,
                                    { color: colors.text },
                                ]}
                            >
                                Demandes de chansons
                            </Text>

                            <Text
                                style={[
                                    styles.requestDescription,
                                    { color: secondaryText },
                                ]}
                            >
                                À venir
                            </Text>
                        </View>

                        <Ionicons
                            name="lock-closed-outline"
                            size={18}
                            color={secondaryText}
                        />
                    </View>
                </Animated.View>

                {/* ==================================
                    RETOUR À L'APPLICATION
                ================================== */}

                <TouchableOpacity
                    style={[
                        styles.returnButton,
                        { borderColor: colors.border },
                    ]}
                    onPress={() =>
                        router.replace('/profil')
                    }
                    accessibilityRole="button"
                >
                    <Ionicons
                        name="musical-notes-outline"
                        size={21}
                        color={primary}
                    />

                    <Text
                        style={[
                            styles.returnText,
                            { color: colors.text },
                        ]}
                    >
                        Retour à MV Beats
                    </Text>
                </TouchableOpacity>

                {/* Pied de page */}

                <Text
                    style={[
                        styles.footer,
                        { color: secondaryText },
                    ]}
                >
                    MV Beats · Administration
                </Text>
            </ScrollView>
        </SafeAreaView>
    );
}

// ==========================================
// 4. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    content: {
        padding: 20,
        paddingBottom: 35,
    },

    // ======================================
    // CARTE DE BIENVENUE
    // ======================================

    welcomeCard: {
        borderRadius: 22,
        borderWidth: 1,
        padding: 22,
        marginBottom: 26,
    },

    welcomeIcon: {
        width: 60,
        height: 60,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },

    welcomeTitle: {
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 8,
    },

    welcomeText: {
        fontSize: 14,
        lineHeight: 21,
    },

    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 7,
        marginTop: 16,
    },

    roleText: {
        fontSize: 12,
        fontWeight: '600',
    },

    // ======================================
    // SECTION DE GESTION
    // ======================================

    sectionTitle: {
        fontSize: 19,
        fontWeight: '700',
        marginBottom: 15,
    },

    cardRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 14,
    },

    // ======================================
    // BOUTON D'AJOUT
    // ======================================

    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 14,
        gap: 10,
        marginBottom: 14,
    },

    addButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    // ======================================
    // DEMANDES DE CHANSONS
    // ======================================

    requestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        borderWidth: 1,
        padding: 15,
        gap: 12,
    },

    requestIcon: {
        width: 46,
        height: 46,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },

    requestContent: {
        flex: 1,
    },

    requestTitle: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 5,
    },

    requestDescription: {
        fontSize: 12,
    },

    // ======================================
    // RETOUR À L'APPLICATION
    // ======================================

    returnButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderRadius: 14,
        padding: 15,
        marginTop: 25,
        gap: 10,
    },

    returnText: {
        fontSize: 14,
        fontWeight: '600',
    },

    footer: {
        textAlign: 'center',
        fontSize: 12,
        marginTop: 25,
    },
});