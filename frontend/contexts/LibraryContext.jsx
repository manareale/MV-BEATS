
import {
    createContext,
    useContext,
    useState,
} from 'react';

import {
    songs,
    playlists as mockPlaylists,
} from '../data/mockData';

import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

// Bibliothèque initiale de chaque profil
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

    // Dates d'ajout aux favoris
    favoriteAddedAt: {},

    // Dates d'ajout aux playlists
    playlistSongsAddedAt: {},

});

export function LibraryProvider({ children }) {

    const { profile } = useAuth();

    const profileId = profile?.id;

    // Bibliothèques indépendantes par profil
    const [libraries, setLibraries] = useState({});

    const library =
        libraries[profileId] ?? createInitialLibrary();

    const {
        favoriteIds,
        playlists,
        favoriteAddedAt,
        playlistSongsAddedAt,
    } = library;

    // Modifier la bibliothèque du profil actif
    const updateLibrary = (updater) => {

        if (profileId == null) {
            return;
        }

        setLibraries((previous) => {

            const currentLibrary =
                previous[profileId] ??
                createInitialLibrary();

            return {
                ...previous,
                [profileId]: updater(currentLibrary),
            };

        });

    };

    // ==========================================
    // FAVORIS
    // ==========================================

    const isFavorite = (songId) => {

        return favoriteIds.includes(songId);

    };

    const toggleFavorite = (songId) => {

        if (!songs.some((song) => song.id === songId)) {
            return;
        }

        const addedAt = new Date().toISOString();

        updateLibrary((current) => {

            const alreadyFavorite =
                current.favoriteIds.includes(songId);

            const updatedDates = {
                ...current.favoriteAddedAt,
            };

            if (alreadyFavorite) {

                delete updatedDates[songId];

                return {
                    ...current,

                    favoriteIds:
                        current.favoriteIds.filter(
                            (id) => id !== songId
                        ),

                    favoriteAddedAt: updatedDates,
                };

            }

            // Enregistrer la date d'ajout
            updatedDates[songId] = addedAt;

            return {
                ...current,

                favoriteIds: [
                    ...current.favoriteIds,
                    songId,
                ],

                favoriteAddedAt: updatedDates,
            };

        });

    };

    const favoriteSongs = songs.filter(
        (song) => favoriteIds.includes(song.id)
    );

    // ==========================================
    // PLAYLISTS
    // ==========================================

    const createPlaylist = (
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
                message: 'Le nom de la playlist est obligatoire.',
            };

        }

        const now = new Date().toISOString();

        const newPlaylist = {
            id: Date.now(),
            name: cleanName,
            description: description.trim(),
            image: null,
            color: '#6339B8',
            songIds: [],
            createdAt: now,
            updatedAt: now,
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

        updateLibrary((current) => {

            const updatedDates = {
                ...current.playlistSongsAddedAt,
            };

            delete updatedDates[playlistId];

            return {
                ...current,

                playlists: current.playlists.filter(
                    (playlist) =>
                        String(playlist.id) !==
                        String(playlistId)
                ),

                playlistSongsAddedAt: updatedDates,
            };

        });

    };

    // Trouver une playlist
    const getPlaylistById = (playlistId) => {

        return playlists.find(
            (playlist) =>
                String(playlist.id) ===
                String(playlistId)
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

        if (
            profileId == null ||
            !getPlaylistById(playlistId)
        ) {

            return {
                success: false,
                message: 'Playlist introuvable.',
            };

        }

        const now = new Date().toISOString();

        updateLibrary((current) => ({

            ...current,

            playlists: current.playlists.map(
                (playlist) =>

                    String(playlist.id) ===
                    String(playlistId)

                        ? {
                            ...playlist,
                            name: cleanName,
                            description: description.trim(),
                            updatedAt: now,
                        }

                        : playlist
            ),

        }));

        return {
            success: true,
        };

    };

    // ==========================================
    // CHANSONS DANS LES PLAYLISTS
    // ==========================================

    const addSongToPlaylist = (
        playlistId,
        songId
    ) => {

        if (!songs.some((song) => song.id === songId)) {
            return;
        }

        const now = new Date().toISOString();

        updateLibrary((current) => {

            const playlist = current.playlists.find(
                (item) =>
                    String(item.id) ===
                    String(playlistId)
            );

            // Vérifier que la playlist existe
            if (!playlist) {
                return current;
            }

            // Empêcher les doublons
            if (playlist.songIds.includes(songId)) {
                return current;
            }

            return {

                ...current,

                playlists: current.playlists.map(
                    (item) =>

                        String(item.id) ===
                        String(playlistId)

                            ? {
                                ...item,

                                songIds: [
                                    ...item.songIds,
                                    songId,
                                ],

                                updatedAt: now,
                            }

                            : item
                ),

                // Enregistrer la date d'ajout
                playlistSongsAddedAt: {

                    ...current.playlistSongsAddedAt,

                    [playlistId]: {

                        ...current.playlistSongsAddedAt[
                            playlistId
                        ],

                        [songId]: now,

                    },

                },

            };

        });

    };

    // Retirer une chanson d'une playlist
    const removeSongFromPlaylist = (
        playlistId,
        songId
    ) => {

        const now = new Date().toISOString();

        updateLibrary((current) => {

            const playlist = current.playlists.find(
                (item) =>
                    String(item.id) ===
                    String(playlistId)
            );

            if (
                !playlist ||
                !playlist.songIds.includes(songId)
            ) {
                return current;
            }

            const updatedPlaylistDates = {

                ...current.playlistSongsAddedAt[
                    playlistId
                ],

            };

            delete updatedPlaylistDates[songId];

            return {

                ...current,

                playlists: current.playlists.map(
                    (item) =>

                        String(item.id) ===
                        String(playlistId)

                            ? {
                                ...item,

                                songIds:
                                    item.songIds.filter(
                                        (id) => id !== songId
                                    ),

                                updatedAt: now,
                            }

                            : item
                ),

                playlistSongsAddedAt: {

                    ...current.playlistSongsAddedAt,

                    [playlistId]: updatedPlaylistDates,

                },

            };

        });

    };

    // Récupérer les chansons d'une playlist
    const getPlaylistSongs = (playlistId) => {

        const playlist = getPlaylistById(playlistId);

        if (!playlist) {
            return [];
        }

        return playlist.songIds

            .map((songId) =>
                songs.find(
                    (song) => song.id === songId
                )
            )

            .filter(Boolean);

    };

    // Vérifier la présence d'une chanson
    const isSongInPlaylist = (
        playlistId,
        songId
    ) => {

        return (

            getPlaylistById(playlistId)
                ?.songIds.includes(songId) ?? false

        );

    };

    // ==========================================
    // AJOUTS RÉCENTS
    // ==========================================

    const recentAdditions = [];

    // Récupérer les favoris récemment ajoutés
    favoriteIds.forEach((songId) => {

        const addedAt = favoriteAddedAt[songId];

        const song = songs.find(
            (item) => item.id === songId
        );

        if (song && addedAt) {

            recentAdditions.push({

                id: `favorite-${songId}`,

                song,

                type: 'favorite',

                addedAt,

                label: 'Ajoutée aux favoris',

            });

        }

    });

    // Récupérer les chansons ajoutées aux playlists
    playlists.forEach((playlist) => {

        playlist.songIds.forEach((songId) => {

            const addedAt =
                playlistSongsAddedAt[
                    playlist.id
                ]?.[songId];

            const song = songs.find(
                (item) => item.id === songId
            );

            if (song && addedAt) {

                recentAdditions.push({

                    id: `playlist-${playlist.id}-${songId}`,

                    song,

                    type: 'playlist',

                    playlistId: playlist.id,

                    playlistName: playlist.name,

                    addedAt,

                    label: `Ajoutée à ${playlist.name}`,

                });

            }

        });

    });

    // Trier du plus récent au plus ancien
    recentAdditions.sort(
        (a, b) =>

            new Date(b.addedAt).getTime() -
            new Date(a.addedAt).getTime()
    );

    // Playlists récemment modifiées
    const recentPlaylists = [...playlists].sort(
        (a, b) =>

            new Date(
                b.updatedAt || b.createdAt || 0
            ).getTime() -

            new Date(
                a.updatedAt || a.createdAt || 0
            ).getTime()
    );

    // ==========================================
    // STATISTIQUES
    // ==========================================

    const totalFavorites = favoriteIds.length;

    const totalPlaylists = playlists.length;

    const totalSongsInPlaylists = playlists.reduce(
        (total, playlist) =>
            total + playlist.songIds.length,
        0
    );

    const totalUniqueSongs = new Set(

        playlists.flatMap(
            (playlist) => playlist.songIds
        )

    ).size;

    // ==========================================
    // PROVIDER
    // ==========================================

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
                getPlaylistById,
                updatePlaylist,

                // Chansons
                addSongToPlaylist,
                removeSongFromPlaylist,
                getPlaylistSongs,
                isSongInPlaylist,

                // Ajouts récents
                favoriteAddedAt,
                playlistSongsAddedAt,
                recentAdditions,
                recentPlaylists,

                // Statistiques
                totalFavorites,
                totalPlaylists,
                totalSongsInPlaylists,
                totalUniqueSongs,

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
