import React, {
    useState,
    useEffect,
    useRef,
} from 'react';

import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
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
import ArtistForm from '../../../components/admin/ArtistForm';

import {
    fetchArtistById,
    updateArtist,
} from '../../../services/artists.api';

// ==========================================
// 1. ÉCRAN PRINCIPAL
// ==========================================

export default function AdminEditArtistScreen() {
    const router = useRouter();

    const { id } = useLocalSearchParams();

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

    // Récupération et validation de l'identifiant.
    const artistId = Array.isArray(id)
        ? Number(id[0])
        : Number(id);

    const validId =
        Number.isSafeInteger(artistId) &&
        artistId > 0;

    // ======================================
    // 2. ÉTATS
    // ======================================

    const [artist, setArtist] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // ======================================
    // 3. CHARGER L'ARTISTE
    // ======================================

    useEffect(() => {
        if (!isAdmin || !token) {
            return;
        }

        if (!validId) {
            setError("Identifiant d'artiste invalide.");
            setLoading(false);
            return;
        }

        let active = true;

        const loadArtist = async () => {
            setLoading(true);
            setError(null);
            setArtist(null);

            try {
                // GET /artists/:id
                const data = await fetchArtistById(
                    artistId
                );

                if (!active) {
                    return;
                }

                if (!data) {
                    setError('Artiste introuvable.');
                    return;
                }

                setArtist(data);

            } catch (err) {
                if (active) {
                    setError(
                        err?.message ??
                        "Impossible de charger l'artiste."
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadArtist();

        return () => {
            active = false;
        };

    }, [
        artistId,
        validId,
        isAdmin,
        token,
        reloadKey,
    ]);

    // ======================================
    // 4. MODIFIER L'ARTISTE
    // ======================================

    const handleUpdateArtist = async (data) => {
        if (!isAdmin || !token) {
            throw new Error(
                'Vous ne disposez pas des autorisations nécessaires.'
            );
        }

        if (!validId || !artist) {
            throw new Error('Artiste introuvable.');
        }

        try {
            // PUT /artists/:id
            await updateArtist(
                artistId,
                data,
                { token }
            );

            if (!mountedRef.current) {
                return;
            }

            Alert.alert(
                'Artiste modifié',
                `Les informations de « ${data.name} » ont été mises à jour.`,
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            if (!mountedRef.current) {
                                return;
                            }

                            if (router.canGoBack()) {
                                router.back();
                            } else {
                                router.replace(
                                    '/admin/artistes'
                                );
                            }
                        },
                    },
                ],
                { cancelable: false }
            );

        } catch (err) {
            if (err?.status === 401) {
                handleSessionExpired?.(token);
            }

            // ArtistForm affichera le message d'erreur.
            throw err;
        }
    };

    // ======================================
    // 5. PROTECTION ADMINISTRATEUR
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
    // 6. INTERFACE PRINCIPALE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                {
                    backgroundColor: colors.background,
                },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="Modifier un artiste" />

            {/* CHARGEMENT */}

            {loading ? (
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
                        Chargement de l'artiste...
                    </Text>
                </View>

            ) : error || !artist ? (

                /* MESSAGE D'ERREUR */

                <View style={styles.center}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={55}
                        color={danger}
                    />

                    <Text
                        style={[
                            styles.errorTitle,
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
                        {error ?? 'Artiste introuvable.'}
                    </Text>

                    {validId && (
                        <TouchableOpacity
                            style={[
                                styles.retryButton,
                                {
                                    backgroundColor: primary,
                                },
                            ]}
                            onPress={() =>
                                setReloadKey(
                                    (value) => value + 1
                                )
                            }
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
                    )}

                    <TouchableOpacity
                        style={[
                            styles.backButton,
                            {
                                borderColor: colors.border,
                            },
                        ]}
                        onPress={() => {
                            if (router.canGoBack()) {
                                router.back();
                            } else {
                                router.replace(
                                    '/admin/artistes'
                                );
                            }
                        }}
                    >
                        <Ionicons
                            name="arrow-back-outline"
                            size={21}
                            color={colors.text}
                        />

                        <Text
                            style={[
                                styles.backText,
                                { color: colors.text },
                            ]}
                        >
                            Retour aux artistes
                        </Text>
                    </TouchableOpacity>
                </View>

            ) : (

                /* FORMULAIRE PRÉREMPLI */

                <ArtistForm
                    key={artist.id}
                    initialValues={artist}
                    heading="Modifier l'artiste"
                    description={
                        `Modifiez les informations de ${artist.name}.`
                    }
                    submitLabel="Enregistrer les modifications"
                    onSubmit={handleUpdateArtist}
                />
            )}
        </SafeAreaView>
    );
}

// ==========================================
// 7. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
        lineHeight: 22,
    },

    errorTitle: {
        fontSize: 20,
        fontWeight: '700',
        textAlign: 'center',
    },

    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25,
        paddingVertical: 14,
        borderRadius: 12,
        gap: 10,
        marginTop: 10,
    },

    retryText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },

    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25,
        paddingVertical: 14,
        borderWidth: 1,
        borderRadius: 12,
        gap: 10,
    },

    backText: {
        fontSize: 14,
        fontWeight: '600',
    },
});