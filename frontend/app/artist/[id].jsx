import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { fetchArtistById, fetchArtistSongs } from '../../services/artists.api';

function formatDuration(seconds) {
  const total = Number(seconds);
  if (!Number.isFinite(total) || total <= 0) return '—';
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function ArtistDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [artist, setArtist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const artistData = await fetchArtistById(id);
        if (!active) return;
        if (!artistData) {
          setError('Artiste introuvable.');
          return;
        }
        setArtist(artistData);

        if (artistData.songs && artistData.songs.length > 0) {
          setSongs(artistData.songs);
        } else {
          const artistSongs = await fetchArtistSongs(id);
          if (active) setSongs(artistSongs ?? []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Erreur de chargement.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  const imageUri = artist?.image ?? artist?.image_uri ?? null;

  const renderSongItem = ({ item }) => {
    const cover = item.coverUri ?? item.cover_uri ?? null;
    return (
      <Pressable
        style={styles.songRow}
        onPress={() => router.push(`/song/${item.id}`)}
        accessibilityRole="button"
      >
        {cover ? (
          <Image source={{ uri: cover }} style={styles.songThumb} />
        ) : (
          <View style={styles.songThumbPlaceholder}>
            <Ionicons name="musical-note" size={20} color={colors.primary} />
          </View>
        )}
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.songSub}>{formatDuration(item.duration)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityRole="button">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {artist?.name || 'Artiste'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={songs}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderSongItem}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.artistHeader}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={50} color={colors.primary} />
                </View>
              )}
              <Text style={styles.artistName}>{artist.name}</Text>
              <Text style={styles.artistMeta}>
                {songs.length} {songs.length === 1 ? 'chanson' : 'chansons'}
                {artist.source ? ` • ${artist.source}` : ''}
              </Text>
              <Text style={styles.sectionTitle}>Chansons</Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>Aucune chanson trouvée pour cet artiste.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
    errorText: { color: colors.error, fontSize: 15, textAlign: 'center' },
    listContent: { paddingHorizontal: 20, paddingBottom: 30 },
    artistHeader: { alignItems: 'center', marginBottom: 16 },
    avatar: { width: 120, height: 120, borderRadius: 60, marginBottom: 14 },
    avatarPlaceholder: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    artistName: { color: colors.text, fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
    artistMeta: { color: colors.textSecondary, fontSize: 14, marginTop: 6 },
    sectionTitle: {
      alignSelf: 'flex-start',
      color: colors.text,
      fontSize: 19,
      fontWeight: '700',
      marginTop: 24,
    },
    songRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      marginBottom: 10,
      gap: 12,
    },
    songThumb: { width: 48, height: 48, borderRadius: 8 },
    songThumbPlaceholder: {
      width: 48,
      height: 48,
      borderRadius: 8,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    songInfo: { flex: 1 },
    songTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
    songSub: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
    emptyText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 20 },
  });