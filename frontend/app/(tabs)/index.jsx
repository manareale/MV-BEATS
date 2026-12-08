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

import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useLibrary } from '../../contexts/LibraryContext';

import SongCard from '../../components/SongCard';
import ArtistCard from '../../components/ArtistCard';
import PlaylistCard from '../../components/PlaylistCard';
import SectionHeader from '../../components/SectionHeader';

import { songs, artists } from '../../data/mockData';

const safeSongs = Array.isArray(songs) ? songs : [];
const safeArtists = Array.isArray(artists) ? artists : [];

export default function HomeScreen() {

    const router = useRouter();
    const { colors } = useTheme();
    const { profile } = useAuth();
    const { playOrToggle } = usePlayer();

    const {
        playlists,
        favoriteSongs,
        totalPlaylists,
        totalFavorites,
    } = useLibrary();

    const safePlaylists = Array.isArray(playlists) ? playlists : [];
    const safeFavoriteSongs = Array.isArray(favoriteSongs) ? favoriteSongs : [];

    const styles = createStyles(colors);

    // Nombre total de chansons dans les playlists
    const totalSongsInPlaylists = safePlaylists.reduce(
        (total, playlist) =>
            total + (Array.isArray(playlist?.songIds) ? playlist.songIds.length : 0),
        0
    );

    // Trier les playlists par dernière modification
    const recentPlaylists = [...safePlaylists].sort((a, b) => {

        const dateA = new Date(
            a?.updatedAt || a?.createdAt || 0
        ).getTime();

        const dateB = new Date(
            b?.updatedAt || b?.createdAt || 0
        ).getTime();

        return dateB - dateA;

    });

    const stats = [
        {
            id: 1,
            label: 'Playlists',
            value: totalPlaylists ?? safePlaylists.length,
            icon: 'list-outline',
            route: '/playlists',
        },
        {
            id: 2,
            label: 'Favoris',
            value: totalFavorites ?? safeFavoriteSongs.length,
            icon: 'heart-outline',
            route: '/favoris',
        },
        {
            id: 3,
            label: 'Chansons',
            value: totalSongsInPlaylists,
            icon: 'musical-notes-outline',
            route: '/playlists',
        },
    ];

    // Navigation vers Détail chanson
    const handleSongPress = (song) => {

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // Lecture ou pause
    const handlePlaySong = (song) => {
        playOrToggle(song);
    };

    // Navigation vers Détail playlist
    const handlePlaylistPress = (playlist) => {

        router.push({
            pathname: '/playlist/[id]',
            params: {
                id: String(playlist.id),
            },
        });

    };

    const handleArtistPress = (artist) => {
        Alert.alert('Artiste', artist.name);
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

                {/* En-tête */}
                <View style={styles.header}>

                    <Text style={styles.logo}>
                        MV Beats
                    </Text>

                    <Pressable
                        style={styles.profileButton}
                        onPress={() => router.navigate('/profil')}
                        accessibilityRole="button"
                        accessibilityLabel="Ouvrir mon profil"
                    >
                        <Ionicons
                            name="person-outline"
                            size={22}
                            color={colors.primary}
                        />
                    </Pressable>

                </View>

                {/* Bienvenue */}
                <Text style={styles.title}>
                    Bonjour, {profile?.name || 'Utilisateur'}
                </Text>

                <Text style={styles.subtitle}>
                    Retrouvez votre univers musical.
                </Text>

                {/* Statistiques */}
                <View style={styles.statsContainer}>

                    {stats.map((stat) => (

                        <Pressable
                            key={stat.id}
                            style={({ pressed }) => [
                                styles.statCard,
                                { opacity: pressed ? 0.7 : 1 },
                            ]}
                            onPress={() => router.push(stat.route)}
                            accessibilityRole="button"
                            accessibilityLabel={
                                `${stat.label}, ${stat.value}`
                            }
                        >

                            <Ionicons
                                name={stat.icon}
                                size={24}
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
                    Chansons : total des titres dans vos playlists.
                </Text>

                {/* Playlists */}
                <View style={styles.section}>

                    <SectionHeader
                        title="Mes playlists"
                        onSeeAll={() => router.push('/playlists')}
                    />

                    {recentPlaylists.length > 0 ? (

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                        >

                            {recentPlaylists.slice(0, 5).map(
                                (playlist) => (

                                    <PlaylistCard
                                        key={playlist.id}
                                        playlist={playlist}
                                        onPress={handlePlaylistPress}
                                    />

                                )
                            )}

                        </ScrollView>

                    ) : (

                        <View style={styles.emptyCard}>

                            <Ionicons
                                name="musical-notes-outline"
                                size={40}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.emptyTitle}>
                                Aucune playlist
                            </Text>

                            <Text style={styles.emptyText}>
                                Créez votre première playlist
                                pour organiser votre musique.
                            </Text>

                            <Pressable
                                style={styles.emptyButton}
                                onPress={() =>
                                    router.push('/creer-playlist')
                                }
                            >

                                <Ionicons
                                    name="add"
                                    size={20}
                                    color={colors.primary}
                                />

                                <Text style={styles.emptyButtonText}>
                                    Créer une playlist
                                </Text>

                            </Pressable>

                        </View>

                    )}

                </View>

                {/* Favoris */}
                <View style={styles.section}>

                    <SectionHeader
                        title="Mes favoris"
                        onSeeAll={() => router.push('/favoris')}
                    />

                    {safeFavoriteSongs.length > 0 ? (

                        safeFavoriteSongs.slice(0, 3).map((song) => (

                            <SongCard
                                key={song.id}
                                song={song}
                                onPress={handleSongPress}
                                onPlay={handlePlaySong}
                            />

                        ))

                    ) : (

                        <View style={styles.emptyCard}>

                            <Ionicons
                                name="heart-outline"
                                size={40}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.emptyTitle}>
                                Aucun favori
                            </Text>

                            <Text style={styles.emptyText}>
                                Ajoutez vos chansons préférées
                                à votre bibliothèque.
                            </Text>

                            <Pressable
                                style={styles.emptyButton}
                                onPress={() =>
                                    router.navigate('/explorer')
                                }
                            >

                                <Ionicons
                                    name="search-outline"
                                    size={20}
                                    color={colors.primary}
                                />

                                <Text style={styles.emptyButtonText}>
                                    Explorer la musique
                                </Text>

                            </Pressable>

                        </View>

                    )}

                </View>

                {/* Sélection musicale */}
                <View style={styles.section}>

                    <SectionHeader
                        title="Sélection musicale"
                        onSeeAll={() =>
                            router.navigate('/explorer')
                        }
                    />

                    {safeSongs.slice(0, 5).map((song) => (

                        <SongCard
                            key={song.id}
                            song={song}
                            onPress={handleSongPress}
                            onPlay={handlePlaySong}
                        />

                    ))}

                </View>

                {/* Artistes */}
                <View style={styles.section}>

                    <SectionHeader title="Artistes populaires" />

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                    >

                        {safeArtists.map((artist) => (

                            <ArtistCard
                                key={artist.id}
                                artist={artist}
                                onPress={handleArtistPress}
                            />

                        ))}

                    </ScrollView>

                </View>

            </ScrollView>

        </SafeAreaView>
    );
}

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

        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 25,
        },

        logo: {
            color: colors.primary,
            fontSize: 28,
            fontWeight: 'bold',
        },

        profileButton: {
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
        },

        title: {
            color: colors.text,
            fontSize: 24,
            fontWeight: 'bold',
        },

        subtitle: {
            color: colors.textSecondary,
            fontSize: 15,
            marginTop: 8,
        },

        statsContainer: {
            flexDirection: 'row',
            gap: 10,
            marginTop: 25,
        },

        statCard: {
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingVertical: 15,
            paddingHorizontal: 5,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
        },

        statValue: {
            color: colors.text,
            fontSize: 25,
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
            marginTop: 10,
            textAlign: 'center',
        },

        section: {
            marginTop: 15,
        },

        emptyCard: {
            backgroundColor: colors.surface,
            borderRadius: 15,
            padding: 25,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
        },

        emptyTitle: {
            color: colors.text,
            fontSize: 17,
            fontWeight: '600',
        },

        emptyText: {
            color: colors.textSecondary,
            fontSize: 14,
            textAlign: 'center',
            lineHeight: 20,
        },

        emptyButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 25,
            paddingHorizontal: 18,
            paddingVertical: 12,
            marginTop: 8,
            gap: 8,
        },

        emptyButtonText: {
            color: colors.primary,
            fontSize: 14,
            fontWeight: '600',
        },

    });