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
    useRouter,
    useFocusEffect,
} from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';

import {
    fetchArtists,
    deleteArtist,
} from '../../services/artists.api';

// ==========================================
// 1. FONCTIONS UTILITAIRES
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

// ==========================================
// 2. IMAGE DE L'ARTISTE
// ==========================================

function ArtistAvatar({ uri, colors, primary }) {
    const [failedUri, setFailedUri] = useState(null);

    return (
        <View
            style={[
                styles.avatar,
                { backgroundColor: `${primary}20` },
            ]}
        >
            {uri && failedUri !== uri ? (
                <Image
                    source={{ uri }}
                    style={styles.avatarImage}
                    resizeMode="cover"
                    onError={() => setFailedUri(uri)}
                />
            ) : (
                <Ionicons
                    name="mic-outline"
                    size={27}
                    color={primary}
                />
            )}
        </View>
    );
}

// ==========================================
// 3. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminArtistsScreen() {
    const router = useRouter();

    const { colors } = useTheme();

    const {
        user,
        token,
        handleSessionExpired,
    } = useAuth();

    const primary = colors.primary ?? '#1DB954';
    const danger = colors.error ?? '#EF4444';
    const editColor = '#60A5FA';

    const secondaryText =
        colors.textSecondary ?? colors.text;

    const isAdmin =
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

    // ======================================
    // 4. ÉTATS
    // ======================================

    const [artists, setArtists] = useState([]);
    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);

    const [deletingId, setDeletingId] = useState(null);

    // Protection contre les opérations simultanées.
    const requestLock = useRef(false);
    const deleteLock = useRef(false);

    const focusedRef = useRef(false);
    const requestVersion = useRef(0);

    const sessionExpiredRef = useRef(handleSessionExpired);

    sessionExpiredRef.current = handleSessionExpired;

    // ======================================
    // 5. CHARGEMENT DES ARTISTES
    // ======================================

    const loadArtists = useCallback(
        async (isRefresh = false) => {
            if (
                !isAdmin ||
                !token ||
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
                // GET /artists
                const data = await fetchArtists();

                if (
                    focusedRef.current &&
                    version === requestVersion.current
                ) {
                    setArtists(data);
                }
            } catch (err) {
                if (
                    !focusedRef.current ||
                    version !== requestVersion.current
                ) {
                    return;
                }

                setError(
                    err?.message ??
                    'Impossible de charger les artistes.'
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

    // Actualise les artistes à chaque retour sur la page.
    useFocusEffect(
        useCallback(() => {
            focusedRef.current = true;

            if (!deleteLock.current) {
                setDeletingId(null);
                loadArtists();
            }

            return () => {
                focusedRef.current = false;

                requestVersion.current += 1;
                requestLock.current = false;
            };
        }, [loadArtists])
    );

    // ======================================
    // 6. RECHERCHE
    // ======================================

    const filteredArtists = useMemo(() => {
        const query = normalizeText(search);

        if (!query) {
            return artists;
        }

        return artists.filter((artist) =>
            normalizeText(artist.name).includes(query)
        );
    }, [artists, search]);

    // ======================================
    // 7. AJOUT D'UN ARTISTE
    // ======================================

    const handleAddArtist = () => {
        if (
            !isAdmin ||
            !token ||
            deleteLock.current
        ) {
            return;
        }

        router.push('/admin/ajouter-artiste');
    };

    // ======================================
    // 8. MODIFICATION D'UN ARTISTE
    // ======================================

    const handleEditArtist = (artist) => {
        if (
            !isAdmin ||
            !token ||
            deleteLock.current
        ) {
            return;
        }

        router.push({
            pathname: '/admin/modifier-artiste/[id]',
            params: {
                id: String(artist.id),
            },
        });
    };

    // ======================================
    // 9. SUPPRESSION D'UN ARTISTE
    // ======================================

    const handleDeleteArtist = async (artist) => {
        if (
            !isAdmin ||
            !token ||
            !focusedRef.current ||
            deleteLock.current ||
            requestLock.current
        ) {
            return;
        }

        // Protection provisoire : autorise uniquement
        // les artistes dont le nombre de chansons est
        // connu et égal à zéro.
        if (artist.songCount !== 0) {
            Alert.alert(
                'Suppression impossible',
                'Seuls les artistes sans chanson associée peuvent être supprimés pour le moment.'
            );

            return;
        }

        deleteLock.current = true;

        setDeletingId(artist.id);

        let deleted = false;

        try {
            // DELETE /artists/:id
            await deleteArtist(artist.id, { token });

            deleted = true;

            if (focusedRef.current) {
                setArtists((previous) =>
                    previous.filter(
                        (item) => item.id !== artist.id
                    )
                );
            }
        } catch (err) {
            if (!focusedRef.current) {
                return;
            }

            if (err?.status === 401) {
                sessionExpiredRef.current?.(token);
                return;
            }

            Alert.alert(
                'Erreur',
                err?.message ??
                "Impossible de supprimer l'artiste."
            );
        } finally {
            deleteLock.current = false;

            if (focusedRef.current) {
                setDeletingId(null);
            }
        }

        if (focusedRef.current) {
            await loadArtists(true);

            if (deleted && focusedRef.current) {
                Alert.alert(
                    'Artiste supprimé',
                    `« ${artist.name} » a été supprimé.`
                );
            }
        }
    };

    // Confirmation avant suppression.
    const confirmDelete = (artist) => {
        if (
            deleteLock.current ||
            requestLock.current
        ) {
            return;
        }

        if (artist.songCount === null ||
            artist.songCount === undefined) {
            Alert.alert(
                'Suppression indisponible',
                "Le nombre de chansons de cet artiste n'est pas disponible."
            );

            return;
        }

        if (artist.songCount > 0) {
            Alert.alert(
                'Suppression impossible',
                `Cet artiste possède ${artist.songCount} chanson(s). La suppression est bloquée pour protéger le catalogue.`
            );

            return;
        }

        Alert.alert(
            "Supprimer l'artiste",
            `Voulez-vous vraiment supprimer « ${artist.name} » ?`,
            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: () =>
                        handleDeleteArtist(artist),
                },
            ],
            { cancelable: true }
        );
    };

    // ======================================
    // 10. AFFICHAGE D'UN ARTISTE
    // ======================================

    const renderArtist = ({ item }) => {
        const isDeleting = deletingId === item.id;

        const actionsDisabled =
            deletingId !== null ||
            loading ||
            refreshing;

        const songCountLabel =
            item.songCount == null
                ? 'Nombre de chansons indisponible'
                : `${item.songCount} chanson${item.songCount === 1 ? '' : 's'}`;

        return (
            <View
                style={[
                    styles.artistCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                {/* Image */}

                <ArtistAvatar
                    uri={item.image}
                    colors={colors}
                    primary={primary}
                />

                {/* Informations */}

                <View style={styles.artistInfo}>
                    <Text
                        style={[
                            styles.artistName,
                            { color: colors.text },
                        ]}
                        numberOfLines={1}
                    >
                        {item.name}
                    </Text>

                    <Text
                        style={[
                            styles.artistDetails,
                            { color: secondaryText },
                        ]}
                        numberOfLines={2}
                    >
                        {songCountLabel}
                    </Text>

                    {item.website && (
                        <Text
                            style={[
                                styles.website,
                                { color: primary },
                            ]}
                            numberOfLines={1}
                        >
                            {item.website}
                        </Text>
                    )}
                </View>

                {/* Bouton modifier */}

                <TouchableOpacity
                    style={[
                        styles.actionButton,
                        {
                            backgroundColor: `${editColor}20`,
                            opacity: actionsDisabled
                                ? 0.5
                                : 1,
                        },
                    ]}
                    onPress={() =>
                        handleEditArtist(item)
                    }
                    disabled={actionsDisabled}
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Modifier ${item.name}`
                    }
                >
                    <Ionicons
                        name="create-outline"
                        size={21}
                        color={editColor}
                    />
                </TouchableOpacity>

                {/* Bouton supprimer */}

                <TouchableOpacity
                    style={[
                        styles.actionButton,
                        {
                            backgroundColor: `${danger}20`,
                            opacity:
                                actionsDisabled && !isDeleting
                                    ? 0.5
                                    : 1,
                        },
                    ]}
                    onPress={() =>
                        confirmDelete(item)
                    }
                    disabled={actionsDisabled}
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Supprimer ${item.name}`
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
                            size={21}
                            color={danger}
                        />
                    )}
                </TouchableOpacity>
            </View>
        );
    };

    // ======================================
    // 11. PROTECTION ADMINISTRATEUR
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
                        Vous ne disposez pas des autorisations
                        nécessaires.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    // ======================================
    // 12. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="Gestion des artistes" />

            <View style={styles.content}>

                {/* TITRE */}

                <Text
                    style={[
                        styles.title,
                        { color: colors.text },
                    ]}
                >
                    Artistes
                </Text>

                <Text
                    style={[
                        styles.subtitle,
                        { color: secondaryText },
                    ]}
                >
                    {loading
                        ? 'Chargement des artistes...'
                        : error
                            ? `${artists.length} artistes chargés`
                            : `${artists.length} artistes disponibles`}
                </Text>

                {/* BOUTON AJOUTER */}

                <TouchableOpacity
                    style={[
                        styles.addButton,
                        { backgroundColor: primary },
                    ]}
                    onPress={handleAddArtist}
                    disabled={deletingId !== null}
                    accessibilityRole="button"
                >
                    <Ionicons
                        name="add-circle-outline"
                        size={24}
                        color="#FFFFFF"
                    />

                    <Text style={styles.addButtonText}>
                        Ajouter un artiste
                    </Text>
                </TouchableOpacity>

                {/* BARRE DE RECHERCHE */}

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
                        color={secondaryText}
                    />

                    <TextInput
                        style={[
                            styles.searchInput,
                            { color: colors.text },
                        ]}
                        placeholder="Rechercher un artiste..."
                        placeholderTextColor={secondaryText}
                        value={search}
                        onChangeText={setSearch}
                        autoCorrect={false}
                        accessibilityLabel="Rechercher un artiste"
                    />

                    {search !== '' && (
                        <TouchableOpacity
                            onPress={() => setSearch('')}
                            accessibilityLabel="Effacer la recherche"
                        >
                            <Ionicons
                                name="close-circle"
                                size={21}
                                color={secondaryText}
                            />
                        </TouchableOpacity>
                    )}
                </View>

                {/* NOMBRE DE RÉSULTATS */}

                {search.trim() !== '' && !loading && (
                    <Text
                        style={[
                            styles.resultCount,
                            { color: secondaryText },
                        ]}
                    >
                        {filteredArtists.length} résultat(s)
                    </Text>
                )}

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
                            size={24}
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
                            onPress={() => loadArtists(true)}
                            disabled={
                                refreshing ||
                                deletingId !== null
                            }
                            accessibilityLabel="Réessayer"
                        >
                            <Ionicons
                                name="refresh"
                                size={24}
                                color={danger}
                            />
                        </TouchableOpacity>
                    </View>
                )}

                {/* LISTE DES ARTISTES */}

                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator
                            size="large"
                            color={primary}
                        />

                        <Text
                            style={[
                                styles.message,
                                { color: secondaryText },
                            ]}
                        >
                            Chargement des artistes...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredArtists}
                        renderItem={renderArtist}
                        keyExtractor={(item) =>
                            String(item.id)
                        }
                        refreshing={refreshing}
                        onRefresh={() => loadArtists(true)}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={[
                            styles.listContent,
                            filteredArtists.length === 0 &&
                            styles.emptyList,
                        ]}
                        ListEmptyComponent={
                            !error ? (
                                <View style={styles.center}>
                                    <Ionicons
                                        name="mic-outline"
                                        size={55}
                                        color={secondaryText}
                                    />

                                    <Text
                                        style={[
                                            styles.message,
                                            { color: secondaryText },
                                        ]}
                                    >
                                        {search.trim()
                                            ? 'Aucun artiste trouvé.'
                                            : 'Aucun artiste disponible.'}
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
// 13. STYLES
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
        fontSize: 26,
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
        minHeight: 52,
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

    artistCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        padding: 10,
        marginBottom: 10,
        gap: 10,
    },

    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },

    avatarImage: {
        width: '100%',
        height: '100%',
    },

    artistInfo: {
        flex: 1,
        minWidth: 0,
    },

    artistName: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 5,
    },

    artistDetails: {
        fontSize: 12,
        marginBottom: 3,
    },

    website: {
        fontSize: 10,
    },

    actionButton: {
        width: 38,
        height: 40,
        borderRadius: 10,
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