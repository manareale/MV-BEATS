import React, {
    useEffect,
    useRef,
} from 'react';

import {
    View,
    Text,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

import AdminHeader from '../../components/admin/AdminHeader';
import ArtistForm from '../../components/admin/ArtistForm';

import {
    createArtist,
} from '../../services/artists.api';

// ==========================================
// 1. ÉCRAN D'AJOUT
// ==========================================

export default function AdminAddArtistScreen() {
    const router = useRouter();

    const { colors } = useTheme();

    const {
        user,
        token,
        handleSessionExpired,
    } = useAuth();

    const danger = colors.error ?? '#EF4444';

    const isAdmin =
        String(user?.role ?? '').toUpperCase() === 'ADMIN';

    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    // ======================================
    // 2. CRÉER L'ARTISTE
    // ======================================

    const handleCreateArtist = async (data) => {
        if (!isAdmin || !token) {
            throw new Error(
                'Vous ne disposez pas des autorisations nécessaires.'
            );
        }

        try {
            // POST /artists
            await createArtist(
                {
                    ...data,
                    source: 'manual',
                },
                { token }
            );

            if (!mountedRef.current) {
                return;
            }

            Alert.alert(
                'Artiste ajouté',
                `« ${data.name} » a été ajouté au catalogue.`,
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
                                router.replace('/admin/artistes');
                            }
                        },
                    },
                ],
                { cancelable: false }
            );

        } catch (error) {
            if (error?.status === 401) {
                handleSessionExpired?.(token);
            }

            // Transmet l'erreur au composant ArtistForm.
            throw error;
        }
    };

    // ======================================
    // 3. PROTECTION ADMINISTRATEUR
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
    // 4. INTERFACE
    // ======================================

    return (
        <SafeAreaView
            style={[
                styles.container,
                { backgroundColor: colors.background },
            ]}
            edges={['top', 'bottom']}
        >
            <AdminHeader title="Ajouter un artiste" />

            <ArtistForm
                heading="Nouvel artiste"
                description="Ajoutez un artiste au catalogue de MV Beats."
                submitLabel="Enregistrer l'artiste"
                onSubmit={handleCreateArtist}
            />
        </SafeAreaView>
    );
}

// ==========================================
// 5. STYLES
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
});