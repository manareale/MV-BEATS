import React, {
    useState,
    useMemo,
    useCallback,
    useRef,
} from 'react';

import {
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
    useRouter,
    useFocusEffect,
} from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';

import { fetchUsers } from '../../services/users.api';

// ==========================================
// 1. OUTILS
// ==========================================

// Permet une recherche insensible aux accents
// et aux majuscules.
function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

const ROLE_FILTERS = [
    { label: 'Tous', value: 'ALL' },
    { label: 'Admin', value: 'ADMIN' },
    { label: 'Clients', value: 'CLIENT' },
];

const STATUS_FILTERS = [
    { label: 'Tous', value: 'ALL' },
    { label: 'Actifs', value: 'ACTIVE' },
    { label: 'Inactifs', value: 'INACTIVE' },
];

// ==========================================
// 2. COMPOSANT STATISTIQUE
// ==========================================

function StatCard({
    title,
    value,
    icon,
    accentColor,
    colors,
}) {
    return (
        <View
            style={[
                styles.statCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                },
            ]}
        >
            <View
                style={[
                    styles.statIcon,
                    {
                        backgroundColor: `${accentColor}20`,
                    },
                ]}
            >
                <Ionicons
                    name={icon}
                    size={23}
                    color={accentColor}
                />
            </View>

            <Text
                style={[
                    styles.statValue,
                    { color: colors.text },
                ]}
            >
                {value}
            </Text>

            <Text
                style={[
                    styles.statTitle,
                    { color: colors.textSecondary },
                ]}
            >
                {title}
            </Text>
        </View>
    );
}

// ==========================================
// 3. COMPOSANT FILTRE
// ==========================================

function FilterGroup({
    options,
    value,
    onChange,
    colors,
    primary,
}) {
    return (
        <View style={styles.filterGroup}>
            {options.map((option) => {
                const selected =
                    value === option.value;

                return (
                    <TouchableOpacity
                        key={option.value}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityState={{
                            selected,
                        }}
                        onPress={() =>
                            onChange(option.value)
                        }
                        style={[
                            styles.filterButton,
                            {
                                backgroundColor: selected
                                    ? primary
                                    : colors.surface,

                                borderColor: selected
                                    ? primary
                                    : colors.border,
                            },
                        ]}
                    >
                        <Text
                            style={[
                                styles.filterText,
                                {
                                    color: selected
                                        ? '#FFFFFF'
                                        : colors.textSecondary,
                                },
                            ]}
                        >
                            {option.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

// ==========================================
// 4. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminUsersScreen() {
    const router = useRouter();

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

    const adminColor = '#A78BFA';
    const editColor = '#60A5FA';

    const isAdmin =
        String(user?.role ?? '').toUpperCase()
        === 'ADMIN';

    // ======================================
    // 5. ÉTATS
    // ======================================

    const [users, setUsers] = useState([]);

    const [search, setSearch] = useState('');

    const [roleFilter, setRoleFilter] =
        useState('ALL');

    const [statusFilter, setStatusFilter] =
        useState('ALL');

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState(null);

    // Évite les requêtes simultanées.
    const requestLock = useRef(false);

    // Indique si l'écran est actuellement actif.
    const focusedRef = useRef(false);

    // Permet d'ignorer une ancienne requête.
    const requestVersion = useRef(0);

    const sessionExpiredRef =
        useRef(handleSessionExpired);

    sessionExpiredRef.current =
        handleSessionExpired;

    // ======================================
    // 6. RÉCUPÉRER LES UTILISATEURS
    // ======================================

    const loadUsers = useCallback(
        async (isRefresh = false) => {
            if (
                !isAdmin ||
                !token ||
                !focusedRef.current ||
                requestLock.current
            ) {
                return;
            }

            requestLock.current = true;

            const version =
                ++requestVersion.current;

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError(null);

            try {
                const data = await fetchUsers({
                    token,
                });

                if (
                    !focusedRef.current ||
                    version !== requestVersion.current
                ) {
                    return;
                }

                setUsers(data);

            } catch (err) {
                if (
                    !focusedRef.current ||
                    version !== requestVersion.current
                ) {
                    return;
                }

                if (err?.status === 401) {
                    sessionExpiredRef.current?.(token);
                    return;
                }

                setError(
                    err?.message ??
                    'Impossible de charger les utilisateurs.'
                );

            } finally {
                if (
                    version === requestVersion.current
                ) {
                    requestLock.current = false;

                    if (focusedRef.current) {
                        setLoading(false);
                        setRefreshing(false);
                    }
                }
            }
        },
        [isAdmin, token]
    );

    // Recharge la liste chaque fois que
    // l'administrateur revient sur cet écran.
    useFocusEffect(
        useCallback(() => {
            focusedRef.current = true;

            loadUsers();

            return () => {
                focusedRef.current = false;

                requestVersion.current += 1;

                requestLock.current = false;
            };
        }, [loadUsers])
    );

    // ======================================
    // 7. STATISTIQUES
    // ======================================

    const stats = useMemo(() => {
        return {
            total: users.length,

            admins: users.filter(
                (item) => item.role === 'ADMIN'
            ).length,

            clients: users.filter(
                (item) => item.role === 'CLIENT'
            ).length,

            active: users.filter(
                (item) => item.isActive
            ).length,

            inactive: users.filter(
                (item) => !item.isActive
            ).length,
        };
    }, [users]);

    // ======================================
    // 8. RECHERCHE ET FILTRES
    // ======================================

    const filteredUsers = useMemo(() => {
        const query = normalizeText(search);

        return users
            .filter((item) => {
                const matchesSearch =
                    !query ||
                    normalizeText(
                        item.displayName
                    ).includes(query) ||
                    normalizeText(
                        item.email
                    ).includes(query);

                const matchesRole =
                    roleFilter === 'ALL' ||
                    item.role === roleFilter;

                const matchesStatus =
                    statusFilter === 'ALL' ||
                    (
                        statusFilter === 'ACTIVE' &&
                        item.isActive
                    ) ||
                    (
                        statusFilter === 'INACTIVE' &&
                        !item.isActive
                    );

                return (
                    matchesSearch &&
                    matchesRole &&
                    matchesStatus
                );
            })
            .sort((a, b) => {
                // Afficher l'administrateur en premier.
                if (a.role !== b.role) {
                    return a.role === 'ADMIN'
                        ? -1
                        : 1;
                }

                return String(
                    a.displayName ?? ''
                ).localeCompare(
                    String(b.displayName ?? '')
                );
            });

    }, [
        users,
        search,
        roleFilter,
        statusFilter,
    ]);

    const hasFilters =
        search.trim().length > 0 ||
        roleFilter !== 'ALL' ||
        statusFilter !== 'ALL';

    const resetFilters = () => {
        setSearch('');
        setRoleFilter('ALL');
        setStatusFilter('ALL');
    };

    // ======================================
    // 9. MODIFIER UN UTILISATEUR
    // ======================================

    const handleEditUser = (selectedUser) => {
        if (
            !isAdmin ||
            !token ||
            loading ||
            refreshing
        ) {
            return;
        }

        router.push({
            pathname:
                '/admin/modifier-utilisateur/[id]',

            params: {
                id: String(selectedUser.id),
            },
        });
    };

    // ======================================
    // 10. CARTE UTILISATEUR
    // ======================================

    const renderUser = ({ item }) => {
        const itemIsAdmin =
            item.role === 'ADMIN';

        const isCurrentUser =
            String(item.id) === String(user?.id);

        const avatarColor = itemIsAdmin
            ? adminColor
            : primary;

        const statusColor = item.isActive
            ? '#22C55E'
            : danger;

        return (
            <View
                style={[
                    styles.userCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                {/* AVATAR */}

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
                            itemIsAdmin
                                ? 'shield-checkmark'
                                : 'person'
                        }
                        size={25}
                        color={avatarColor}
                    />
                </View>

                {/* INFORMATIONS */}

                <View style={styles.userInfo}>
                    <Text
                        numberOfLines={1}
                        style={[
                            styles.userName,
                            { color: colors.text },
                        ]}
                    >
                        {item.displayName}

                        {isCurrentUser
                            ? ' (Vous)'
                            : ''}
                    </Text>

                    <Text
                        numberOfLines={1}
                        style={[
                            styles.userEmail,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        {item.email}
                    </Text>

                    <View style={styles.badges}>
                        <View
                            style={[
                                styles.roleBadge,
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
                                        color: avatarColor,
                                    },
                                ]}
                            >
                                {itemIsAdmin
                                    ? 'ADMIN'
                                    : 'CLIENT'}
                            </Text>
                        </View>

                        <View
                            style={[
                                styles.statusBadge,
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
                                        color: statusColor,
                                    },
                                ]}
                            >
                                {item.isActive
                                    ? 'Actif'
                                    : 'Inactif'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* BOUTON MODIFIER */}

                <TouchableOpacity
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Modifier ${item.displayName}`
                    }
                    disabled={
                        loading || refreshing
                    }
                    onPress={() =>
                        handleEditUser(item)
                    }
                    style={[
                        styles.editButton,
                        {
                            backgroundColor:
                                `${editColor}20`,
                        },
                    ]}
                >
                    <Ionicons
                        name="create-outline"
                        size={23}
                        color={editColor}
                    />
                </TouchableOpacity>
            </View>
        );
    };

    // ======================================
    // 11. EN-TÊTE DE LA LISTE
    // ======================================

    const renderListHeader = () => (
        <View style={styles.listHeader}>

            {/* TITRE */}

            <Text
                style={[
                    styles.sectionTitle,
                    { color: colors.text },
                ]}
            >
                Vue d'ensemble
            </Text>

            <Text
                style={[
                    styles.sectionDescription,
                    {
                        color: colors.textSecondary,
                    },
                ]}
            >
                Consultez et gérez les comptes
                utilisateurs de MV Beats.
            </Text>

            {/* STATISTIQUES */}

            <View style={styles.statsGrid}>
                <View style={styles.statsRow}>
                    <StatCard
                        title="Utilisateurs"
                        value={stats.total}
                        icon="people-outline"
                        accentColor="#60A5FA"
                        colors={colors}
                    />

                    <StatCard
                        title="Administrateurs"
                        value={stats.admins}
                        icon="shield-checkmark-outline"
                        accentColor={adminColor}
                        colors={colors}
                    />
                </View>

                <View style={styles.statsRow}>
                    <StatCard
                        title="Clients"
                        value={stats.clients}
                        icon="person-outline"
                        accentColor="#F59E0B"
                        colors={colors}
                    />

                    <StatCard
                        title="Comptes actifs"
                        value={stats.active}
                        icon="checkmark-circle-outline"
                        accentColor="#22C55E"
                        colors={colors}
                    />
                </View>
            </View>

            {/* COMPTES INACTIFS */}

            <View
                style={[
                    styles.inactiveInfo,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                <Ionicons
                    name="information-circle-outline"
                    size={21}
                    color={colors.textSecondary}
                />

                <Text
                    style={[
                        styles.inactiveText,
                        {
                            color: colors.textSecondary,
                        },
                    ]}
                >
                    {stats.inactive} compte(s) inactif(s)
                </Text>
            </View>

            {/* RECHERCHE */}

            <Text
                style={[
                    styles.sectionTitle,
                    { color: colors.text },
                ]}
            >
                Liste des utilisateurs
            </Text>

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
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Rechercher un utilisateur..."
                    placeholderTextColor={
                        colors.textSecondary
                    }
                    autoCorrect={false}
                    autoCapitalize="none"
                    style={[
                        styles.searchInput,
                        { color: colors.text },
                    ]}
                />

                {search.length > 0 && (
                    <TouchableOpacity
                        accessibilityLabel="Effacer la recherche"
                        onPress={() => setSearch('')}
                    >
                        <Ionicons
                            name="close-circle"
                            size={21}
                            color={colors.textSecondary}
                        />
                    </TouchableOpacity>
                )}
            </View>

            {/* FILTRE PAR RÔLE */}

            <Text
                style={[
                    styles.filterLabel,
                    {
                        color: colors.textSecondary,
                    },
                ]}
            >
                Rôle
            </Text>

            <FilterGroup
                options={ROLE_FILTERS}
                value={roleFilter}
                onChange={setRoleFilter}
                colors={colors}
                primary={primary}
            />

            {/* FILTRE PAR STATUT */}

            <Text
                style={[
                    styles.filterLabel,
                    {
                        color: colors.textSecondary,
                    },
                ]}
            >
                Statut du compte
            </Text>

            <FilterGroup
                options={STATUS_FILTERS}
                value={statusFilter}
                onChange={setStatusFilter}
                colors={colors}
                primary={primary}
            />

            {/* NOMBRE DE RÉSULTATS */}

            <View style={styles.resultsRow}>
                <Text
                    style={[
                        styles.resultsText,
                        {
                            color: colors.textSecondary,
                        },
                    ]}
                >
                    {filteredUsers.length} résultat(s)
                    sur {users.length}
                </Text>

                {hasFilters && (
                    <TouchableOpacity
                        onPress={resetFilters}
                    >
                        <Text
                            style={[
                                styles.resetText,
                                { color: primary },
                            ]}
                        >
                            Réinitialiser
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    // ======================================
    // 12. PROTECTION ADMINISTRATEUR
    // ======================================

    if (!isAdmin || !token) {
        return (
            <SafeAreaView
                style={[
                    styles.container,
                    {
                        backgroundColor: colors.background,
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
                            styles.messageText,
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
    // 13. INTERFACE PRINCIPALE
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
                title="Gestion des utilisateurs"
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
                            styles.messageText,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        Chargement des utilisateurs...
                    </Text>
                </View>

            ) : error ? (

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
                            styles.messageText,
                            {
                                color: colors.textSecondary,
                            },
                        ]}
                    >
                        {error}
                    </Text>

                    <TouchableOpacity
                        onPress={() => loadUsers()}
                        style={[
                            styles.retryButton,
                            {
                                backgroundColor: primary,
                            },
                        ]}
                    >
                        <Ionicons
                            name="refresh-outline"
                            size={20}
                            color="#FFFFFF"
                        />

                        <Text style={styles.retryText}>
                            Réessayer
                        </Text>
                    </TouchableOpacity>
                </View>

            ) : (

                /* LISTE DES UTILISATEURS */

                <FlatList
                    data={filteredUsers}
                    keyExtractor={(item) =>
                        String(item.id)
                    }
                    renderItem={renderUser}
                    ListHeaderComponent={
                        renderListHeader()
                    }
                    refreshing={refreshing}
                    onRefresh={() => loadUsers(true)}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={
                        styles.listContent
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name="people-outline"
                                size={55}
                                color={
                                    colors.textSecondary
                                }
                            />

                            <Text
                                style={[
                                    styles.messageTitle,
                                    {
                                        color: colors.text,
                                    },
                                ]}
                            >
                                Aucun utilisateur
                            </Text>

                            <Text
                                style={[
                                    styles.messageText,
                                    {
                                        color:
                                            colors.textSecondary,
                                    },
                                ]}
                            >
                                {hasFilters
                                    ? 'Aucun utilisateur ne correspond à vos critères.'
                                    : 'Aucun utilisateur disponible.'}
                            </Text>

                            {hasFilters && (
                                <TouchableOpacity
                                    onPress={resetFilters}
                                >
                                    <Text
                                        style={[
                                            styles.resetText,
                                            { color: primary },
                                        ]}
                                    >
                                        Effacer les filtres
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

// ==========================================
// 14. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    listContent: {
        padding: 18,
        paddingBottom: 35,
    },

    listHeader: {
        gap: 13,
        marginBottom: 12,
    },

    sectionTitle: {
        fontSize: 21,
        fontWeight: '700',
    },

    sectionDescription: {
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 5,
    },

    statsGrid: {
        gap: 12,
    },

    statsRow: {
        flexDirection: 'row',
        gap: 12,
    },

    statCard: {
        flex: 1,
        minHeight: 130,
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
        gap: 7,
    },

    statIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },

    statValue: {
        fontSize: 29,
        fontWeight: '800',
    },

    statTitle: {
        fontSize: 12,
        fontWeight: '500',
    },

    inactiveInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        gap: 10,
        marginBottom: 10,
    },

    inactiveText: {
        fontSize: 13,
        flex: 1,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 13,
        borderWidth: 1,
        paddingHorizontal: 13,
        minHeight: 50,
        gap: 10,
    },

    searchInput: {
        flex: 1,
        fontSize: 14,
        paddingVertical: 12,
    },

    filterLabel: {
        fontSize: 13,
        fontWeight: '600',
    },

    filterGroup: {
        flexDirection: 'row',
        gap: 8,
    },

    filterButton: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    filterText: {
        fontSize: 12,
        fontWeight: '600',
    },

    resultsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 5,
        gap: 10,
    },

    resultsText: {
        fontSize: 12,
        flex: 1,
    },

    resetText: {
        fontSize: 12,
        fontWeight: '700',
    },

    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 15,
        padding: 13,
        gap: 12,
        marginBottom: 10,
    },

    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },

    userInfo: {
        flex: 1,
        minWidth: 0,
        gap: 5,
    },

    userName: {
        fontSize: 15,
        fontWeight: '700',
    },

    userEmail: {
        fontSize: 12,
    },

    badges: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        marginTop: 3,
    },

    roleBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },

    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        gap: 5,
    },

    badgeText: {
        fontSize: 10,
        fontWeight: '700',
    },

    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },

    editButton: {
        width: 39,
        height: 39,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 25,
        gap: 15,
    },

    messageTitle: {
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
    },

    messageText: {
        fontSize: 14,
        lineHeight: 21,
        textAlign: 'center',
    },

    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 23,
        paddingVertical: 13,
        borderRadius: 12,
        gap: 8,
    },

    retryText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },

    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 35,
        paddingHorizontal: 15,
        gap: 12,
    },
});