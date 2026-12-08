import {
    createContext,
    useContext,
    useEffect,
    useState,
    useRef,
} from 'react';

// Contextes
import { useAuth } from './AuthContext';

// Services API
import {
    fetchFavorites,
    addFavoriteApi,
    removeFavoriteApi,
} from '../services/favorites.api';

import {
    fetchSongs,
    fetchSongById,
} from '../services/songs.api';

const LibraryContext = createContext(null);

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Comparer les identifiants numériques et textuels
const sameId = (first, second) => {
    return (
        first != null &&
        second != null &&
        String(first) === String(second)
    );
};

// Extraire une pochette depuis plusieurs formats
const extractCover = (...sources) => {
    for (const source of sources) {
        if (!source) continue;

        const candidates = [
            source.coverUri,
            source.cover_uri,
            source.cover,
            source.coverUrl,
            source.cover_url,
            source.image,
            source.imageUri,
            source.image_uri,
            source.image_url,
            source.artwork,
            source.artworkUrl,
            source.artwork_url,
        ];

        for (const candidate of candidates) {
            if (
                typeof candidate === 'string' &&
                candidate.trim()
            ) {
                return candidate.trim();
            }
        }
    }

    return null;
};

// Normaliser les informations d'un artiste
const extractArtist = (...sources) => {
    for (const source of sources) {
        if (!source) continue;

        const candidates = [
            source.artist?.name,
            source.artistName,
            source.artist_name,
            source.artist,
        ];

        for (const candidate of candidates) {
            if (
                typeof candidate === 'string' &&
                candidate.trim()
            ) {
                return candidate.trim();
            }
        }
    }

    return 'Artiste inconnu';
};

// Normaliser une chanson provenant du backend
const normalizeSong = (song, previous = {}) => {
    if (!song || song.id == null) {
        return null;
    }

    const cover = extractCover(song, previous);

    const duration = Number(
        song.duration ?? previous.duration ?? 0
    );

    return {
        ...previous,
        ...song,

        id: song.id,

        title:
            song.title ||
            previous.title ||
            'Titre inconnu',

        artist: extractArtist(song, previous),

        album:
            song.album?.name ||
            song.album_name ||
            (
                typeof song.album === 'string'
                    ? song.album
                    : previous.album || 'Album inconnu'
            ),

        cover,
        coverUri: cover,
        image: cover,

        audioUrl:
            song.audioUrl ||
            song.audio_url ||
            previous.audioUrl ||
            previous.audio_url ||
            null,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        categoryId:
            song.categoryId ??
            song.category_id ??
            previous.categoryId ??
            null,
    };
};

// Normaliser une chanson provenant des favoris
const normalizeFavoriteSong = (
    row,
    knownSongs = {}
) => {
    if (!row) return null;

    const apiSong =
        row.song && typeof row.song === 'object'
            ? row.song
            : row.track && typeof row.track === 'object'
                ? row.track
                : {};

    const songId =
        row.songId ??
        row.song_id ??
        apiSong.id ??
        row.id;

    if (songId == null) {
        return null;
    }

    const previous =
        knownSongs[String(songId)] ?? {};

    const cover = extractCover(
        apiSong,
        row,
        previous
    );

    return normalizeSong(
        {
            ...row,
            ...apiSong,

            id: songId,

            title:
                apiSong.title ||
                row.title ||
                previous.title,

            artist: extractArtist(
                apiSong,
                row,
                previous
            ),

            coverUri: cover,
            image: cover,

            audioUrl:
                apiSong.audioUrl ||
                apiSong.audio_url ||
                row.audioUrl ||
                row.audio_url ||
                previous.audioUrl ||
                null,
        },
        previous
    );
};

// Vérifier si une ligne est supprimée
const isDeleted = (row) => {
    const value =
        row?.isDeleted ?? row?.is_deleted;

    return (
        value === true ||
        value === 1 ||
        value === '1' ||
        value === 'true'
    );
};

// Extraire la date d'ajout d'un favori
const extractFavoriteDate = (row) => {
    const date =
        row?.favoriteAddedAt ??
        row?.favorite_added_at ??
        row?.addedAt ??
        row?.added_at ??
        row?.createdAt ??
        row?.created_at ??
        null;

    if (!date) {
        return null;
    }

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
        ? null
        : parsedDate.toISOString();
};

// Convertir une date pour le tri
const dateValue = (date) => {
    if (!date) return 0;

    const value = new Date(date).getTime();

    return Number.isNaN(value) ? 0 : value;
};

// ==========================================
// BIBLIOTHEQUE INITIALE
// ==========================================

// Aucune donnée fictive dans les vrais profils
const createInitialLibrary = () => ({
    favoriteIds: [],
    favoriteItems: [],
    knownSongsById: {},

    playlists: [],

    favoriteAddedAt: {},
    playlistSongsAddedAt: {},

    favoritesLoading: true,
    favoritesError: null,
});

// ==========================================
// PROVIDER
// ==========================================

export function LibraryProvider({ children }) {
    const {
        user,
        profile,
        token,
        isAuthenticated,
    } = useAuth();

    const profileId = profile?.id ?? null;

    // Identifier la bibliothèque par utilisateur et profil
    const libraryKey =
        user?.id != null && profileId != null
            ? `${user.id}:${profileId}`
            : null;

    // Bibliothèques indépendantes
    const [libraries, setLibraries] = useState({});

    // Catalogue musical réel
    const [catalogSongs, setCatalogSongs] = useState([]);

    const [catalogLoading, setCatalogLoading] =
        useState(false);

    const [catalogError, setCatalogError] =
        useState(null);

    // Rechargement manuel des favoris
    const [favoritesReloadKey, setFavoritesReloadKey] =
        useState(0);

    // Empêcher plusieurs opérations simultanées
    const favoriteOperations = useRef(new Set());

    const playlistCounter = useRef(0);

    // Identifier la session active
    const sessionRef = useRef(null);

    useEffect(() => {
        sessionRef.current = token;

        return () => {
            sessionRef.current = null;
        };
    }, [token]);

    // Bibliothèque du profil actif
    const library =
        libraryKey != null
            ? libraries[libraryKey] ??
                createInitialLibrary()
            : createInitialLibrary();

    const {
        favoriteIds,
        favoriteItems,
        knownSongsById,
        playlists,
        favoriteAddedAt,
        playlistSongsAddedAt,
        favoritesLoading,
        favoritesError,
    } = library;

    // ==========================================
    // MODIFICATION DE LA BIBLIOTHEQUE
    // ==========================================

    const updateLibraryByKey = (key, updater) => {
        if (key == null) {
            return;
        }

        setLibraries((previous) => {
            const current =
                previous[key] ??
                createInitialLibrary();

            return {
                ...previous,
                [key]: updater(current),
            };
        });
    };

    const updateLibrary = (updater) => {
        updateLibraryByKey(libraryKey, updater);
    };

    // ==========================================
    // REINITIALISATION A LA DECONNEXION
    // ==========================================

    useEffect(() => {
        if (!isAuthenticated) {
            setLibraries({});
            setCatalogSongs([]);
            setCatalogError(null);
            setCatalogLoading(false);

            favoriteOperations.current.clear();
        }
    }, [isAuthenticated]);

    // ==========================================
    // CHARGEMENT DU CATALOGUE REEL
    // ==========================================

    useEffect(() => {
        if (!isAuthenticated) {
            return;
        }

        let active = true;

        const loadCatalog = async () => {
            try {
                setCatalogLoading(true);
                setCatalogError(null);

                const rows = await fetchSongs();

                if (!Array.isArray(rows)) {
                    throw new Error(
                        'Format du catalogue invalide.'
                    );
                }

                if (!active) {
                    return;
                }

                const normalized = rows
                    .map((song) => normalizeSong(song))
                    .filter(Boolean);

                const uniqueSongs = Array.from(
                    new Map(
                        normalized.map((song) => [
                            String(song.id),
                            song,
                        ])
                    ).values()
                );

                setCatalogSongs(uniqueSongs);

            } catch (error) {
                if (!active) return;

                console.warn(
                    'Erreur du catalogue :',
                    error
                );

                setCatalogError(
                    error.message ||
                    'Impossible de charger le catalogue.'
                );

            } finally {
                if (active) {
                    setCatalogLoading(false);
                }
            }
        };

        loadCatalog();

        return () => {
            active = false;
        };

    }, [isAuthenticated, token]);

    // ==========================================
    // RECHERCHE DES INFORMATIONS D'UNE CHANSON
    // ==========================================

    const getSongById = (songId) => {
        if (songId == null) {
            return null;
        }

        const catalogSong = catalogSongs.find(
            (song) => sameId(song.id, songId)
        );

        const knownSong =
            knownSongsById[String(songId)];

        const favoriteSong = favoriteItems.find(
            (song) => sameId(song.id, songId)
        );

        const base =
            catalogSong ||
            knownSong ||
            favoriteSong;

        if (!base) {
            return null;
        }

        return normalizeSong(
            base,
            {
                ...favoriteSong,
                ...knownSong,
            }
        );
    };

    // Enregistrer les informations d'une chanson
    const registerSong = (song) => {
        if (!song || song.id == null) {
            return;
        }

        updateLibrary((current) => {
            const key = String(song.id);

            const normalized = normalizeSong(
                song,
                current.knownSongsById[key]
            );

            return {
                ...current,

                knownSongsById: {
                    ...current.knownSongsById,
                    [key]: normalized,
                },
            };
        });
    };

    // ==========================================
    // CHARGEMENT DES FAVORIS DEPUIS L'API
    // ==========================================

    useEffect(() => {
        if (
            !token ||
            profileId == null ||
            libraryKey == null
        ) {
            return;
        }

        let active = true;

        const loadFavorites = async () => {
            updateLibraryByKey(
                libraryKey,
                (current) => ({
                    ...current,
                    favoritesLoading: true,
                    favoritesError: null,
                })
            );

            try {
                const rows = await fetchFavorites({
                    token,
                    profileId,
                });

                if (!Array.isArray(rows)) {
                    throw new Error(
                        'Format des favoris invalide.'
                    );
                }

                if (!active) {
                    return;
                }

                const activeRows = rows.filter(
                    (row) => row && !isDeleted(row)
                );

                updateLibraryByKey(
                    libraryKey,
                    (current) => {
                        const nextKnown = {
                            ...current.knownSongsById,
                        };

                        const itemsMap = new Map();

                        const dates = {};

                        for (const row of activeRows) {
                            const song =
                                normalizeFavoriteSong(
                                    row,
                                    nextKnown
                                );

                            if (!song) continue;

                            const key = String(song.id);

                            itemsMap.set(key, song);

                            nextKnown[key] = song;

                            const addedAt =
                                extractFavoriteDate(row) ||
                                current.favoriteAddedAt[key];

                            if (addedAt) {
                                dates[key] = addedAt;
                            }
                        }

                        const items = Array.from(
                            itemsMap.values()
                        );

                        return {
                            ...current,

                            favoriteIds: items.map(
                                (song) => song.id
                            ),

                            favoriteItems: items,

                            knownSongsById: nextKnown,

                            favoriteAddedAt: dates,

                            favoritesLoading: false,
                            favoritesError: null,
                        };
                    }
                );

            } catch (error) {
                if (!active) {
                    return;
                }

                console.warn(
                    'Erreur chargement favoris :',
                    error
                );

                updateLibraryByKey(
                    libraryKey,
                    (current) => ({
                        ...current,

                        favoritesLoading: false,

                        favoritesError:
                            error.message ||
                            'Impossible de charger les favoris.',
                    })
                );
            }
        };

        loadFavorites();

        return () => {
            active = false;
        };

    }, [
        token,
        profileId,
        libraryKey,
        favoritesReloadKey,
    ]);

    // Recharger les favoris
    const refreshFavorites = () => {
        if (
            libraryKey == null ||
            favoritesLoading
        ) {
            return;
        }

        const prefix = `${libraryKey}:`;

        const hasPendingOperation = Array.from(
            favoriteOperations.current
        ).some((key) => key.startsWith(prefix));

        if (hasPendingOperation) {
            return;
        }

        updateLibrary((current) => ({
            ...current,
            favoritesLoading: true,
            favoritesError: null,
        }));

        setFavoritesReloadKey(
            (previous) => previous + 1
        );
    };

    // ==========================================
    // FAVORIS
    // ==========================================

    const isFavorite = (songId) => {
        return favoriteIds.some(
            (id) => sameId(id, songId)
        );
    };

    // Ajouter ou retirer un favori
    const toggleFavorite = async (songOrId) => {
        const isObject =
            songOrId != null &&
            typeof songOrId === 'object';

        const songId =
            isObject
                ? songOrId.id
                : songOrId;

        if (
            songId == null ||
            profileId == null ||
            libraryKey == null ||
            !token
        ) {
            return {
                success: false,
                message: 'Aucun profil actif.',
            };
        }

        if (favoritesLoading) {
            return {
                success: false,
                message: 'Chargement des favoris en cours.',
            };
        }

        if (favoritesError) {
            return {
                success: false,
                message: 'Rechargez vos favoris avant de réessayer.',
            };
        }

        const operationKey =
            `${libraryKey}:${songId}`;

        // Empêcher les doubles clics
        if (
            favoriteOperations.current.has(
                operationKey
            )
        ) {
            return {
                success: false,
                message: 'Une opération est déjà en cours.',
            };
        }

        favoriteOperations.current.add(operationKey);

        const alreadyFavorite =
            isFavorite(songId);

        const activeToken = token;

        const targetLibraryKey = libraryKey;

        try {
            if (alreadyFavorite) {
                // Suppression réelle dans MySQL
                await removeFavoriteApi({
                    songId,
                    token,
                    profileId,
                });

                if (
                    sessionRef.current !== activeToken
                ) {
                    return {
                        success: false,
                        message: 'La session a changé.',
                    };
                }

                updateLibraryByKey(
                    targetLibraryKey,
                    (current) => {
                        const dates = {
                            ...current.favoriteAddedAt,
                        };

                        delete dates[String(songId)];

                        return {
                            ...current,

                            favoriteIds:
                                current.favoriteIds.filter(
                                    (id) =>
                                        !sameId(id, songId)
                                ),

                            favoriteItems:
                                current.favoriteItems.filter(
                                    (song) =>
                                        !sameId(
                                            song.id,
                                            songId
                                        )
                                ),

                            favoriteAddedAt: dates,
                        };
                    }
                );

                return {
                    success: true,
                    isFavorite: false,
                };
            }

            // Récupérer les informations de la chanson
            let song =
                isObject
                    ? songOrId
                    : getSongById(songId);

            // Récupérer les détails manquants
            if (
                !song ||
                !extractCover(song) ||
                !(song.audioUrl || song.audio_url)
            ) {
                try {
                    const apiSong =
                        await fetchSongById(songId);

                    if (apiSong) {
                        song = normalizeSong(
                            apiSong,
                            song ?? {}
                        );
                    }

                } catch (error) {
                    console.warn(
                        'Détails de chanson indisponibles :',
                        error
                    );
                }
            }

            if (
                sessionRef.current !== activeToken
            ) {
                return {
                    success: false,
                    message: 'La session a changé.',
                };
            }

            // Ajout réel dans MySQL
            const response = await addFavoriteApi({
                songId,
                token,
                profileId,
            });

            if (
                sessionRef.current !== activeToken
            ) {
                return {
                    success: false,
                    message: 'La session a changé.',
                };
            }

            const addedAt =
                extractFavoriteDate(response) ||
                new Date().toISOString();

            const normalized = normalizeSong(
                {
                    ...(song ?? {}),
                    id: songId,
                }
            );

            updateLibraryByKey(
                targetLibraryKey,
                (current) => {
                    const key = String(songId);

                    return {
                        ...current,

                        favoriteIds: [
                            ...current.favoriteIds.filter(
                                (id) =>
                                    !sameId(id, songId)
                            ),
                            songId,
                        ],

                        favoriteItems: [
                            ...current.favoriteItems.filter(
                                (item) =>
                                    !sameId(item.id, songId)
                            ),
                            normalized,
                        ],

                        knownSongsById: {
                            ...current.knownSongsById,
                            [key]: normalized,
                        },

                        favoriteAddedAt: {
                            ...current.favoriteAddedAt,
                            [key]: addedAt,
                        },
                    };
                }
            );

            return {
                success: true,
                isFavorite: true,
            };

        } catch (error) {
            console.warn(
                'Erreur modification favori :',
                error
            );

            return {
                success: false,
                message:
                    'Impossible de modifier le favori. Vérifiez votre connexion.',
            };

        } finally {
            favoriteOperations.current.delete(
                operationKey
            );
        }
    };

    // Enrichir les favoris avec le catalogue réel
    const favoriteSongs = favoriteIds
        .map((songId) => getSongById(songId))
        .filter(Boolean);

    // ==========================================
    // CREATION DES PLAYLISTS
    // ==========================================

    const createPlaylist = (
        name,
        description = ''
    ) => {
        const cleanName =
            String(name ?? '').trim();

        const cleanDescription =
            String(description ?? '').trim();

        if (libraryKey == null) {
            return {
                success: false,
                message: 'Aucun profil actif.',
            };
        }

        if (!cleanName) {
            return {
                success: false,
                message:
                    'Le nom de la playlist est obligatoire.',
            };
        }

        const now = new Date().toISOString();

        playlistCounter.current += 1;

        const newPlaylist = {
            id: `local-${Date.now()}-${playlistCounter.current}`,

            name: cleanName,
            description: cleanDescription,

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

    // ==========================================
    // RECHERCHER UNE PLAYLIST
    // ==========================================

    const getPlaylistById = (playlistId) => {
        return playlists.find(
            (playlist) =>
                sameId(playlist.id, playlistId)
        );
    };

    // ==========================================
    // SUPPRIMER UNE PLAYLIST
    // ==========================================

    const deletePlaylist = (playlistId) => {
        if (
            libraryKey == null ||
            !getPlaylistById(playlistId)
        ) {
            return {
                success: false,
                message: 'Playlist introuvable.',
            };
        }

        updateLibrary((current) => {
            const dates = {
                ...current.playlistSongsAddedAt,
            };

            delete dates[String(playlistId)];

            return {
                ...current,

                playlists:
                    current.playlists.filter(
                        (playlist) =>
                            !sameId(
                                playlist.id,
                                playlistId
                            )
                    ),

                playlistSongsAddedAt: dates,
            };
        });

        return {
            success: true,
        };
    };

    // ==========================================
    // MODIFIER UNE PLAYLIST
    // ==========================================

    const updatePlaylist = (
        playlistId,
        name,
        description = ''
    ) => {
        const cleanName =
            String(name ?? '').trim();

        const cleanDescription =
            String(description ?? '').trim();

        if (!cleanName) {
            return {
                success: false,
                message: 'Le nom est obligatoire.',
            };
        }

        if (
            libraryKey == null ||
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
                    sameId(playlist.id, playlistId)
                        ? {
                            ...playlist,

                            name: cleanName,

                            description:
                                cleanDescription,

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
    // AJOUTER UNE CHANSON A UNE PLAYLIST
    // ==========================================

    const addSongToPlaylist = (
        playlistId,
        songOrId
    ) => {
        const isObject =
            songOrId != null &&
            typeof songOrId === 'object';

        const songId =
            isObject
                ? songOrId.id
                : songOrId;

        if (
            libraryKey == null ||
            songId == null
        ) {
            return {
                success: false,
                message: 'Chanson ou profil invalide.',
            };
        }

        const playlist =
            getPlaylistById(playlistId);

        if (!playlist) {
            return {
                success: false,
                message: 'Playlist introuvable.',
            };
        }

        const song =
            isObject
                ? normalizeSong(songOrId)
                : getSongById(songId);

        if (!song) {
            return {
                success: false,
                message: 'Chanson introuvable.',
            };
        }

        if (
            playlist.songIds.some(
                (id) => sameId(id, songId)
            )
        ) {
            return {
                success: true,
                alreadyAdded: true,
            };
        }

        const now = new Date().toISOString();

        updateLibrary((current) => {
            const target = current.playlists.find(
                (item) =>
                    sameId(item.id, playlistId)
            );

            if (
                !target ||
                target.songIds.some(
                    (id) => sameId(id, songId)
                )
            ) {
                return current;
            }

            return {
                ...current,

                knownSongsById: {
                    ...current.knownSongsById,

                    [String(songId)]: song,
                },

                playlists: current.playlists.map(
                    (item) =>
                        sameId(item.id, playlistId)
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

                playlistSongsAddedAt: {
                    ...current.playlistSongsAddedAt,

                    [String(playlistId)]: {
                        ...current.playlistSongsAddedAt[
                            String(playlistId)
                        ],

                        [String(songId)]: now,
                    },
                },
            };
        });

        return {
            success: true,
        };
    };

    // ==========================================
    // RETIRER UNE CHANSON D'UNE PLAYLIST
    // ==========================================

    const removeSongFromPlaylist = (
        playlistId,
        songId
    ) => {
        if (
            libraryKey == null ||
            !getPlaylistById(playlistId)
        ) {
            return {
                success: false,
                message: 'Playlist introuvable.',
            };
        }

        const now = new Date().toISOString();

        updateLibrary((current) => {
            const playlist = current.playlists.find(
                (item) =>
                    sameId(item.id, playlistId)
            );

            if (
                !playlist ||
                !playlist.songIds.some(
                    (id) => sameId(id, songId)
                )
            ) {
                return current;
            }

            const dates = {
                ...current.playlistSongsAddedAt[
                    String(playlistId)
                ],
            };

            delete dates[String(songId)];

            return {
                ...current,

                playlists: current.playlists.map(
                    (item) =>
                        sameId(item.id, playlistId)
                            ? {
                                ...item,

                                songIds:
                                    item.songIds.filter(
                                        (id) =>
                                            !sameId(
                                                id,
                                                songId
                                            )
                                    ),

                                updatedAt: now,
                            }
                            : item
                ),

                playlistSongsAddedAt: {
                    ...current.playlistSongsAddedAt,

                    [String(playlistId)]: dates,
                },
            };
        });

        return {
            success: true,
        };
    };

    // ==========================================
    // RECUPERER LES CHANSONS D'UNE PLAYLIST
    // ==========================================

    const getPlaylistSongs = (playlistId) => {
        const playlist =
            getPlaylistById(playlistId);

        if (!playlist) {
            return [];
        }

        return playlist.songIds
            .map((songId) => getSongById(songId))
            .filter(Boolean);
    };

    // Vérifier si une chanson appartient à une playlist
    const isSongInPlaylist = (
        playlistId,
        songId
    ) => {
        const playlist =
            getPlaylistById(playlistId);

        return (
            playlist?.songIds.some(
                (id) => sameId(id, songId)
            ) ?? false
        );
    };

    // ==========================================
    // AJOUTS RECENTS
    // ==========================================

    const recentAdditions = [];

    // Favoris récemment ajoutés
    favoriteIds.forEach((songId) => {
        const addedAt =
            favoriteAddedAt[String(songId)];

        const song = getSongById(songId);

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

    // Chansons récemment ajoutées aux playlists
    playlists.forEach((playlist) => {
        playlist.songIds.forEach((songId) => {
            const addedAt =
                playlistSongsAddedAt[
                    String(playlist.id)
                ]?.[String(songId)];

            const song = getSongById(songId);

            if (song && addedAt) {
                recentAdditions.push({
                    id:
                        `playlist-${playlist.id}-${songId}`,

                    song,

                    type: 'playlist',

                    playlistId: playlist.id,

                    playlistName: playlist.name,

                    addedAt,

                    label:
                        `Ajoutée à ${playlist.name}`,
                });
            }
        });
    });

    // Trier les ajouts du plus récent au plus ancien
    recentAdditions.sort(
        (first, second) =>
            dateValue(second.addedAt) -
            dateValue(first.addedAt)
    );

    // ==========================================
    // PLAYLISTS RECENTES
    // ==========================================

    const recentPlaylists = [...playlists].sort(
        (first, second) =>
            dateValue(
                second.updatedAt ||
                second.createdAt
            ) -
            dateValue(
                first.updatedAt ||
                first.createdAt
            )
    );

    // ==========================================
    // STATISTIQUES
    // ==========================================

    const totalFavorites =
        favoriteIds.length;

    const totalPlaylists =
        playlists.length;

    // Nombre total de chansons dans les playlists
    // Une chanson dans plusieurs playlists compte
    // plusieurs fois.
    const totalSongsInPlaylists =
        playlists.reduce(
            (total, playlist) =>
                total + playlist.songIds.length,
            0
        );

    // Nombre de chansons distinctes
    const totalUniqueSongs = new Set(
        playlists.flatMap(
            (playlist) =>
                playlist.songIds.map(String)
        )
    ).size;

    // ==========================================
    // PROVIDER
    // ==========================================

    return (
        <LibraryContext.Provider
            value={{
                // Catalogue réel
                catalogSongs,
                catalogLoading,
                catalogError,

                getSongById,
                registerSong,

                // Favoris
                favoriteIds,
                favoriteSongs,
                isFavorite,
                toggleFavorite,

                favoritesLoading,
                favoritesError,
                refreshFavorites,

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

                // Dates d'ajout
                favoriteAddedAt,
                playlistSongsAddedAt,

                // Activité récente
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

// ==========================================
// HOOK PERSONNALISE
// ==========================================

export function useLibrary() {
    const context = useContext(LibraryContext);

    if (!context) {
        throw new Error(
            'useLibrary doit être utilisé dans LibraryProvider'
        );
    }

    return context;
}