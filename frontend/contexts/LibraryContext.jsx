
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  songs,
  playlists as mockPlaylists,
} from '../data/mockData';

import { useAuth } from './AuthContext';

import {
  creerPlaylist as creerPlaylistLocale,
  listerPlaylists,
  listerChansonsPlaylist,
  modifierPlaylist as modifierPlaylistLocale,
  supprimerPlaylist as supprimerPlaylistLocale,
  enregistrerChanson,
  ajouterFavori,
  retirerFavori,
  listerFavoris,
  ajouterChansonPlaylist,
  retirerChansonPlaylist,
} from '../db/localRepository';

const LibraryContext = createContext(null);

// Donnees initiales du prototype.
// Les favoris reels sont charges depuis SQLite.
const createInitialLibrary = () => ({
  favoriteIds: [],
  playlists: mockPlaylists
    .filter((playlist) => playlist.id !== 1)
    .map((playlist) => ({
      ...playlist,
      songIds: [...playlist.songIds],
    })),
});

// Identifier les chansons de demonstration dans SQLite.
const getDemoId = (songId) => `demo-${songId}`;

const getDemoSong = (songId) =>
  songs.find((song) => String(song.id) === String(songId));

// Enregistrer une chanson fictive localement.
// Elle ne doit pas etre synchronisee vers MySQL.
const sauvegarderChansonDemo = async (song) => {
  await enregistrerChanson({
    id: getDemoId(song.id),
    external_id: String(song.id),
    source: 'DEMO',
    title: song.title,
    artist_name: song.artist,
    cover_uri: song.image ?? null,
    audio_url: null,
    duration: song.duration ?? null,
  });
};

export function LibraryProvider({ children }) {
  const { profile } = useAuth();
  const profileId = profile?.id;

  const [libraries, setLibraries] = useState({});

  // Empecher les operations simultanees.
  const favorisEnCours = useRef(new Set());
  const chansonsEnCours = useRef(new Set());

  const library =
    libraries[profileId] ?? createInitialLibrary();

  const { favoriteIds, playlists } = library;

  // Mettre a jour le profil actif.
  const updateLibrary = (updater) => {
    if (profileId == null) return;

    setLibraries((previous) => {
      const current =
        previous[profileId] ?? createInitialLibrary();

      return {
        ...previous,
        [profileId]: updater(current),
      };
    });
  };

  // =====================================
  // CHARGEMENT DES FAVORIS SQLITE
  // =====================================

  useEffect(() => {
    if (profileId == null) return;

    let actif = true;
    const idProfil = String(profileId);

    const chargerFavoris = async () => {
      try {
        const favoris = await listerFavoris(idProfil);

        if (!actif) return;

        const ids = favoris
          .filter((song) =>
            String(song.id).startsWith('demo-')
          )
          .map((song) =>
            Number(String(song.id).slice(5))
          )
          .filter(Number.isFinite);

        setLibraries((previous) => {
          const current =
            previous[idProfil] ?? createInitialLibrary();

          return {
            ...previous,
            [idProfil]: {
              ...current,
              favoriteIds: ids,
            },
          };
        });

        console.log(
          'Favoris SQLite charges :',
          ids.length
        );
      } catch (error) {
        console.error(
          'Erreur chargement favoris SQLite :',
          error
        );
      }
    };

    chargerFavoris();

    return () => {
      actif = false;
    };
  }, [profileId]);

  // =====================================
  // CHARGEMENT DES PLAYLISTS SQLITE
  // =====================================

  useEffect(() => {
    if (profileId == null) return;

    let actif = true;
    const idProfil = String(profileId);

    const chargerPlaylists = async () => {
      try {
        const playlistsLocales =
          await listerPlaylists(idProfil);

        const playlistsAvecChansons = await Promise.all(
          playlistsLocales.map(async (playlist) => {
            const chansons =
              await listerChansonsPlaylist(
                idProfil,
                playlist.local_id
              );

            return {
              id: playlist.local_id,
              name: playlist.name,
              description: playlist.description ?? '',
              image: null,
              color: '#6339B8',

              // Convertir demo-2 en 2 pour
              // l'interface du prototype.
              songIds: chansons.map((song) => {
                const id = String(song.id);

                if (id.startsWith('demo-')) {
                  return Number(id.slice(5));
                }

                return id;
              }),

              createdAt: playlist.updated_at,
              updatedAt: playlist.updated_at,
            };
          })
        );

        if (!actif) return;

        setLibraries((previous) => {
          const current =
            previous[idProfil] ?? createInitialLibrary();

          // Les playlists fictives restent visibles.
          const playlistsPrototype =
            current.playlists.filter(
              (playlist) =>
                !String(playlist.id).startsWith('local-')
            );

          return {
            ...previous,
            [idProfil]: {
              ...current,
              playlists: [
                ...playlistsAvecChansons,
                ...playlistsPrototype,
              ],
            },
          };
        });

        console.log(
          'Playlists SQLite chargees :',
          playlistsAvecChansons.length
        );
      } catch (error) {
        console.error(
          'Erreur chargement playlists SQLite :',
          error
        );
      }
    };

    chargerPlaylists();

    return () => {
      actif = false;
    };
  }, [profileId]);

  // =====================================
  // FAVORIS
  // =====================================

  const isFavorite = (songId) =>
    favoriteIds.some(
      (id) => String(id) === String(songId)
    );

  const toggleFavorite = async (songId) => {
    if (profileId == null) return;

    const chanson = getDemoSong(songId);
    if (!chanson) return;

    const idProfil = String(profileId);
    const idSQLite = getDemoId(chanson.id);
    const cle = `${idProfil}:${idSQLite}`;

    if (favorisEnCours.current.has(cle)) return;

    favorisEnCours.current.add(cle);

    try {
      const dejaFavori = isFavorite(songId);

      if (dejaFavori) {
        await retirerFavori(idProfil, idSQLite);
      } else {
        await sauvegarderChansonDemo(chanson);
        await ajouterFavori(idProfil, idSQLite);
      }

      setLibraries((previous) => {
        const current =
          previous[idProfil] ?? createInitialLibrary();

        return {
          ...previous,
          [idProfil]: {
            ...current,
            favoriteIds: dejaFavori
              ? current.favoriteIds.filter(
                  (id) =>
                    String(id) !== String(chanson.id)
                )
              : [
                  ...current.favoriteIds.filter(
                    (id) =>
                      String(id) !== String(chanson.id)
                  ),
                  chanson.id,
                ],
          },
        };
      });

      console.log(
        dejaFavori
          ? 'Favori SQLite retire :'
          : 'Favori SQLite ajoute :',
        chanson.title
      );
    } catch (error) {
      console.error('Erreur favori SQLite :', error);
    } finally {
      favorisEnCours.current.delete(cle);
    }
  };

  const favoriteSongs = songs.filter((song) =>
    isFavorite(song.id)
  );

  // =====================================
  // PLAYLISTS
  // =====================================

  const getPlaylistById = (playlistId) =>
    playlists.find(
      (playlist) =>
        String(playlist.id) === String(playlistId)
    );

  const createPlaylist = async (
    name,
    description = ''
  ) => {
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

    try {
      const localId = await creerPlaylistLocale(
        profileId,
        cleanName,
        description
      );

      const date = new Date().toISOString();

      const nouvellePlaylist = {
        id: localId,
        name: cleanName,
        description: description.trim(),
        image: null,
        color: '#6339B8',
        songIds: [],
        createdAt: date,
        updatedAt: date,
      };

      updateLibrary((current) => ({
        ...current,
        playlists: [
          nouvellePlaylist,
          ...current.playlists,
        ],
      }));

      return {
        success: true,
        playlist: nouvellePlaylist,
      };
    } catch (error) {
      console.error(
        'Erreur creation playlist SQLite :',
        error
      );

      return {
        success: false,
        message: 'Impossible de creer la playlist.',
      };
    }
  };

  const deletePlaylist = async (playlistId) => {
    if (
      profileId == null ||
      !getPlaylistById(playlistId)
    ) {
      return {
        success: false,
        message: 'Playlist introuvable.',
      };
    }

    if (!String(playlistId).startsWith('local-')) {
      return {
        success: false,
        message: 'Playlist de demonstration non modifiable.',
      };
    }

    try {
      await supprimerPlaylistLocale(
        profileId,
        playlistId
      );

      updateLibrary((current) => ({
        ...current,
        playlists: current.playlists.filter(
          (playlist) =>
            String(playlist.id) !== String(playlistId)
        ),
      }));

      return { success: true };
    } catch (error) {
      console.error(
        'Erreur suppression playlist SQLite :',
        error
      );

      return {
        success: false,
        message: 'Impossible de supprimer la playlist.',
      };
    }
  };

  const updatePlaylist = async (
    playlistId,
    name,
    description = ''
  ) => {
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

    if (!String(playlistId).startsWith('local-')) {
      return {
        success: false,
        message: 'Playlist de demonstration non modifiable.',
      };
    }

    try {
      await modifierPlaylistLocale(
        profileId,
        playlistId,
        cleanName,
        cleanDescription
      );

      updateLibrary((current) => ({
        ...current,
        playlists: current.playlists.map((playlist) =>
          String(playlist.id) === String(playlistId)
            ? {
                ...playlist,
                name: cleanName,
                description: cleanDescription,
                updatedAt: new Date().toISOString(),
              }
            : playlist
        ),
      }));

      return { success: true };
    } catch (error) {
      console.error(
        'Erreur modification playlist SQLite :',
        error
      );

      return {
        success: false,
        message: 'Impossible de modifier la playlist.',
      };
    }
  };

  // =====================================
  // CHANSONS DANS LES PLAYLISTS
  // =====================================

  const addSongToPlaylist = async (
    playlistId,
    songId
  ) => {
    if (profileId == null) {
      return {
        success: false,
        message: 'Aucun profil actif.',
      };
    }

    if (!String(playlistId).startsWith('local-')) {
      return {
        success: false,
        message: 'Choisis une playlist SQLite.',
      };
    }

    const chanson = getDemoSong(songId);
    const playlist = getPlaylistById(playlistId);

    if (!chanson || !playlist) {
      return {
        success: false,
        message: 'Chanson ou playlist introuvable.',
      };
    }

    if (
      playlist.songIds.some(
        (id) => String(id) === String(songId)
      )
    ) {
      return { success: true };
    }

    const idProfil = String(profileId);
    const idSQLite = getDemoId(chanson.id);
    const cle = `${idProfil}:${playlistId}:${idSQLite}`;

    if (chansonsEnCours.current.has(cle)) {
      return {
        success: false,
        message: 'Operation deja en cours.',
      };
    }

    chansonsEnCours.current.add(cle);

    try {
      // La chanson doit exister dans local_songs
      // avant son association avec la playlist.
      await sauvegarderChansonDemo(chanson);

      await ajouterChansonPlaylist(
        idProfil,
        playlistId,
        idSQLite
      );

      setLibraries((previous) => {
        const current =
          previous[idProfil] ?? createInitialLibrary();

        return {
          ...previous,
          [idProfil]: {
            ...current,
            playlists: current.playlists.map((p) => {
              if (
                String(p.id) !== String(playlistId)
              ) {
                return p;
              }

              if (
                p.songIds.some(
                  (id) =>
                    String(id) === String(chanson.id)
                )
              ) {
                return p;
              }

              return {
                ...p,
                songIds: [
                  ...p.songIds,
                  chanson.id,
                ],
                updatedAt: new Date().toISOString(),
              };
            }),
          },
        };
      });

      console.log(
        'Chanson ajoutee a la playlist SQLite :',
        chanson.title
      );

      return { success: true };
    } catch (error) {
      console.error(
        'Erreur ajout chanson SQLite :',
        error
      );

      return {
        success: false,
        message: 'Impossible d’ajouter la chanson.',
      };
    } finally {
      chansonsEnCours.current.delete(cle);
    }
  };

  const removeSongFromPlaylist = async (
    playlistId,
    songId
  ) => {
    if (profileId == null) {
      return {
        success: false,
        message: 'Aucun profil actif.',
      };
    }

    if (!String(playlistId).startsWith('local-')) {
      return {
        success: false,
        message: 'Choisis une playlist SQLite.',
      };
    }

    const idProfil = String(profileId);
    const idSQLite = getDemoId(songId);
    const cle = `${idProfil}:${playlistId}:${idSQLite}`;

    if (chansonsEnCours.current.has(cle)) {
      return {
        success: false,
        message: 'Operation deja en cours.',
      };
    }

    chansonsEnCours.current.add(cle);

    try {
      await retirerChansonPlaylist(
        idProfil,
        playlistId,
        idSQLite
      );

      setLibraries((previous) => {
        const current =
          previous[idProfil] ?? createInitialLibrary();

        return {
          ...previous,
          [idProfil]: {
            ...current,
            playlists: current.playlists.map((p) =>
              String(p.id) === String(playlistId)
                ? {
                    ...p,
                    songIds: p.songIds.filter(
                      (id) =>
                        String(id) !== String(songId)
                    ),
                    updatedAt:
                      new Date().toISOString(),
                  }
                : p
            ),
          },
        };
      });

      console.log(
        'Chanson retiree de la playlist SQLite :',
        songId
      );

      return { success: true };
    } catch (error) {
      console.error(
        'Erreur retrait chanson SQLite :',
        error
      );

      return {
        success: false,
        message: 'Impossible de retirer la chanson.',
      };
    } finally {
      chansonsEnCours.current.delete(cle);
    }
  };

  const getPlaylistSongs = (playlistId) => {
    const playlist = getPlaylistById(playlistId);

    if (!playlist) return [];

    return playlist.songIds
      .map((songId) => getDemoSong(songId))
      .filter(Boolean);
  };

  const isSongInPlaylist = (playlistId, songId) => {
    const playlist = getPlaylistById(playlistId);

    return (
      playlist?.songIds.some(
        (id) => String(id) === String(songId)
      ) ?? false
    );
  };

  // =====================================
  // STATISTIQUES ET CONTEXTE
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
