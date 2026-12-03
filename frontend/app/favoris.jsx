
import {
    View,
    Text,
    Pressable,
    ScrollView,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';
import { usePlayer } from '../contexts/PlayerContext';

import SongCard from '../components/SongCard';

export default function FavoritesScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    const {
        favoriteSongs,
        totalFavorites,
    } = useLibrary();

    const {
        playSong,
        playOrToggle,
    } = usePlayer();

    const styles = createStyles(colors);

    // Retour
    const handleBack = () => {

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }

    };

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

    // Lancer la première chanson favorite
    const handlePlayFavorites = () => {

        if (favoriteSongs.length === 0) {
            return;
        }

        playSong(favoriteSongs[0]);

        router.push('/lecteur');

    };

    const handleExplore = () => {
        router.navigate('/explorer');
    };

    return (
        <SafeAreaView style={styles.container}>

            {/* En-tête */}
            <View style={styles.header}>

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
                    Mes favoris
                </Text>

                <View style={styles.headerButton} />

            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* Pochette des favoris */}
                <View style={styles.cover}>

                    <Ionicons
                        name="heart"
                        size={90}
                        color="#FFFFFF"
                    />

                </View>

                <Text style={styles.title}>
                    Mes favoris
                </Text>

                <Text style={styles.description}>
                    Retrouvez toutes vos chansons préférées.
                </Text>

                {/* Nombre de favoris et lecture */}
                <View style={styles.summaryRow}>

                    <Text style={styles.summaryText}>

                        {totalFavorites}{' '}

                        {totalFavorites === 1
                            ? 'chanson'
                            : 'chansons'}

                    </Text>

                    <Pressable
                        style={[
                            styles.playButton,
                            totalFavorites === 0 &&
                                styles.disabledButton,
                        ]}
                        onPress={handlePlayFavorites}
                        disabled={totalFavorites === 0}
                        accessibilityRole="button"
                        accessibilityLabel="Écouter mes favoris"
                        accessibilityState={{
                            disabled: totalFavorites === 0,
                        }}
                    >

                        <Ionicons
                            name="play"
                            size={30}
                            color={colors.background}
                        />

                    </Pressable>

                </View>

                {/* Liste des chansons favorites */}
                {favoriteSongs.length > 0 ? (

                    <View style={styles.songList}>

                        {favoriteSongs.map((song) => (

                            <SongCard
                                key={song.id}
                                song={song}
                                onPress={handleSongPress}
                                onPlay={handlePlaySong}
                            />

                        ))}

                    </View>

                ) : (

                    <View style={styles.emptyContainer}>

                        <Ionicons
                            name="heart-outline"
                            size={70}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.emptyTitle}>
                            Aucun favori
                        </Text>

                        <Text style={styles.emptyText}>
                            Appuyez sur le cœur d'une chanson
                            pour l'ajouter à vos favoris.
                        </Text>

                        <Pressable
                            style={styles.exploreButton}
                            onPress={handleExplore}
                            accessibilityRole="button"
                        >

                            <Ionicons
                                name="search-outline"
                                size={22}
                                color={colors.background}
                            />

                            <Text style={styles.exploreButtonText}>
                                Explorer la musique
                            </Text>

                        </Pressable>

                    </View>

                )}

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

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 15,
            paddingVertical: 10,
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
            fontSize: 19,
            fontWeight: '600',
            textAlign: 'center',
        },

        content: {
            padding: 20,
            paddingBottom: 35,
        },

        cover: {
            width: '65%',
            maxWidth: 250,
            aspectRatio: 1,
            backgroundColor: '#6339B8',
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginBottom: 25,
        },

        title: {
            color: colors.text,
            fontSize: 30,
            fontWeight: 'bold',
        },

        description: {
            color: colors.textSecondary,
            fontSize: 15,
            marginTop: 8,
            lineHeight: 22,
        },

        summaryRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 20,
            paddingBottom: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },

        summaryText: {
            color: colors.textSecondary,
            fontSize: 14,
        },

        playButton: {
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
        },

        disabledButton: {
            opacity: 0.4,
        },

        songList: {
            marginTop: 20,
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

        exploreButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 14,
            paddingHorizontal: 22,
            marginTop: 10,
            gap: 10,
        },

        exploreButtonText: {
            color: colors.background,
            fontSize: 15,
            fontWeight: 'bold',
        },

    });
