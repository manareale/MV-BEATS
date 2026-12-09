import React, {
    useState,
    useCallback,
    useMemo,
    useRef,
} from 'react';

import {
    View,
    Text,
    TextInput,
    FlatList,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
    useFocusEffect,
    useRouter,
} from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';

import {
    fetchSongs,
    deleteSong,
} from '../../services/songs.api';

// ==========================================
// 1. FONCTIONS UTILITAIRES
// ==========================================

// Facilite la recherche avec ou sans accents.
function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

// Convertit les secondes en minutes:secondes.
function formatDuration(duration) {
    const seconds = Math.max(
        0,
        Math.floor(Number(duration) || 0)
    );

    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

// Traduction des catégories.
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

// ==========================================
// 2. COMPOSANT POCHETTE
// ==========================================

function SongCover({ uri, colors }) {
    const [failedUri, setFailedUri] = useState(null);

    return (
        <View
            style={[
                styles.cover,
                { backgroundColor: colors.background },
            ]}
        >
            {uri && failedUri !== uri ? (
                <Image
                    source={{ uri }}
                    style={styles.coverImage}
                    resizeMode="cover"
                    onError={() => setFailedUri(uri)}
                />
            ) : (
                <Ionicons
                    name="musical-notes"
                    size={25}
                    color={colors.textSecondary}
                />
            )}
        </View>
    );
}

// ==========================================
// 3. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminSongsScreen() {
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
    // 4. ÉTATS
    // ======================================

    const [songs, setSongs] = useState([]);
    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);

    const [deletingId, setDeletingId] = useState(null);

    // Empêche les opérations simultanées.
    const requestLock = useRef(false);
    const deleteLock = useRef(false);
    const requestVersion = useRef(0);
    const mountedRef = useRef(false);

    const sessionExpiredRef = useRef(handleSessionExpired);
    sessionExpiredRef.current = handleSessionExpired;

    // ======================================
    // 5. CHARGEMENT DES CHANSONS
    // ======================================

    const loadSongs = useCallback(
        async (isRefresh = false) => {
            if (
                !token ||
                !isAdmin ||
                requestLock.current ||
                deleteLock.current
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
                    mountedRef.current &&
                    version === requestVersion.current
                ) {
                    setSongs(data);
                }
            } catch (err) {
                if (
                    !mountedRef.current ||
                    version !== requestVersion.current
                ) {
                    return;
                }

                if (err?.status === 401) {
                    sessionExpiredRef.current(token);
                    return;
                }

                setError(
                    err?.message ??
                    'Impossible de charger les chansons.'
                );
            } finally {
                if (version === requestVersion.current) {
                    requestLock.current = false;

                    if (mountedRef.current) {
                        setLoading(false);
                        setRefreshing(false);
                    }
                }
            }
        },
        [token, isAdmin]
    );

    // Recharge le catalogue à chaque retour sur la page.
    useFocusEffect(
        useCallback(() => {
            mountedRef.current = true;

            loadSongs();

            return () => {
                mountedRef.current = false;
                requestVersion.current += 1;
                requestLock.current = false;
            };
        }, [loadSongs])
    );

    // ======================================
    // 6. RECHERCHE
    // ======================================

    const filteredSongs = useMemo(() => {
        const query = normalizeText(search);

        if (!query) {
            return songs;
        }

        return songs.filter((song) => {
            const title = normalizeText(song.title);
            const artist = normalizeText(song.artist);

            const category = normalizeText(
                CATEGORY_LABELS[song.category] ??
                song.category
            );

            return (
                title.includes(query) ||
                artist.includes(query) ||
                category.includes(query)
            );
        });
    }, [songs, search]);

    // ======================================
    // 7. SUPPRESSION
    // ======================================

    const handleDelete = async (song) => {
        if (
            !isAdmin ||
            !token ||
            deleteLock.current ||
            requestLock.current ||
            !mountedRef.current
        ) {
            return;
        }

        deleteLock.current = true;
        setDeletingId(song.id);

        let deleted = false;

        try {
            await deleteSong(song.id, { token });

            deleted = true;

            if (mountedRef.current) {
                // Retire immédiatement la chanson de la liste.
                setSongs((previous) =>
                    previous.filter(
                        (item) => item.id !== song.id
                    )
                );
            }
        } catch (err) {
            if (!mountedRef.current) {
                return;
            }

            if (err?.status === 401) {
                sessionExpiredRef.current(token);
                return;
            }

            Alert.alert(
                'Erreur',
                err?.message ??
                'Impossible de supprimer cette chanson.'
            );
        } finally {
            deleteLock.current = false;

            if (mountedRef.current) {
                setDeletingId(null);
            }
        }

        if (deleted && mountedRef.current) {
            // Vérifie le catalogue auprès du serveur.
            await loadSongs(true);

            if (mountedRef.current) {
                Alert.alert(
                    'Succès',
                    'La chanson a été supprimée du catalogue.'
                );
            }
        }
    };

    // Demande une confirmation avant la suppression.
    const confirmDelete = (song) => {
        if (
            deleteLock.current ||
            requestLock.current
        ) {
            return;
        }

        Alert.alert(
            'Supprimer la chanson',
            `Voulez-vous vraiment supprimer « ${song.title} » du catalogue ?`,
            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: () => handleDelete(song),
                },
            ],
            { cancelable: true }
        );
    };

    // ======================================
    // 8. AJOUT DE CHANSON
    // ======================================

    const handleAddSong = () => {
        if (
            !isAdmin ||
            !token ||
            deleteLock.current
        ) {
            return;
        }

        router.push('/admin/ajouter-chanson');
    };
    // ======================================
    // 9. AFFICHAGE D'UNE CHANSON
    // ======================================

    const renderSong = ({ item }) => {
        const isDeleting = deletingId === item.id;

        return (
            <View
                style={[
                    styles.songCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                <SongCover
                    uri={item.coverUri}
                    colors={colors}
                />

                <View style={styles.songInfo}>
                    <Text
                        style={[
                            styles.songTitle,
                            { color: colors.text },
                        ]}
                        numberOfLines={1}
                    >
                        {item.title}
                    </Text>

                    <Text
                        style={[
                            styles.artistName,
                            { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                    >
                        {item.artist}
                    </Text>

                    <Text
                        style={[
                            styles.songDetails,
                            { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                    >
                        {CATEGORY_LABELS[item.category] ??
                            item.category ??
                            'Sans catégorie'}

                        {' · '}

                        {formatDuration(item.duration)}
                    </Text>
                </View>

                <TouchableOpacity
                    style={[
                        styles.deleteButton,
                        {
                            backgroundColor: `${danger}20`,
                            opacity:
                                deletingId !== null &&
                                    !isDeleting
                                    ? 0.4
                                    : 1,
                        },
                    ]}
                    disabled={
                        deletingId !== null ||
                        loading ||
                        refreshing
                    }
                    onPress={() => confirmDelete(item)}
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Supprimer ${item.title}`
                    }
                >
                    {isDeleting ? (
                        <ActivityIndicator
                            size="small"
                            color={danger}
                        />
                    ) : (
                        <Ionicons
                            name="trash-outline"
                            size={22}
                            color={danger}
                        />
                    )}
                </TouchableOpacity>
            </View>
        );
    };

    // ======================================
    // 10. PROTECTION SUPPLÉMENTAIRE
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
                        size={48}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.message,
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
    // 11. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="Gestion des chansons" />

            <View style={styles.content}>
                <Text
                    style={[
                        styles.title,
                        { color: colors.text },
                    ]}
                >
                    Catalogue musical
                </Text>

                <Text
                    style={[
                        styles.subtitle,
                        { color: colors.textSecondary },
                    ]}
                >
                    {loading
                        ? 'Chargement du catalogue...'
                        : error
                            ? `${songs.length} chansons chargées`
                            : `${songs.length} chansons disponibles`}
                </Text>

                {/* Bouton d'ajout */}
                <TouchableOpacity
                    style={[
                        styles.addButton,
                        { backgroundColor: primary },
                    ]}
                    onPress={handleAddSong}
                    accessibilityRole="button"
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

                {/* Barre de recherche */}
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
                        placeholder="Rechercher une chanson..."
                        placeholderTextColor={colors.textSecondary}
                        value={search}
                        onChangeText={setSearch}
                        autoCorrect={false}
                        accessibilityLabel="Rechercher une chanson"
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

                {/* Nombre de résultats */}
                {search.trim() !== '' && !loading && (
                    <Text
                        style={[
                            styles.resultCount,
                            { color: colors.textSecondary },
                        ]}
                    >
                        {filteredSongs.length} résultat(s)
                    </Text>
                )}

                {/* Message d'erreur */}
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
                            size={25}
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

                        <TouchableOpacity
                            onPress={() => loadSongs(true)}
                            disabled={
                                refreshing ||
                                deletingId !== null
                            }
                        >
                            <Ionicons
                                name="refresh"
                                size={25}
                                color={danger}
                            />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Chargement initial */}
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
                            Chargement des chansons...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredSongs}
                        renderItem={renderSong}
                        keyExtractor={(item) => String(item.id)}
                        refreshing={refreshing}
                        onRefresh={() => loadSongs(true)}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={[
                            styles.listContent,
                            filteredSongs.length === 0 &&
                            styles.emptyList,
                        ]}
                        ListEmptyComponent={
                            !error ? (
                                <View style={styles.center}>
                                    <Ionicons
                                        name="musical-notes-outline"
                                        size={55}
                                        color={colors.textSecondary}
                                    />

                                    <Text
                                        style={[
                                            styles.message,
                                            { color: colors.textSecondary },
                                        ]}
                                    >
                                        {search.trim()
                                            ? 'Aucune chanson trouvée.'
                                            : 'Le catalogue est vide.'}
                                    </Text>
                                </View>
                            ) : null
                        }
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

// ==========================================
// 12. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },

    title: {
        fontSize: 25,
        fontWeight: '800',
        marginBottom: 6,
    },

    subtitle: {
        fontSize: 14,
        marginBottom: 20,
    },

    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        borderRadius: 14,
        gap: 10,
        marginBottom: 18,
    },

    addButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 52,
        gap: 10,
        marginBottom: 16,
    },

    searchInput: {
        flex: 1,
        fontSize: 14,
    },

    resultCount: {
        fontSize: 12,
        marginBottom: 12,
    },

    listContent: {
        paddingBottom: 25,
    },

    songCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        padding: 10,
        marginBottom: 10,
        gap: 12,
    },

    cover: {
        width: 60,
        height: 60,
        borderRadius: 9,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },

    coverImage: {
        width: '100%',
        height: '100%',
    },

    songInfo: {
        flex: 1,
    },

    songTitle: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },

    artistName: {
        fontSize: 13,
        marginBottom: 5,
    },

    songDetails: {
        fontSize: 11,
    },

    deleteButton: {
        width: 42,
        height: 42,
        borderRadius: 11,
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

    message: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 21,
    },

    emptyList: {
        flexGrow: 1,
    },

    errorCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        gap: 10,
        marginBottom: 15,
    },

    errorText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 19,
    },
});