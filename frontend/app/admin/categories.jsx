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
import { useFocusEffect } from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';
import { fetchSongs } from '../../services/songs.api';

// ==========================================
// 1. CATÉGORIES MUSICALES
// ==========================================

const CATEGORIES = [
    {
        id: 'hiphop',
        name: 'Hip-hop',
        icon: 'mic-outline',
        color: '#F97316',
    },
    {
        id: 'jazz',
        name: 'Jazz',
        icon: 'musical-notes-outline',
        color: '#EAB308',
    },
    {
        id: 'rock',
        name: 'Rock',
        icon: 'flash-outline',
        color: '#EF4444',
    },
    {
        id: 'pop',
        name: 'Pop',
        icon: 'star-outline',
        color: '#EC4899',
    },
    {
        id: 'electronic',
        name: 'Électronique',
        icon: 'pulse-outline',
        color: '#8B5CF6',
    },
    {
        id: 'ambient',
        name: 'Ambient',
        icon: 'cloud-outline',
        color: '#06B6D4',
    },
    {
        id: 'classical',
        name: 'Classique',
        icon: 'musical-note-outline',
        color: '#60A5FA',
    },
    {
        id: 'reggae',
        name: 'Reggae',
        icon: 'sunny-outline',
        color: '#22C55E',
    },
];

const CATEGORY_IDS = new Set(
    CATEGORIES.map((category) => category.id)
);

// ==========================================
// 2. FONCTIONS UTILITAIRES
// ==========================================

function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function formatDuration(duration) {
    const seconds = Math.max(
        0,
        Math.floor(Number(duration) || 0)
    );

    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

// ==========================================
// 3. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminCategoriesScreen() {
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
    // 4. ÉTATS
    // ======================================

    const [songs, setSongs] = useState([]);
    const [search, setSearch] = useState('');

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);

    const focusedRef = useRef(false);
    const requestLock = useRef(false);
    const requestVersion = useRef(0);

    const sessionExpiredRef = useRef(handleSessionExpired);

    sessionExpiredRef.current = handleSessionExpired;

    // ======================================
    // 5. CHARGEMENT DU CATALOGUE
    // ======================================

    const loadSongs = useCallback(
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

            const version = ++requestVersion.current;

            setError(null);

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            try {
                const data = await fetchSongs({ token });

                if (
                    focusedRef.current &&
                    version === requestVersion.current
                ) {
                    setSongs(data);
                }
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
                    'Impossible de charger les catégories.'
                );
            } finally {
                if (version === requestVersion.current) {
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

    // Actualisation à chaque ouverture de la page.
    useFocusEffect(
        useCallback(() => {
            focusedRef.current = true;

            setRefreshing(false);
            loadSongs();

            return () => {
                focusedRef.current = false;
                requestVersion.current += 1;
                requestLock.current = false;
            };
        }, [loadSongs])
    );

    // ======================================
    // 6. STATISTIQUES DES CATÉGORIES
    // ======================================

    const categories = useMemo(() => {
        const total = songs.length;

        const result = CATEGORIES.map((category) => {
            const categorySongs = songs.filter(
                (song) =>
                    normalizeText(song.category) === category.id
            );

            const count = categorySongs.length;

            return {
                ...category,
                count,
                songs: categorySongs,
                percentage:
                    total > 0
                        ? (count / total) * 100
                        : 0,
            };
        });

        // Les chansons sans catégorie ou dont la catégorie
        // est inconnue restent visibles dans une section séparée.
        const otherSongs = songs.filter(
            (song) =>
                !CATEGORY_IDS.has(
                    normalizeText(song.category)
                )
        );

        if (otherSongs.length > 0) {
            result.push({
                id: 'other',
                name: 'Autres / Sans catégorie',
                icon: 'help-circle-outline',
                color: '#94A3B8',
                count: otherSongs.length,
                songs: otherSongs,
                percentage:
                    total > 0
                        ? (otherSongs.length / total) * 100
                        : 0,
            });
        }

        return result;
    }, [songs]);

    const populatedCategories = useMemo(
        () =>
            categories.filter(
                (category) =>
                    category.id !== 'other' &&
                    category.count > 0
            ).length,
        [categories]
    );

    const unclassifiedCount = useMemo(
        () =>
            categories.find(
                (category) => category.id === 'other'
            )?.count ?? 0,
        [categories]
    );

    // ======================================
    // 7. RECHERCHE
    // ======================================

    const filteredCategories = useMemo(() => {
        const query = normalizeText(search);

        if (!query) {
            return categories;
        }

        return categories.filter(
            (category) =>
                normalizeText(category.name).includes(query) ||
                category.id.includes(query)
        );
    }, [categories, search]);

    // Catégorie actuellement sélectionnée.
    const activeCategory = useMemo(
        () =>
            categories.find(
                (category) =>
                    category.id === selectedCategory
            ) ?? null,
        [categories, selectedCategory]
    );

    // ======================================
    // 8. CARTE STATISTIQUE
    // ======================================

    const renderStat = (title, value, icon, accentColor) => (
        <View
            style={[
                styles.statCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                },
            ]}
        >
            <Ionicons
                name={icon}
                size={25}
                color={accentColor}
            />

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
                    styles.statLabel,
                    { color: colors.textSecondary },
                ]}
            >
                {title}
            </Text>
        </View>
    );

    // ======================================
    // 9. CARTE CATÉGORIE
    // ======================================

    const renderCategory = ({ item }) => (
        <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={
                `${item.name}, ${item.count} chansons`
            }
            onPress={() => setSelectedCategory(item.id)}
            style={[
                styles.categoryCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                },
            ]}
        >
            <View style={styles.categoryRow}>
                <View
                    style={[
                        styles.categoryIcon,
                        {
                            backgroundColor: `${item.color}20`,
                        },
                    ]}
                >
                    <Ionicons
                        name={item.icon}
                        size={26}
                        color={item.color}
                    />
                </View>

                <View style={styles.categoryInfo}>
                    <Text
                        style={[
                            styles.categoryName,
                            { color: colors.text },
                        ]}
                    >
                        {item.name}
                    </Text>

                    <Text
                        style={[
                            styles.categoryCount,
                            { color: colors.textSecondary },
                        ]}
                    >
                        {item.count} chanson(s)
                    </Text>
                </View>

                <Text
                    style={[
                        styles.percentage,
                        { color: item.color },
                    ]}
                >
                    {item.percentage.toFixed(1)} %
                </Text>

                <Ionicons
                    name="chevron-forward"
                    size={19}
                    color={colors.textSecondary}
                />
            </View>

            {/* Barre de progression */}
            <View
                style={[
                    styles.progressTrack,
                    { backgroundColor: colors.border },
                ]}
            >
                <View
                    style={[
                        styles.progressFill,
                        {
                            backgroundColor: item.color,
                            width: `${item.percentage}%`,
                        },
                    ]}
                />
            </View>
        </TouchableOpacity>
    );

    // ======================================
    // 10. CHANSON D'UNE CATÉGORIE
    // ======================================

    const renderSong = ({ item }) => (
        <View
            style={[
                styles.songCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                },
            ]}
        >
            <View
                style={[
                    styles.songIcon,
                    {
                        backgroundColor:
                            `${activeCategory?.color ?? primary}20`,
                    },
                ]}
            >
                <Ionicons
                    name="musical-notes-outline"
                    size={24}
                    color={activeCategory?.color ?? primary}
                />
            </View>

            <View style={styles.songInfo}>
                <Text
                    numberOfLines={1}
                    style={[
                        styles.songTitle,
                        { color: colors.text },
                    ]}
                >
                    {item.title}
                </Text>

                <Text
                    numberOfLines={1}
                    style={[
                        styles.songArtist,
                        { color: colors.textSecondary },
                    ]}
                >
                    {item.artist}
                </Text>
            </View>

            <Text
                style={[
                    styles.songDuration,
                    { color: colors.textSecondary },
                ]}
            >
                {formatDuration(item.duration)}
            </Text>
        </View>
    );

    // ======================================
    // 11. EN-TÊTE DES CATÉGORIES
    // ======================================

    const renderListHeader = () => (
        <View style={styles.listHeader}>
            <Text
                style={[
                    styles.title,
                    { color: colors.text },
                ]}
            >
                Catégories musicales
            </Text>

            <Text
                style={[
                    styles.subtitle,
                    { color: colors.textSecondary },
                ]}
            >
                Consultez la répartition du catalogue
                musical de MV Beats.
            </Text>

            {/* Statistiques générales */}
            <View style={styles.statsRow}>
                {renderStat(
                    'Catégories',
                    CATEGORIES.length,
                    'grid-outline',
                    '#F59E0B'
                )}

                {renderStat(
                    'Chansons actives',
                    songs.length,
                    'musical-notes-outline',
                    primary
                )}
            </View>

            <View style={styles.statsRow}>
                {renderStat(
                    'Catégories utilisées',
                    populatedCategories,
                    'checkmark-circle-outline',
                    '#22C55E'
                )}

                {renderStat(
                    'Non classées',
                    unclassifiedCount,
                    'help-circle-outline',
                    '#94A3B8'
                )}
            </View>

            {/* Information */}
            <View
                style={[
                    styles.infoCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                <Ionicons
                    name="information-circle-outline"
                    size={24}
                    color={primary}
                />

                <Text
                    style={[
                        styles.infoText,
                        { color: colors.textSecondary },
                    ]}
                >
                    Sélectionnez une catégorie pour consulter
                    les chansons qui lui sont associées.
                </Text>
            </View>

            {/* Recherche */}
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
                    placeholder="Rechercher une catégorie..."
                    placeholderTextColor={colors.textSecondary}
                    autoCorrect={false}
                    accessibilityLabel="Rechercher une catégorie"
                    style={[
                        styles.searchInput,
                        { color: colors.text },
                    ]}
                />

                {search !== '' && (
                    <TouchableOpacity
                        onPress={() => setSearch('')}
                        accessibilityLabel="Effacer la recherche"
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
                    styles.sectionTitle,
                    { color: colors.text },
                ]}
            >
                Liste des catégories
            </Text>

            <Text
                style={[
                    styles.resultCount,
                    { color: colors.textSecondary },
                ]}
            >
                {filteredCategories.length} résultat(s)
            </Text>
        </View>
    );

    // ======================================
    // 12. EN-TÊTE D'UNE CATÉGORIE
    // ======================================

    const renderCategoryHeader = () => (
        <View style={styles.listHeader}>
            <TouchableOpacity
                onPress={() => setSelectedCategory(null)}
                style={styles.backLink}
                accessibilityRole="button"
            >
                <Ionicons
                    name="arrow-back"
                    size={20}
                    color={primary}
                />

                <Text
                    style={[
                        styles.backLinkText,
                        { color: primary },
                    ]}
                >
                    Toutes les catégories
                </Text>
            </TouchableOpacity>

            <View
                style={[
                    styles.detailCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: activeCategory.color,
                    },
                ]}
            >
                <View
                    style={[
                        styles.detailIcon,
                        {
                            backgroundColor:
                                `${activeCategory.color}20`,
                        },
                    ]}
                >
                    <Ionicons
                        name={activeCategory.icon}
                        size={36}
                        color={activeCategory.color}
                    />
                </View>

                <Text
                    style={[
                        styles.title,
                        { color: colors.text },
                    ]}
                >
                    {activeCategory.name}
                </Text>

                <Text
                    style={[
                        styles.subtitle,
                        { color: colors.textSecondary },
                    ]}
                >
                    {activeCategory.count} chanson(s) active(s)
                </Text>

                <Text
                    style={[
                        styles.detailPercentage,
                        { color: activeCategory.color },
                    ]}
                >
                    {activeCategory.percentage.toFixed(1)} %
                    du catalogue
                </Text>
            </View>

            <Text
                style={[
                    styles.sectionTitle,
                    { color: colors.text },
                ]}
            >
                Chansons associées
            </Text>
        </View>
    );

    // ======================================
    // 13. PROTECTION ADMINISTRATEUR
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
                            styles.message,
                            { color: colors.text },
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
    // 14. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
        >
            <AdminHeader
                title="Gestion des catégories"
                onBack={
                    activeCategory
                        ? () => setSelectedCategory(null)
                        : undefined
                }
            />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator
                        size="large"
                        color={primary}
                    />

                    <Text
                        style={[
                            styles.message,
                            { color: colors.textSecondary },
                        ]}
                    >
                        Chargement des catégories...
                    </Text>
                </View>
            ) : error ? (
                <View style={styles.center}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={50}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.message,
                            { color: colors.text },
                        ]}
                    >
                        {error}
                    </Text>

                    <TouchableOpacity
                        onPress={() => loadSongs()}
                        style={[
                            styles.retryButton,
                            { backgroundColor: primary },
                        ]}
                    >
                        <Ionicons
                            name="refresh-outline"
                            size={21}
                            color="#FFFFFF"
                        />

                        <Text style={styles.retryText}>
                            Réessayer
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    key={
                        activeCategory
                            ? `songs-${activeCategory.id}`
                            : 'categories'
                    }
                    data={
                        activeCategory
                            ? activeCategory.songs
                            : filteredCategories
                    }
                    renderItem={
                        activeCategory
                            ? renderSong
                            : renderCategory
                    }
                    keyExtractor={(item) => String(item.id)}
                    ListHeaderComponent={
                        activeCategory
                            ? renderCategoryHeader()
                            : renderListHeader()
                    }
                    refreshing={refreshing}
                    onRefresh={() => loadSongs(true)}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name={
                                    activeCategory
                                        ? 'musical-notes-outline'
                                        : 'grid-outline'
                                }
                                size={50}
                                color={colors.textSecondary}
                            />

                            <Text
                                style={[
                                    styles.message,
                                    { color: colors.textSecondary },
                                ]}
                            >
                                {activeCategory
                                    ? 'Aucune chanson dans cette catégorie.'
                                    : 'Aucune catégorie trouvée.'}
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

// ==========================================
// 15. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    listContent: {
        padding: 20,
        paddingBottom: 35,
    },

    listHeader: {
        gap: 13,
        marginBottom: 15,
    },

    title: {
        fontSize: 25,
        fontWeight: '800',
    },

    subtitle: {
        fontSize: 13,
        lineHeight: 20,
    },

    sectionTitle: {
        fontSize: 19,
        fontWeight: '700',
    },

    statsRow: {
        flexDirection: 'row',
        gap: 12,
    },

    statCard: {
        flex: 1,
        minHeight: 115,
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
        gap: 7,
    },

    statValue: {
        fontSize: 28,
        fontWeight: '800',
    },

    statLabel: {
        fontSize: 12,
        fontWeight: '500',
    },

    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        padding: 13,
        gap: 10,
    },

    infoText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 18,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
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

    resultCount: {
        fontSize: 12,
    },

    categoryCard: {
        borderRadius: 15,
        borderWidth: 1,
        padding: 14,
        marginBottom: 12,
        gap: 13,
    },

    categoryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
    },

    categoryIcon: {
        width: 48,
        height: 48,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },

    categoryInfo: {
        flex: 1,
        gap: 5,
    },

    categoryName: {
        fontSize: 15,
        fontWeight: '700',
    },

    categoryCount: {
        fontSize: 12,
    },

    percentage: {
        fontSize: 13,
        fontWeight: '700',
    },

    progressTrack: {
        height: 6,
        borderRadius: 4,
        overflow: 'hidden',
    },

    progressFill: {
        height: '100%',
        borderRadius: 4,
    },

    backLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 5,
    },

    backLinkText: {
        fontSize: 14,
        fontWeight: '600',
    },

    detailCard: {
        borderRadius: 20,
        borderWidth: 1,
        padding: 22,
        alignItems: 'center',
        gap: 12,
        marginBottom: 8,
    },

    detailIcon: {
        width: 75,
        height: 75,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },

    detailPercentage: {
        fontSize: 16,
        fontWeight: '700',
    },

    songCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 13,
        borderWidth: 1,
        padding: 12,
        marginBottom: 10,
        gap: 12,
    },

    songIcon: {
        width: 45,
        height: 45,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    songInfo: {
        flex: 1,
        gap: 5,
    },

    songTitle: {
        fontSize: 14,
        fontWeight: '700',
    },

    songArtist: {
        fontSize: 12,
    },

    songDuration: {
        fontSize: 12,
    },

    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 25,
        gap: 15,
    },

    message: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 21,
    },

    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        paddingHorizontal: 22,
        paddingVertical: 13,
        gap: 8,
    },

    retryText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },

    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        gap: 15,
    },
});