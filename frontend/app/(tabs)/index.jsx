
import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useLibrary } from '../../contexts/LibraryContext';

// Composants réutilisables
import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import PlaylistCard from '../../components/PlaylistCard';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';

// Données temporaires
import {
    songs,
    artists,
} from '../../data/mockData';

export default function HomeScreen() {

    const router = useRouter();

    // Thème actif
    const { colors } = useTheme();

    // Profil actif
    const { profile } = useAuth();

    // Lecteur musical
    const { playOrToggle } = usePlayer();

    // Bibliothèque musicale
    const {
        favoriteSongs,
        totalPlaylists,
        totalFavorites,
        totalSongsInPlaylists,
        recentPlaylists,
        recentAdditions,
    } = useLibrary();

    const styles = createStyles(colors);

    // ==========================================
    // STATISTIQUES
    // ==========================================

    const stats = [
        {
            id: 'playlists',
            label: 'Playlists',
            value: totalPlaylists,
            icon: 'list-outline',
            route: '/playlists',
        },
        {
            id: 'favorites',
            label: 'Favoris',
            value: totalFavorites,
            icon: 'heart-outline',
            route: '/favoris',
        },
        {
            id: 'songs',
            label: 'Chansons',
            value: totalSongsInPlaylists,
            icon: 'musical-notes-outline',
            route: '/statistiques',
        },
    ];

    // ==========================================
    // NAVIGATION
    // ==========================================

    // Ouvrir les détails d'une chanson
    const handleSongPress = (song) => {

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // Lancer ou mettre en pause une chanson
    const handlePlaySong = (song) => {

        playOrToggle(song);

    };

    // Ouvrir une playlist
    const handlePlaylistPress = (playlist) => {

        router.push({
            pathname: '/playlist/[id]',
            params: {
                id: String(playlist.id),
            },
        });

    };

    // Afficher les informations d'un artiste
    const handleArtistPress = (artist) => {

        Alert.alert(
            'Artiste',
            artist.name
        );

    };

    // ==========================================
    // FORMATAGE DES DATES
    // ==========================================

    const formatDate = (dateString) => {

        if (!dateString) {
            return '';
        }

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) {
            return 'Date inconnue';
        }

        const formattedDate = date.toLocaleDateString(
            'fr-CA',
            {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
            }
        );

        const formattedTime = date.toLocaleTimeString(
            'fr-CA',
            {
                hour: '2-digit',
                minute: '2-digit',
            }
        );

        return `${formattedDate} à ${formattedTime}`;

    };

    // ==========================================
    // AFFICHAGE
    // ==========================================

    return (

        <SafeAreaView
            style={styles.container}
            edges={['top', 'left', 'right']}
        >

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* ============================= */}
                {/* EN-TÊTE */}
                {/* ============================= */}

                <View style={styles.header}>

                    <View style={styles.logoContainer}>

                        <Ionicons
                            name="musical-notes"
                            size={30}
                            color={colors.primary}
                        />

                        <Text style={styles.logo}>
                            MV Beats
                        </Text>

                    </View>

                    <Pressable
                        style={styles.profileButton}
                        onPress={() =>
                            router.navigate('/profil')
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Ouvrir mon profil"
                    >

                        <Ionicons
                            name="person-circle-outline"
                            size={36}
                            color={colors.text}
                        />

                    </Pressable>

                </View>

                {/* ============================= */}
                {/* MESSAGE DE BIENVENUE */}
                {/* ============================= */}

                <View style={styles.welcomeContainer}>

                    <Text style={styles.welcomeTitle}>
                        Bonjour, {profile?.name || 'Utilisateur'}
                    </Text>

                    <Text style={styles.welcomeSubtitle}>
                        Retrouvez votre univers musical.
                    </Text>

                </View>

                {/* ============================= */}
                {/* STATISTIQUES RAPIDES */}
                {/* ============================= */}

                <View style={styles.statsContainer}>

                    {stats.map((stat) => (

                        <Pressable
                            key={stat.id}
                            style={({ pressed }) => [
                                styles.statCard,
                                {
                                    opacity: pressed ? 0.7 : 1,
                                },
                            ]}
                            onPress={() =>
                                router.push(stat.route)
                            }
                            accessibilityRole="button"
                            accessibilityLabel={
                                `${stat.label} : ${stat.value}`
                            }
                        >

                            <Ionicons
                                name={stat.icon}
                                size={26}
                                color={colors.primary}
                            />

                            <Text style={styles.statValue}>
                                {stat.value}
                            </Text>

                            <Text style={styles.statLabel}>
                                {stat.label}
                            </Text>

                        </Pressable>

                    ))}

                </View>

                <Text style={styles.statsDescription}>

                    Le nombre de chansons correspond au total
                    des chansons présentes dans vos playlists.

                </Text>

                {/* Accès aux statistiques détaillées */}
                <Pressable
                    style={styles.statisticsButton}
                    onPress={() =>
                        router.push('/statistiques')
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Voir mes statistiques"
                >

                    <Ionicons
                        name="stats-chart-outline"
                        size={23}
                        color={colors.primary}
                    />

                    <Text style={styles.statisticsButtonText}>
                        Voir mes statistiques
                    </Text>

                    <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.textSecondary}
                    />

                </Pressable>

                {/* ============================= */}
                {/* PLAYLISTS RÉCENTES */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader
                        title="Playlists récentes"
                        onSeeAll={() =>
                            router.push('/playlists')
                        }
                    />

                    <Text style={styles.sectionDescription}>
                        Vos playlists les plus récemment modifiées.
                    </Text>

                    {recentPlaylists.length > 0 ? (

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={
                                styles.horizontalList
                            }
                        >

                            {recentPlaylists
                                .slice(0, 5)
                                .map((playlist) => (

                                    <PlaylistCard
                                        key={playlist.id}
                                        playlist={playlist}
                                        onPress={() =>
                                            handlePlaylistPress(
                                                playlist
                                            )
                                        }
                                    />

                                ))}

                        </ScrollView>

                    ) : (

                        // État vide des playlists
                        <EmptyState
                            icon="list-outline"
                            title="Aucune playlist"
                            message="Créez votre première playlist."
                            buttonText="Créer une playlist"
                            onPress={() =>
                                router.push('/creer-playlist')
                            }
                        />

                    )}

                </View>

                {/* ============================= */}
                {/* AJOUTS RÉCENTS */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader title="Ajouts récents" />

                    <Text style={styles.sectionDescription}>

                        Les dernières chansons ajoutées à vos
                        favoris et à vos playlists.

                    </Text>

                    {recentAdditions.length > 0 ? (

                        recentAdditions
                            .slice(0, 5)
                            .map((addition) => (

                                <View
                                    key={addition.id}
                                    style={styles.additionCard}
                                >

                                    <SongCard
                                        song={addition.song}
                                        onPress={handleSongPress}
                                        onPlay={handlePlaySong}
                                    />

                                    <View style={styles.additionFooter}>

                                        {/* Destination de l'ajout */}
                                        <Pressable
                                            style={
                                                styles.additionTypeContainer
                                            }
                                            onPress={() => {

                                                if (
                                                    addition.type ===
                                                    'favorite'
                                                ) {

                                                    router.push('/favoris');

                                                } else {

                                                    router.push({
                                                        pathname:
                                                            '/playlist/[id]',

                                                        params: {
                                                            id: String(
                                                                addition.playlistId
                                                            ),
                                                        },
                                                    });

                                                }

                                            }}
                                            accessibilityRole="button"
                                            accessibilityLabel={
                                                addition.label
                                            }
                                        >

                                            <Ionicons
                                                name={
                                                    addition.type ===
                                                    'favorite'
                                                        ? 'heart'
                                                        : 'list-outline'
                                                }
                                                size={16}
                                                color={colors.primary}
                                            />

                                            <Text
                                                style={styles.additionLabel}
                                                numberOfLines={1}
                                            >
                                                {addition.label}
                                            </Text>

                                            <Ionicons
                                                name="chevron-forward"
                                                size={14}
                                                color={colors.primary}
                                            />

                                        </Pressable>

                                        {/* Date de l'ajout */}
                                        <View style={styles.dateContainer}>

                                            <Ionicons
                                                name="time-outline"
                                                size={14}
                                                color={colors.textSecondary}
                                            />

                                            <Text style={styles.dateText}>

                                                {formatDate(
                                                    addition.addedAt
                                                )}

                                            </Text>

                                        </View>

                                    </View>

                                </View>

                            ))

                    ) : (

                        // État vide des ajouts récents
                        <EmptyState
                            icon="time-outline"
                            title="Aucun ajout récent"
                            message="Ajoutez des chansons à vos favoris ou à une playlist pour les retrouver ici."
                            buttonText="Explorer les chansons"
                            onPress={() =>
                                router.navigate('/explorer')
                            }
                        />

                    )}

                </View>

                {/* ============================= */}
                {/* MES FAVORIS */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader
                        title="Mes favoris"
                        onSeeAll={() =>
                            router.push('/favoris')
                        }
                    />

                    {favoriteSongs.length > 0 ? (

                        favoriteSongs
                            .slice(0, 3)
                            .map((song) => (

                                <SongCard
                                    key={song.id}
                                    song={song}
                                    onPress={handleSongPress}
                                    onPlay={handlePlaySong}
                                />

                            ))

                    ) : (

                        // État vide des favoris
                        <EmptyState
                            icon="heart-outline"
                            title="Aucun favori"
                            message="Retrouvez ici vos chansons préférées."
                            buttonText="Découvrir des chansons"
                            onPress={() =>
                                router.navigate('/explorer')
                            }
                        />

                    )}

                </View>

                {/* ============================= */}
                {/* SÉLECTION MUSICALE */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader
                        title="Sélection musicale"
                        onSeeAll={() =>
                            router.navigate('/explorer')
                        }
                    />

                    {songs.slice(0, 5).map((song) => (

                        <SongCard
                            key={song.id}
                            song={song}
                            onPress={handleSongPress}
                            onPlay={handlePlaySong}
                        />

                    ))}

                </View>

                {/* ============================= */}
                {/* ARTISTES POPULAIRES */}
                {/* ============================= */}

                <View style={styles.section}>

                    <SectionHeader title="Artistes populaires" />

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={
                            styles.horizontalList
                        }
                    >

                        {artists.map((artist) => (

                            <ArtistCard
                                key={artist.id}
                                artist={artist}
                                onPress={() =>
                                    handleArtistPress(artist)
                                }
                            />

                        ))}

                    </ScrollView>

                </View>

            </ScrollView>

        </SafeAreaView>

    );

}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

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

        // En-tête
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 25,
        },

        logoContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
        },

        logo: {
            color: colors.primary,
            fontSize: 27,
            fontWeight: 'bold',
        },

        profileButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        // Bienvenue
        welcomeContainer: {
            marginBottom: 25,
        },

        welcomeTitle: {
            color: colors.text,
            fontSize: 27,
            fontWeight: 'bold',
        },

        welcomeSubtitle: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 8,
        },

        // Statistiques
        statsContainer: {
            flexDirection: 'row',
            gap: 10,
        },

        statCard: {
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: 18,
            paddingHorizontal: 5,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
        },

        statValue: {
            color: colors.text,
            fontSize: 26,
            fontWeight: 'bold',
        },

        statLabel: {
            color: colors.textSecondary,
            fontSize: 12,
            textAlign: 'center',
        },

        statsDescription: {
            color: colors.textSecondary,
            fontSize: 11,
            lineHeight: 17,
            marginTop: 10,
        },

        statisticsButton: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 15,
            gap: 12,
            marginTop: 15,
        },

        statisticsButtonText: {
            flex: 1,
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },

        // Sections
        section: {
            marginTop: 30,
        },

        sectionDescription: {
            color: colors.textSecondary,
            fontSize: 13,
            lineHeight: 20,
            marginBottom: 15,
        },

        horizontalList: {
            gap: 12,
            paddingRight: 10,
        },

        // Ajouts récents
        additionCard: {
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 12,
            overflow: 'hidden',
        },

        additionFooter: {
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 10,
            gap: 7,
        },

        additionTypeContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 30,
        },

        additionLabel: {
            flex: 1,
            color: colors.primary,
            fontSize: 12,
            fontWeight: '600',
        },

        dateContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },

        dateText: {
            color: colors.textSecondary,
            fontSize: 11,
        },

    });
