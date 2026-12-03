
import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

export default function PlaylistsScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    // Récupérer les playlists du profil actif
    const {
        playlists,
        totalPlaylists,
    } = useLibrary();

    const styles = createStyles(colors);

    // Retour à la page précédente
    const handleBack = () => {

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }

    };

    // Création d'une playlist
    // Navigation temporaire jusqu'à l'étape 19.8
    const handleCreatePlaylist = () => {

        router.push('/creer-playlist');

    };

    // Consultation d'une playlist
    // Navigation temporaire jusqu'à l'étape 19.9
    const handlePlaylistPress = (playlist) => {

        router.push({
            pathname: '/playlist/[id]',
            params: {
                id: String(playlist.id),
            },
        });

    };
    return (
        <SafeAreaView style={styles.container}>

            {/* En-tête */}
            <View style={styles.header}>

                {/* Bouton Retour */}
                <Pressable
                    style={styles.headerButton}
                    onPress={handleBack}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                >

                    <Ionicons
                        name="arrow-back"
                        size={26}
                        color={colors.text}
                    />

                </Pressable>

                <Text style={styles.headerTitle}>
                    Mes playlists
                </Text>

                {/* Bouton Ajouter */}
                <Pressable
                    style={styles.headerButton}
                    onPress={handleCreatePlaylist}
                    accessibilityRole="button"
                    accessibilityLabel="Créer une playlist"
                >

                    <Ionicons
                        name="add"
                        size={30}
                        color={colors.primary}
                    />

                </Pressable>

            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* Informations générales */}
                <Text style={styles.title}>
                    Votre collection
                </Text>

                <Text style={styles.description}>
                    Retrouvez toutes vos playlists personnelles.
                </Text>

                {/* Nombre de playlists */}
                <Text style={styles.playlistCount}>
                    {totalPlaylists}{' '}
                    {totalPlaylists === 1
                        ? 'playlist'
                        : 'playlists'}
                </Text>

                {/* Bouton de création */}
                <Pressable
                    style={styles.createCard}
                    onPress={handleCreatePlaylist}
                    accessibilityRole="button"
                    accessibilityLabel="Créer une nouvelle playlist"
                >

                    <View style={styles.createIcon}>

                        <Ionicons
                            name="add"
                            size={35}
                            color={colors.primary}
                        />

                    </View>

                    <View style={styles.playlistInfo}>

                        <Text style={styles.createTitle}>
                            Créer une playlist
                        </Text>

                        <Text style={styles.playlistDescription}>
                            Organisez vos chansons préférées
                        </Text>

                    </View>

                    <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.textSecondary}
                    />

                </Pressable>

                {/* Liste des playlists */}
                {playlists.length > 0 ? (

                    <View style={styles.playlistList}>

                        {playlists.map((playlist) => (

                            <Pressable
                                key={playlist.id}
                                style={styles.playlistCard}
                                onPress={() =>
                                    handlePlaylistPress(playlist)
                                }
                                accessibilityRole="button"
                                accessibilityLabel={
                                    `Ouvrir ${playlist.name}`
                                }
                            >

                                {/* Pochette de la playlist */}
                                {playlist.image ? (

                                    <Image
                                        source={{ uri: playlist.image }}
                                        style={styles.playlistImage}
                                    />

                                ) : (

                                    <View
                                        style={[
                                            styles.playlistPlaceholder,
                                            {
                                                backgroundColor:
                                                    playlist.color ||
                                                    colors.card,
                                            },
                                        ]}
                                    >

                                        <Ionicons
                                            name="musical-notes"
                                            size={30}
                                            color="#FFFFFF"
                                        />

                                    </View>

                                )}

                                {/* Informations de la playlist */}
                                <View style={styles.playlistInfo}>

                                    <Text
                                        style={styles.playlistName}
                                        numberOfLines={1}
                                    >
                                        {playlist.name}
                                    </Text>

                                    <Text
                                        style={styles.playlistDescription}
                                        numberOfLines={1}
                                    >
                                        {playlist.description ||
                                            'Aucune description'}
                                    </Text>

                                    <Text style={styles.songCount}>
                                        {playlist.songIds.length}{' '}
                                        {playlist.songIds.length === 1
                                            ? 'chanson'
                                            : 'chansons'}
                                    </Text>

                                </View>

                                {/* Indicateur de navigation */}
                                <Ionicons
                                    name="chevron-forward"
                                    size={20}
                                    color={colors.textSecondary}
                                />

                            </Pressable>

                        ))}

                    </View>

                ) : (

                    /* État vide */
                    <View style={styles.emptyContainer}>

                        <Ionicons
                            name="musical-notes-outline"
                            size={75}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.emptyTitle}>
                            Aucune playlist
                        </Text>

                        <Text style={styles.emptyText}>
                            Créez votre première playlist pour
                            organiser votre musique.
                        </Text>

                        <Pressable
                            style={styles.emptyButton}
                            onPress={handleCreatePlaylist}
                            accessibilityRole="button"
                        >

                            <Text style={styles.emptyButtonText}>
                                Créer ma première playlist
                            </Text>

                        </Pressable>

                    </View>

                )}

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

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 10,
            gap: 12,
        },

        headerButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        headerTitle: {
            flex: 1,
            color: colors.text,
            fontSize: 20,
            fontWeight: '600',
        },

        content: {
            padding: 20,
            paddingBottom: 35,
        },

        title: {
            color: colors.text,
            fontSize: 28,
            fontWeight: 'bold',
        },

        description: {
            color: colors.textSecondary,
            fontSize: 15,
            marginTop: 8,
            lineHeight: 22,
        },

        playlistCount: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 25,
            marginBottom: 15,
        },

        createCard: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            gap: 12,
            marginBottom: 15,
        },

        createIcon: {
            width: 65,
            height: 65,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
        },

        createTitle: {
            color: colors.primary,
            fontSize: 16,
            fontWeight: '600',
        },

        playlistList: {
            gap: 12,
        },

        playlistCard: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            gap: 12,
        },

        playlistImage: {
            width: 65,
            height: 65,
            borderRadius: 8,
        },

        playlistPlaceholder: {
            width: 65,
            height: 65,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
        },

        playlistInfo: {
            flex: 1,
        },

        playlistName: {
            color: colors.text,
            fontSize: 17,
            fontWeight: '600',
        },

        playlistDescription: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 5,
        },

        songCount: {
            color: colors.textSecondary,
            fontSize: 12,
            marginTop: 5,
        },

        emptyContainer: {
            alignItems: 'center',
            paddingVertical: 45,
            paddingHorizontal: 15,
            gap: 15,
        },

        emptyTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
        },

        emptyText: {
            color: colors.textSecondary,
            fontSize: 15,
            textAlign: 'center',
            lineHeight: 22,
        },

        emptyButton: {
            backgroundColor: colors.primary,
            paddingHorizontal: 20,
            paddingVertical: 14,
            borderRadius: 25,
            marginTop: 10,
        },

        emptyButtonText: {
            color: colors.background,
            fontSize: 15,
            fontWeight: 'bold',
            textAlign: 'center',
        },

    });
