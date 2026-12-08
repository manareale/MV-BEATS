import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  songs as mockSongs,
  playlists as mockPlaylists,
} from '../data/mockData';

import { useAuth } from './AuthContext';
import {
  fetchFavorites,
  addFavoriteApi,
  removeFavoriteApi,
} from '../services/favorites.api';

const safeSongs = Array.isArray(mockSongs) ? mockSongs : [];
const safePlaylists = Array.isArray(mockPlaylists) ? mockPlaylists : [];

const LibraryContext = createContext(null);

const extractCover = (...sources) => {
  for (const src of sources) {
    if (!src) continue;
    const candidate =
      src.coverUri ??
      src.cover_uri ??
      src.cover ??
      src.coverUrl ??
      src.cover_url ??
      src.image ??
      src.imageUri ??
      src.image_uri ??
      src.artwork ??
      src.artworkUrl ??
      src.artwork_url ??
      null;

    if (typeof candidate === 'number') {
      return candidate;
    }
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
};

const createInitialLibrary = () => {
  const initialFavSongs = safeSongs.filter((song) => song && song.isFavorite);

  return {
    favoriteIds: initialFavSongs.map((song) => song.id),
    favoriteItems: initialFavSongs,
    knownSongsById: {},
    playlists: safePlaylists
      .filter((playlist) => playlist && playlist.id !== 1)
      .map((playlist) => ({
        ...playlist,
        songIds: Array.isArray(playlist.songIds)
          ? [...playlist.songIds]
          : [],
      })),
  };
};

export function LibraryProvider({ children }) {
  const { profile, token } = useAuth();

  const profileId = profile?.id ?? null;

  const [libraries, setLibraries] = useState({});

  const library =
    profileId != null
      ? (libraries[profileId] ?? createInitialLibrary())
      : createInitialLibrary();

  const { favoriteIds, favoriteItems, knownSongsById = {}, playlists } = library;

  const normalizeFavoriteSong = (row, currentItems = [], currentKnown = {}) => {
    const songId = row?.songId ?? row?.song_id ?? row?.id;
    if (songId == null) return null;

    const key = String(songId);
    const existingItem = currentItems.find(
      (item) => item && String(item.id) === key
    );
    const knownMatch = currentKnown[key];
    const mockMatch = safeSongs.find(
      (s) => s && String(s.id) === key
    );
    const apiSong =
      (row?.song && typeof row.song === 'object' ? row.song : null) ||
      (row?.track && typeof row.track === 'object' ? row.track : null) ||
      {};

    const cover = extractCover(
      apiSong,
      row,
      existingItem,
      knownMatch,
      mockMatch
    );

    return {
      ...(mockMatch ?? {}),
      ...(knownMatch ?? {}),
      ...(existingItem ?? {}),
      ...(apiSong ?? {}),
      id: songId,
      title:
        apiSong.title ??
        row?.title ??
        existingItem?.title ??
        knownMatch?.title ??
        mockMatch?.title ??
        'Titre inconnu',
      artist:
        apiSong.artist ??
        apiSong.artistName ??
        apiSong.artist_name ??
        row?.artist ??
        row?.artistName ??
        row?.artist_name ??
        existingItem?.artist ??
        knownMatch?.artist ??
        mockMatch?.artist ??
        'Artiste inconnu',
      cover,
      coverUri: cover,
      image: cover,
    };
  };

  const updateLibrary = (updater) => {
    const targetKey = profileId ?? 'default';

    setLibraries((previous) => {
      const currentLibrary =
        previous[targetKey] ?? createInitialLibrary();

      return {
        ...previous,
        [targetKey]: updater(currentLibrary),
      };
    });
  };

  // Synchronisation initiale avec l'API si un token et un profil sont disponibles
  useEffect(() => {
    let isMounted = true;

    async function syncFromApi() {
      if (!token || profileId == null) return;

      try {
        const rows = await fetchFavorites({ token, profileId });
        if (!isMounted || !Array.isArray(rows)) return;

        const activeRows = rows.filter(
          (row) => !(row?.isDeleted ?? row?.is_deleted)
        );
        const ids = activeRows
          .map((row) => row?.songId ?? row?.song_id ?? row?.id)
          .filter((id) => id != null);

        updateLibrary((current) => {
          const mergedItems = activeRows
            .map((row) =>
              normalizeFavoriteSong(
                row,
                current.favoriteItems,
                current.knownSongsById
              )
            )
            .filter(Boolean);

          const nextKnown = { ...(current.knownSongsById ?? {}) };
          for (const item of mergedItems) {
            if (item?.id != null) {
              nextKnown[String(item.id)] = item;
            }
          }

          return {
            ...current,
            favoriteIds: ids,
            favoriteItems: mergedItems,
            knownSongsById: nextKnown,
          };
        });
      } catch {
        // Garde l'état local en cas d'indisponibilité réseau
      }
    }

    syncFromApi();

    return () => {
      isMounted = false;
    };
  }, [token, profileId]);

  // Vérifier si une chanson est favorite
  const isFavorite = (songId) => {
    if (songId == null) return false;
    return favoriteIds.some((id) => String(id) === String(songId));
  };

  // Ajouter ou retirer une chanson des favoris
  const toggleFavorite = async (songOrId) => {
    const isObject = songOrId && typeof songOrId === 'object';
    const songId = isObject ? songOrId.id : songOrId;

    if (songId == null) return;

    const alreadyFavorite = isFavorite(songId);

    updateLibrary((current) => {
      const nextKnown = { ...(current.knownSongsById ?? {}) };
      if (isObject && songId != null) {
        const prevKnown = nextKnown[String(songId)] ?? {};
        const mergedCover = extractCover(songOrId, prevKnown);
        nextKnown[String(songId)] = {
          ...prevKnown,
          ...songOrId,
          ...(mergedCover != null
            ? { cover: mergedCover, coverUri: mergedCover, image: mergedCover }
            : {}),
        };
      }

      const exists = current.favoriteIds.some(
        (id) => String(id) === String(songId)
      );

      if (exists) {
        return {
          ...current,
          knownSongsById: nextKnown,
          favoriteIds: current.favoriteIds.filter(
            (id) => String(id) !== String(songId)
          ),
          favoriteItems: current.favoriteItems.filter(
            (item) => String(item?.id) !== String(songId)
          ),
        };
      }

      const normalizedSong = normalizeFavoriteSong(
        isObject ? songOrId : { id: songId },
        current.favoriteItems,
        nextKnown
      );

      return {
        ...current,
        knownSongsById: nextKnown,
        favoriteIds: [...current.favoriteIds, songId],
        favoriteItems: normalizedSong
          ? [...current.favoriteItems, normalizedSong]
          : current.favoriteItems,
      };
    });

    if (token && profileId != null) {
      try {
        if (alreadyFavorite) {
          await removeFavoriteApi({ songId, token, profileId });
        } else {
          await addFavoriteApi({ songId, token, profileId });
        }
      } catch {
        // L'état local reste disponible même hors ligne
      }
    }
  };

  const favoriteSongs = favoriteItems;

  // =====================================
  // PLAYLISTS
  // =====================================

  const createPlaylist = (name, description = '') => {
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
        message: 'Le nom est obligatoire.',
      };
    }

    const newPlaylist = {
      id: Date.now(),
      name: cleanName,
      description: description.trim(),
      image: null,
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

  const getPlaylistById = (playlistId) => {
    return playlists.find(
      (playlist) => String(playlist.id) === String(playlistId)
    );
  };

  const updatePlaylist = (playlistId, name, description = '') => {
    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      return {
        success: false,
        message: 'Le nom est obligatoire.',
      };
    }

    if (
      profileId == null ||
      !getPlaylistById(playlistId)
    ) {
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

  const addSongToPlaylist = (playlistId, songId) => {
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
    if (!playlist) return [];

    return (playlist.songIds || [])
      .map(
        (songId) =>
          favoriteItems.find((s) => s && s.id === songId) ||
          safeSongs.find((s) => s && s.id === songId)
      )
      .filter(Boolean);
  };

  const isSongInPlaylist = (playlistId, songId) => {
    const playlist = getPlaylistById(playlistId);
    return playlist?.songIds?.includes(songId) ?? false;
  };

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
      'useLibrary doit etre utilise dans LibraryProvider'
    );
  }

  return context;
}
