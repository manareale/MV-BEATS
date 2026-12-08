import { useEffect, useState } from 'react';
import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';

// Contextes
import { useTheme } from '../../contexts/ThemeContext';
import { usePlayer } from '../../contexts/PlayerContext';

// Composants
import FavoriteButton from '../../components/FavoriteButton';
import SelectPlaylistModal from '../../components/SelectPlaylistModal';

// Données temporaires & API
import { categories } from '../../data/mockData';
import { fetchSongById } from '../../services/songs.api';

export default function SongDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { colors } = useTheme();
    const { currentSong, isPlaying, playOrToggle } = usePlayer();
    const styles = createStyles(colors);

    const [song, setSong] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectPlaylistVisible, setSelectPlaylistVisible] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function loadSong() {
            if (!id) {
                if (isMounted) {
                    setSong(null);
                    setLoading(false);
                }
                return;
            }

            try {
                setLoading(true);
                setError(null);
                const data = await fetchSongById(id);
                if (isMounted) {
                    setSong(data);
                }
            } catch (err) {
                if (isMounted) {
                    setError(err.message || 'Erreur lors du chargement de la chanson.');
                    setSong(null);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadSong();
        return () => {
            isMounted = false;
        };
    }, [id]);

    const artistId = song?.artistId ?? song?.artist_id ?? null;
    const artistName = song?.artist || song?.artistName || song?.artist_name || 'Artiste inconnu';
    const releaseDate = song?.releaseDate ?? song?.release_date ?? null;
    const coverUri = song?.coverUri || song?.cover_uri || song?.image || null;

    const category = categories.find(
        (item) =>
            item.id === song?.categoryId ||
            (song?.category &&
                item.name?.toLowerCase() === String(song.category).toLowerCase())
    );

    const isCurrentSong = song != null && currentSong?.id === song.id;
    const isSongPlaying = isCurrentSong && isPlaying;

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/explorer');
        }
    };

    const handleOpenArtist = () => {
        if (!artistId) return;
        router.push(`/artist/${artistId}`);
    };

    const handlePlay = () => {
        if (!song) return;
        playOrToggle(song);
    };

    const handleOpenPlayer = () => {
        router.push('/lecteur');
    };

    const handleAddToPlaylist = () => {
        setSelectPlaylistVisible(true);
    };

    const handleCreatePlaylist = () => {
        setSelectPlaylistVisible(false);
        router.push('/creer-playlist');
    };

    const formatDuration = (seconds) => {
        const safeSeconds =
            Number.isFinite(Number(seconds)) && Number(seconds) > 0
                ? Math.floor(Number(seconds))
                : 0;
        const minutes = Math.floor(safeSeconds / 60);
        const remainingSeconds = String(safeSeconds % 60).padStart(2, '0');
        return `${minutes}:${remainingSeconds}`;
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.notFoundContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.emptyText}>Chargement de la chanson...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!song) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.notFoundContainer}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={75}
                        color={colors.textSecondary}
                    />
                    <Text style={styles.emptyTitle}>Chanson introuvable</Text>
                    <Text style={styles.emptyText}>
                        {error || "Cette chanson n'existe pas ou n'est plus disponible."}
                    </Text>
                    <Pressable
                        style={styles.primaryButton}
                        onPress={handleBack}
                        accessibilityRole="button"
                    >
                        <Text style={styles.primaryButtonText}>Retour</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const informations = [
        {
            id: 'artist',
            label: 'Artiste',
            value: artistName,
            icon: 'person-outline',
            onPress: artistId ? handleOpenArtist : null,
        },
        {
            id: 'category',
            label: 'Catégorie',
            value: category?.name || song.category || 'Non classée',
            icon: 'musical-notes-outline',
        },
        {
            id: 'duration',
            label: 'Durée',
            value: formatDuration(song.duration),
            icon: 'time-outline',
        },
        {
            id: 'releaseDate',
            label: 'Date de sortie',
            value: releaseDate ? String(releaseDate).slice(0, 10) : '—',
            icon: 'calendar-outline',
        },
        {
            id: 'source',
            label: 'Source',
            value: song.source || '—',
            icon: 'cloud-outline',
        },
    ];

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
                    <Ionicons name="arrow-back" size={26} color={colors.text} />
                </Pressable>

                <Text style={styles.headerTitle}>Détail chanson</Text>

                <Pressable
                    style={styles.headerButton}
                    onPress={handleAddToPlaylist}
                    accessibilityRole="button"
                    accessibilityLabel="Ajouter à une playlist"
                >
                    <Ionicons name="add-circle-outline" size={27} color={colors.primary} />
                </Pressable>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Pochette */}
                {coverUri ? (
                    <Image
                        source={{ uri: coverUri }}
                        style={styles.cover}
                        accessibilityLabel={`Pochette de ${song.title}`}
                    />
                ) : (
                    <View style={styles.coverPlaceholder}>
                        <Ionicons name="musical-notes" size={95} color={colors.primary} />
                    </View>
                )}

                {/* Titre, artiste cliquable et favoris */}
                <View style={styles.songHeader}>
                    <View style={styles.songTextContainer}>
                        <Text style={styles.songTitle}>{song.title}</Text>

                        <Pressable
                            onPress={handleOpenArtist}
                            disabled={!artistId}
                            style={styles.artistPress}
                            accessibilityRole="button"
                        >
                            <Text
                                style={[
                                    styles.artistName,
                                    artistId && { color: colors.primary, fontWeight: '600' },
                                ]}
                            >
                                {artistName}
                            </Text>
                            {artistId && (
                                <Ionicons
                                    name="chevron-forward"
                                    size={16}
                                    color={colors.primary}
                                />
                            )}
                        </Pressable>
                    </View>

                    <FavoriteButton songId={song.id} size={32} />
                </View>

                {/* Indicateur de lecture */}
                {isCurrentSong && (
                    <View style={styles.playingIndicator}>
                        <Ionicons
                            name={
                                isSongPlaying
                                    ? 'volume-high-outline'
                                    : 'pause-circle-outline'
                            }
                            size={20}
                            color={colors.primary}
                        />
                        <Text style={styles.playingText}>
                            {isSongPlaying ? 'Lecture en cours' : 'Lecture en pause'}
                        </Text>
                    </View>
                )}

                {/* Lecture ou pause */}
                <Pressable
                    style={({ pressed }) => [
                        styles.primaryButton,
                        { opacity: pressed ? 0.7 : 1 },
                    ]}
                    onPress={handlePlay}
                    accessibilityRole="button"
                    accessibilityLabel={
                        isSongPlaying ? 'Mettre en pause' : 'Écouter la chanson'
                    }
                >
                    <Ionicons
                        name={isSongPlaying ? 'pause' : 'play'}
                        size={25}
                        color={colors.background}
                    />
                    <Text style={styles.primaryButtonText}>
                        {isSongPlaying ? 'Mettre en pause' : 'Écouter'}
                    </Text>
                </Pressable>

                {/* Ouvrir le lecteur */}
                {isCurrentSong && (
                    <Pressable
                        style={styles.secondaryButton}
                        onPress={handleOpenPlayer}
                        accessibilityRole="button"
                    >
                        <Ionicons name="expand-outline" size={21} color={colors.primary} />
                        <Text style={styles.secondaryButtonText}>Ouvrir le lecteur</Text>
                    </Pressable>
                )}

                {/* Ajouter à une playlist */}
                <Pressable
                    style={styles.secondaryButton}
                    onPress={handleAddToPlaylist}
                    accessibilityRole="button"
                >
                    <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
                    <Text style={styles.secondaryButtonText}>Ajouter à une playlist</Text>
                </Pressable>

                {/* Informations détaillées */}
                <Text style={styles.sectionTitle}>Informations</Text>

                <View style={styles.informationContainer}>
                    {informations.map((information, index) => {
                        const RowWrapper = information.onPress ? Pressable : View;
                        return (
                            <RowWrapper
                                key={information.id}
                                onPress={information.onPress || undefined}
                                style={[
                                    styles.informationRow,
                                    index < informations.length - 1 &&
                                        styles.informationBorder,
                                ]}
                            >
                                <Ionicons
                                    name={information.icon}
                                    size={23}
                                    color={colors.primary}
                                />
                                <Text style={styles.informationLabel}>
                                    {information.label}
                                </Text>
                                <Text
                                    style={[
                                        styles.informationValue,
                                        information.onPress && { color: colors.primary },
                                    ]}
                                >
                                    {information.value}
                                </Text>
                                {information.onPress && (
                                    <Ionicons
                                        name="chevron-forward"
                                        size={18}
                                        color={colors.textSecondary}
                                    />
                                )}
                            </RowWrapper>
                        );
                    })}
                </View>
            </ScrollView>

            <SelectPlaylistModal
                visible={selectPlaylistVisible}
                song={song}
                onClose={() => setSelectPlaylistVisible(false)}
                onCreatePlaylist={handleCreatePlaylist}
            />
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
            justifyContent: 'space-between',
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
            width: '85%',
            maxWidth: 320,
            aspectRatio: 1,
            borderRadius: 18,
            alignSelf: 'center',
            marginTop: 10,
            marginBottom: 30,
        },
        coverPlaceholder: {
            width: '85%',
            maxWidth: 320,
            aspectRatio: 1,
            borderRadius: 18,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            marginTop: 10,
            marginBottom: 30,
        },
        songHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 20,
        },
        songTextContainer: {
            flex: 1,
        },
        songTitle: {
            color: colors.text,
            fontSize: 30,
            fontWeight: 'bold',
        },
        artistPress: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            marginTop: 6,
        },
        artistName: {
            color: colors.textSecondary,
            fontSize: 17,
        },
        playingIndicator: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 15,
        },
        playingText: {
            color: colors.primary,
            fontSize: 14,
            fontWeight: '500',
        },
        primaryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 30,
            paddingVertical: 16,
            paddingHorizontal: 25,
            minHeight: 55,
            gap: 10,
        },
        primaryButtonText: {
            color: colors.background,
            fontSize: 17,
            fontWeight: 'bold',
        },
        secondaryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 30,
            paddingVertical: 14,
            paddingHorizontal: 20,
            marginTop: 12,
            gap: 10,
        },
        secondaryButtonText: {
            color: colors.primary,
            fontSize: 15,
            fontWeight: '600',
        },
        sectionTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            marginTop: 30,
            marginBottom: 15,
        },
        informationContainer: {
            backgroundColor: colors.surface,
            borderRadius: 15,
            paddingHorizontal: 15,
        },
        informationRow: {
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 60,
            paddingVertical: 14,
            gap: 12,
        },
        informationBorder: {
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        informationLabel: {
            color: colors.textSecondary,
            fontSize: 15,
            flex: 1,
        },
        informationValue: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
            maxWidth: '50%',
            textAlign: 'right',
        },
        notFoundContainer: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 30,
            gap: 20,
        },
        emptyTitle: {
            color: colors.text,
            fontSize: 23,
            fontWeight: 'bold',
            textAlign: 'center',
        },
        emptyText: {
            color: colors.textSecondary,
            fontSize: 15,
            textAlign: 'center',
            lineHeight: 22,
        },
    });