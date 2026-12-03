
import {
  createContext,
  useContext,
  useState,
} from 'react';

// Données temporaires du prototype
import {
  songs,
  playlists as mockPlaylists,
} from '../data/mockData';

// Contexte d'authentification
import { useAuth } from './AuthContext';

// Création du contexte
const LibraryContext = createContext(null);

// Création des données initiales d'un profil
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

// Provider de la bibliothèque
export function LibraryProvider({ children }) {

  // Profil actuellement connecté
  const { profile } = useAuth();

  const profileId = profile?.id;

  // Bibliothèques séparées par profil
  const [libraries, setLibraries] = useState({});

  // Bibliothèque du profil actif
  const library =
    libraries[profileId] ?? createInitialLibrary();

  const { favoriteIds, playlists } = library;

  // Fonction centrale de modification
  // de la bibliothèque du profil actif
  const updateLibrary = (updater) => {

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

  };

  // =====================================
  // GESTION DES FAVORIS
  // =====================================

  // Vérifier si une chanson est favorite
  const isFavorite = (songId) => {
    return favoriteIds.includes(songId);
  };

  // Ajouter ou retirer une chanson
  const toggleFavorite = (songId) => {

    // Vérifier que la chanson existe
    if (!songs.some((song) => song.id === songId)) {
      return;
    }

    updateLibrary((current) => {

      const alreadyFavorite =
        current.favoriteIds.includes(songId);

      return {
        ...current,

        favoriteIds: alreadyFavorite
          ? current.favoriteIds.filter(
              (id) => id !== songId
            )
          : [...current.favoriteIds, songId],
      };

    });

  };

  // Récupérer les chansons favorites
  const favoriteSongs = songs.filter((song) =>
    favoriteIds.includes(song.id)
  );

  // =====================================
  // GESTION DES PLAYLISTS
  // =====================================

  // Créer une nouvelle playlist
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
        message: 'Le nom de la playlist est obligatoire.',
      };
    }

    // Identifiant temporaire pour le prototype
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
      playlists: [
        newPlaylist,
        ...current.playlists,
      ],
    }));

    return {
      success: true,
      playlist: newPlaylist,
    };

  };

  // Supprimer une playlist
  const deletePlaylist = (playlistId) => {

    updateLibrary((current) => ({
      ...current,

      playlists: current.playlists.filter(
        (playlist) => playlist.id !== playlistId
      ),
    }));

  };

  // Récupérer une playlist par son identifiant
  const getPlaylistById = (playlistId) => {

    return playlists.find(
      (playlist) =>
        String(playlist.id) === String(playlistId)
    );

  };

  // Modifier une playlist
  const updatePlaylist = (
    playlistId,
    name,
    description = ''
  ) => {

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

  // Ajouter une chanson à une playlist
  const addSongToPlaylist = (playlistId, songId) => {

    // Vérifier que la chanson existe
    if (!songs.some((song) => song.id === songId)) {
      return;
    }

    updateLibrary((current) => ({
      ...current,

      playlists: current.playlists.map((playlist) => {

        if (
          String(playlist.id) !== String(playlistId)
        ) {
          return playlist;
        }

        // Empêcher les doublons
        if (playlist.songIds.includes(songId)) {
          return playlist;
        }

        return {
          ...playlist,

          songIds: [
            ...playlist.songIds,
            songId,
          ],

          updatedAt: new Date().toISOString(),
        };

      }),
    }));

  };

  // Retirer une chanson d'une playlist
  const removeSongFromPlaylist = (
    playlistId,
    songId
  ) => {

    updateLibrary((current) => ({
      ...current,

      playlists: current.playlists.map((playlist) =>
        String(playlist.id) === String(playlistId)
          ? {
              ...playlist,

              songIds: playlist.songIds.filter(
                (id) => id !== songId
              ),

              updatedAt: new Date().toISOString(),
            }
          : playlist
      ),
    }));

  };

  // Récupérer les chansons d'une playlist
  const getPlaylistSongs = (playlistId) => {

    const playlist = getPlaylistById(playlistId);

    if (!playlist) {
      return [];
    }

    return playlist.songIds
      .map((songId) =>
        songs.find((song) => song.id === songId)
      )
      .filter(Boolean);

  };

  // Vérifier si une chanson appartient
  // à une playlist
  const isSongInPlaylist = (playlistId, songId) => {

    const playlist = getPlaylistById(playlistId);

    return playlist?.songIds.includes(songId) ?? false;

  };

  // =====================================
  // STATISTIQUES
  // =====================================

  const totalFavorites = favoriteIds.length;

  const totalPlaylists = playlists.length;

  // =====================================
  // DONNÉES PARTAGÉES
  // =====================================

  return (
    <LibraryContext.Provider
      value={{
        // Favoris
        favoriteIds,
        favoriteSongs,
        isFavorite,
        toggleFavorite,

        // Playlists
        playlists,
        createPlaylist,
        deletePlaylist,
        updatePlaylist,
        getPlaylistById,

        // Chansons des playlists
        addSongToPlaylist,
        removeSongFromPlaylist,
        getPlaylistSongs,
        isSongInPlaylist,

        // Statistiques
        totalFavorites,
        totalPlaylists,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

// Hook personnalisé
export function useLibrary() {

  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error(
      'useLibrary doit être utilisé dans LibraryProvider'
    );
  }

  return context;

}
