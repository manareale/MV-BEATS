import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  songs,
  playlists as mockPlaylists,
} from '../data/mockData';
import {
  addFavoriteRequest,
  addSongToPlaylistRequest,
  createPlaylistRequest,
  getFavoritesRequest,
  getPlaylistsRequest,
  pullSyncRequest,
  pushSyncRequest,
  removeFavoriteRequest,
} from '../services/backend.service';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

const createInitialLibrary = () => ({
  favoriteIds: songs
    .filter((song) => song.isFavorite)
    .map((song) => song.id),
  playlists: mockPlaylists
    .filter((playlist) => playlist.id !== 1)
    .map((playlist) => ({
      ...playlist,
      songIds: [...playlist.songIds],
    })),
});

export function LibraryProvider({ children }) {
  const { profile, isAuthenticated } = useAuth();
  const profileId = profile?.id ?? null;

  const [libraries, setLibraries] = useState({});
  const [lastSync, setLastSync] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const library =
    profileId != null
      ? (libraries[profileId] ?? createInitialLibrary())
      : createInitialLibrary();

  const { favoriteIds, playlists } = library;

  const updateLibrary = useCallback(
    (updater) => {
      if (profileId == null) {
        return;
      }

      setLibraries((previous) => {
        const currentLibrary =
          previous[profileId] ?? createInitialLibrary();

        return {
          ...previous,
          [profileId]: updater(currentLibrary),
        };
      });
    },
    [profileId]
  );

  // Charger favoris et playlists depuis le backend quand un profil est actif
  const refreshLibraryFromBackend = useCallback(async () => {
    if (!isAuthenticated || profileId == null) {
      return;
    }

    try {
      const [remoteFavorites, remotePlaylists] = await Promise.all([
        getFavoritesRequest().catch(() => null),
        getPlaylistsRequest().catch(() => null),
      ]);

      updateLibrary((current) => {
        const nextFavoriteIds = Array.isArray(remoteFavorites)
          ? remoteFavorites
              .map((item) =>
                typeof item === 'number'
                  ? item
                  : (item?.songId ?? item?.song_id ?? item?.id)
              )
              .filter((id) => id != null)
          : current.favoriteIds;

        const nextPlaylists = Array.isArray(remotePlaylists)
          ? remotePlaylists.map((pl) => ({
              id: pl.id,
              name: pl.name,
              description: pl.description ?? '',
              image: pl.cover_uri ?? pl.coverUri ?? pl.image ?? null,
              color: pl.color ?? '#6339B8',
              songIds: Array.isArray(pl.songIds)
                ? pl.songIds
                : Array.isArray(pl.songs)
                  ? pl.songs.map((s) => s.id ?? s.songId)
                  : [],
              createdAt: pl.created_at ?? pl.createdAt ?? new Date().toISOString(),
              updatedAt: pl.updated_at ?? pl.updatedAt ?? new Date().toISOString(),
            }))
          : current.playlists;

        return {
          ...current,
          favoriteIds: nextFavoriteIds,
          playlists: nextPlaylists,
        };
      });
    } catch {
      // Garde l'état local si le backend est injoignable
    }
  }, [isAuthenticated, profileId, updateLibrary]);

  useEffect(() => {
    if (isAuthenticated && profileId != null) {
      refreshLibraryFromBackend();
    }
  }, [isAuthenticated, profileId, refreshLibraryFromBackend]);

  // =====================================
  // GESTION DES FAVORIS
  // =====================================

  const isFavorite = (songId) => favoriteIds.includes(songId);

  const toggleFavorite = async (songId) => {
    if (profileId == null) {
      return;
    }
    if (!songs.some((song) => song.id === songId)) {
      return;
    }

    const alreadyFavorite = favoriteIds.includes(songId);

    // Mise à jour locale immédiate
    updateLibrary((current) => ({
      ...current,
      favoriteIds: alreadyFavorite
        ? current.favoriteIds.filter((id) => id !== songId)
        : [...current.favoriteIds, songId],
    }));

    // Appel backend
    try {
      if (alreadyFavorite) {
        await removeFavoriteRequest(songId);
      } else {
        await addFavoriteRequest(songId);
      }
    } catch {
      // En cas d'erreur réseau, on peut resynchroniser plus tard via syncNow
    }
  };

  const favoriteSongs = songs.filter((song) =>
    favoriteIds.includes(song.id)
  );

  // =====================================
  // GESTION DES PLAYLISTS
  // =====================================

  const createPlaylist = async (name, description = '') => {
    const cleanName = name.trim();

    if (profileId == null) {
      return {
        success: false,
        message: 'Aucun profil actif.',
      };
    }

    if (!cleanName) {
      return {
        success: false,
        message: 'Le nom de la playlist est obligatoire.',
      };
    }

    const clientOperationId = `op-pl-${Date.now()}`;
    let createdBackend = null;

    try {
      createdBackend = await createPlaylistRequest({
        name: cleanName,
        coverUri: null,
        clientOperationId,
      });
    } catch {
      // Si hors ligne, on garde la création locale avec ID temporaire
    }

    const newPlaylist = {
      id: createdBackend?.id ?? Date.now(),
      name: createdBackend?.name ?? cleanName,
      description: description.trim(),
      image: createdBackend?.cover_uri ?? createdBackend?.coverUri ?? null,
      color: '#6339B8',
      songIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    updateLibrary((current) => ({
      ...current,
      playlists: [newPlaylist, ...current.playlists],
    }));

    return {
      success: true,
      playlist: newPlaylist,
    };
  };

  const deletePlaylist = (playlistId) => {
    updateLibrary((current) => ({
      ...current,
      playlists: current.playlists.filter(
        (playlist) => playlist.id !== playlistId
      ),
    }));
  };

  const getPlaylistById = (playlistId) =>
    playlists.find(
      (playlist) => String(playlist.id) === String(playlistId)
    );

  const updatePlaylist = (playlistId, name, description = '') => {
    const cleanName = name.trim();

    if (!cleanName) {
      return {
        success: false,
        message: 'Le nom est obligatoire.',
      };
    }

    if (profileId == null || !getPlaylistById(playlistId)) {
      return {
        success: false,
        message: 'Playlist introuvable.',
      };
    }

    updateLibrary((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        String(playlist.id) === String(playlistId)
          ? {
              ...playlist,
              name: cleanName,
              description: description.trim(),
              updatedAt: new Date().toISOString(),
            }
          : playlist
      ),
    }));

    return { success: true };
  };

  // =====================================
  // CHANSONS DANS LES PLAYLISTS
  // =====================================

  const addSongToPlaylist = async (playlistId, songId) => {
    if (!songs.some((song) => song.id === songId)) {
      return;
    }

    updateLibrary((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) => {
        if (String(playlist.id) !== String(playlistId)) {
          return playlist;
        }
        if (playlist.songIds.includes(songId)) {
          return playlist;
        }
        return {
          ...playlist,
          songIds: [...playlist.songIds, songId],
          updatedAt: new Date().toISOString(),
        };
      }),
    }));

    try {
      await addSongToPlaylistRequest(playlistId, songId);
    } catch {
      // Garde l'état local si erreur réseau
    }
  };

  const removeSongFromPlaylist = (playlistId, songId) => {
    updateLibrary((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        String(playlist.id) === String(playlistId)
          ? {
              ...playlist,
              songIds: playlist.songIds.filter((id) => id !== songId),
              updatedAt: new Date().toISOString(),
            }
          : playlist
      ),
    }));
  };

  const getPlaylistSongs = (playlistId) => {
    const playlist = getPlaylistById(playlistId);
    if (!playlist) {
      return [];
    }
    return playlist.songIds
      .map((songId) => songs.find((song) => song.id === songId))
      .filter(Boolean);
  };

  const isSongInPlaylist = (playlistId, songId) => {
    const playlist = getPlaylistById(playlistId);
    return playlist?.songIds.includes(songId) ?? false;
  };

  // =====================================
  // SYNCHRONISATION PUSH / PULL
  // =====================================

  const syncNow = async (operations = []) => {
    if (!isAuthenticated || profileId == null) {
      return { success: false, message: 'Profil non actif.' };
    }

    setIsSyncing(true);
    try {
      if (operations.length > 0) {
        await pushSyncRequest(operations);
      }
      const since = lastSync ?? '1970-01-01 00:00:00';
      const pulled = await pullSyncRequest(since);
      await refreshLibraryFromBackend();
      if (pulled?.serverTime) {
        setLastSync(pulled.serverTime);
      } else {
        setLastSync(new Date().toISOString());
      }
      return { success: true, pulled };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Erreur de synchronisation',
      };
    } finally {
      setIsSyncing(false);
    }
  };

  // =====================================
  // STATISTIQUES
  // =====================================

  const totalFavorites = favoriteIds.length;
  const totalPlaylists = playlists.length;

  return (
    <LibraryContext.Provider
      value={{
        favoriteIds,
        favoriteSongs,
        isFavorite,
        toggleFavorite,
        playlists,
        createPlaylist,
        deletePlaylist,
        updatePlaylist,
        getPlaylistById,
        addSongToPlaylist,
        removeSongFromPlaylist,
        getPlaylistSongs,
        isSongInPlaylist,
        refreshLibraryFromBackend,
        syncNow,
        isSyncing,
        lastSync,
        totalFavorites,
        totalPlaylists,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error(
      'useLibrary doit être utilisé dans LibraryProvider'
    );
  }

  return context;
}