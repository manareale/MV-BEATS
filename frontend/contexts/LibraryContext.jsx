import {
    createContext,
    useContext,
    useEffect,
    useState,
    useRef,
    useMemo,
} from 'react';

import { useAuth } from './AuthContext';

import {
    fetchFavorites,
    addFavoriteApi,
    removeFavoriteApi,
} from '../services/favorites.api';

import {
    fetchSongs,
    fetchSongById,
} from '../services/songs.api';

import {
    isUnauthorizedError,
} from '../services/apiClient';

// ==========================================
// CONTEXTE
// ==========================================

const LibraryContext = createContext(null);

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

const sameId = (first, second) =>
    first != null &&
    second != null &&
    String(first) === String(second);

const normalizeText = (value) =>
    String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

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

// ==========================================
// NORMALISATION DES CHANSONS
// ==========================================

const normalizeSong = (song, previous = {}) => {
    if (!song || song.id == null) {
        return null;
    }

    const cover = extractCover(song, previous);

    const duration = Number(
        song.duration ?? previous.duration ?? 0
    );

    const category =
        song.category ?? previous.category ?? null;

    return {
        ...previous,
        ...song,

        id: song.id,

        title:
            song.title ||
            previous.title ||
            'Titre inconnu',

        artist: extractArtist(song, previous),

        artistId:
            song.artistId ??
            song.artist_id ??
            previous.artistId ??
            null,

        album:
            song.album?.name ||
            song.albumName ||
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

        category:
            typeof category === 'string'
                ? category.trim().toLowerCase() || null
                : null,

        categoryId:
            song.categoryId ??
            song.category_id ??
            previous.categoryId ??
            null,

        externalId:
            song.externalId ??
            song.external_id ??
            previous.externalId ??
            null,

        releaseDate:
            song.releaseDate ??
            song.release_date ??
            previous.releaseDate ??
            null,

        source:
            song.source ||
            previous.source ||
            'Source inconnue',
    };
};

// ==========================================
// NORMALISATION DES FAVORIS
// ==========================================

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

// ==========================================
// GESTION DES DATES
// ==========================================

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

const dateValue = (date) => {
    if (!date) return 0;

    const value = new Date(date).getTime();

    return Number.isNaN(value) ? 0 : value;
};

// ==========================================
// BIBLIOTHÈQUE INITIALE
// ==========================================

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
// PROVIDER PRINCIPAL
// ==========================================

export function LibraryProvider({ children }) {
    const {
        user,
        profile,
        token,
        isAuthenticated,
        handleSessionExpired,
    } = useAuth();

    const profileId = profile?.id ?? null;

    // Bibliothèque indépendante pour chaque profil.
    const libraryKey =
        user?.id != null && profileId != null
            ? `${user.id}:${profileId}`
            : null;

    // ======================================
    // ÉTATS DE LA BIBLIOTHÈQUE
    // ======================================

    const [libraries, setLibraries] = useState({});

    // ======================================
    // ÉTATS DU CATALOGUE
    // ======================================

    const [catalogSongs, setCatalogSongs] =
        useState([]);

    const [catalogLoading, setCatalogLoading] =
        useState(false);

    const [catalogError, setCatalogError] =
        useState(null);

    const [catalogLoaded, setCatalogLoaded] =
        useState(false);

    const [catalogReloadKey, setCatalogReloadKey] =
        useState(0);

    const catalogRefreshing =
        catalogLoading && catalogLoaded;

    const catalogRequestRef = useRef(false);

    // ======================================
    // RÉFÉRENCES ET FAVORIS
    // ======================================

    const [favoritesReloadKey, setFavoritesReloadKey] =
        useState(0);

    const favoriteOperations = useRef(new Map());

    const playlistCounter = useRef(0);

    const sessionRef = useRef(null);

    useEffect(() => {
        const session = { token };

        sessionRef.current = session;

        return () => {
            if (sessionRef.current === session) {
                sessionRef.current = null;
            }
        };
    }, [token]);

    // ======================================
    // BIBLIOTHÈQUE ACTIVE
    // ======================================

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

    // ======================================
    // MODIFICATION DE LA BIBLIOTHÈQUE
    // ======================================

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

    // ======================================
    // RÉINITIALISATION À LA DÉCONNEXION
    // ======================================

    useEffect(() => {
        if (!isAuthenticated) {
            setLibraries({});

            setCatalogSongs([]);
            setCatalogLoaded(false);
            setCatalogError(null);
            setCatalogLoading(false);

            catalogRequestRef.current = false;

            favoriteOperations.current.clear();
        }
    }, [isAuthenticated]);

    // ======================================
    // CHARGEMENT DU CATALOGUE MUSICAL
    // ======================================

    useEffect(() => {
        if (!isAuthenticated) {
            return;
        }

        let active = true;

        catalogRequestRef.current = true;

        const loadCatalog = async () => {
            try {
                setCatalogLoading(true);
                setCatalogError(null);

                // GET /songs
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

                // Supprimer les doublons.
                const uniqueSongs = Array.from(
                    new Map(
                        normalized.map((song) => [
                            String(song.id),
                            song,
                        ])
                    ).values()
                );

                setCatalogSongs(uniqueSongs);
                setCatalogLoaded(true);

            } catch (error) {
                if (!active) {
                    return;
                }

                console.warn(
                    'Erreur du catalogue :',
                    error
                );

                // Conserver les anciennes chansons
                // si le réseau devient indisponible.
                setCatalogError(
                    error?.message ||
                    'Impossible de charger le catalogue.'
                );

            } finally {
                if (active) {
                    catalogRequestRef.current = false;
                    setCatalogLoading(false);
                }
            }
        };

        loadCatalog();

        return () => {
            active = false;
            catalogRequestRef.current = false;
        };

    }, [
        isAuthenticated,
        token,
        catalogReloadKey,
    ]);

    // ======================================
    // ACTUALISATION DU CATALOGUE
    // ======================================

    const refreshCatalog = () => {
        if (
            !isAuthenticated ||
            catalogRequestRef.current
        ) {
            return false;
        }

        catalogRequestRef.current = true;

        setCatalogLoading(true);
        setCatalogError(null);

        setCatalogReloadKey(
            (previous) => previous + 1
        );

        return true;
    };

    // ======================================
    // RECHERCHE LOCALE
    // ======================================

    const searchSongs = (query = '') => {
        const normalizedQuery =
            normalizeText(query);

        if (!normalizedQuery) {
            return catalogSongs;
        }

        return catalogSongs.filter((song) => {
            const title =
                normalizeText(song.title);

            const artist =
                normalizeText(song.artist);

            return (
                title.includes(normalizedQuery) ||
                artist.includes(normalizedQuery)
            );
        });
    };

    // ======================================
    // FILTRAGE PAR CATÉGORIE
    // ======================================

    const getSongsByCategory = (category) => {
        const categoryKey =
            normalizeText(category);

        if (!categoryKey) {
            return catalogSongs;
        }

        return catalogSongs.filter(
            (song) =>
                normalizeText(song.category) ===
                categoryKey
        );
    };

    // ======================================
    // FILTRAGE PAR ARTISTE
    // ======================================

    const getSongsByArtist = (artistId) => {
        if (artistId == null) {
            return [];
        }

        return catalogSongs.filter(
            (song) =>
                sameId(song.artistId, artistId) ||
                (
                    song.artistId != null &&
                    `artist-${song.artistId}` ===
                        String(artistId)
                ) ||
                (
                    song.artistId == null &&
                    `name-${normalizeText(song.artist)}` ===
                        String(artistId)
                )
        );
    };

    // ======================================
    // ARTISTES DU CATALOGUE
    // ======================================

    const catalogArtists = useMemo(() => {
        const artists = new Map();

        for (const song of catalogSongs) {
            if (
                !song.artist ||
                song.artist === 'Artiste inconnu'
            ) {
                continue;
            }

            const id =
                song.artistId != null
                    ? `artist-${song.artistId}`
                    : `name-${normalizeText(song.artist)}`;

            if (!artists.has(id)) {
                artists.set(id, {
                    id,

                    artistId:
                        song.artistId ?? null,

                    name: song.artist,

                    image:
                        song.artistImage ||
                        song.artist_image ||
                        null,

                    songCount: 0,
                });
            }

            artists.get(id).songCount += 1;
        }

        return Array.from(
            artists.values()
        ).sort(
            (a, b) => b.songCount - a.songCount
        );

    }, [catalogSongs]);

    // ======================================
    // CATÉGORIES DISPONIBLES
    // ======================================

    const catalogCategories = useMemo(() => {
        return Array.from(
            new Set(
                catalogSongs
                    .map((song) => song.category)
                    .filter(Boolean)
            )
        ).sort();

    }, [catalogSongs]);

    // ======================================
    // RÉCUPÉRER UNE CHANSON
    // ======================================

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

    // ======================================
    // ENREGISTRER UNE CHANSON EN MÉMOIRE
    // ======================================

    const registerSong = (song) => {
        if (
            !song ||
            song.id == null ||
            libraryKey == null
        ) {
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

    // ======================================
    // CHARGEMENT DES FAVORIS DEPUIS L'API
    // ======================================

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
                // GET /favorites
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

                if (isUnauthorizedError(error)) {
                    handleSessionExpired?.(token);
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
                            error?.message ||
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

    // ======================================
    // ACTUALISATION DES FAVORIS
    // ======================================

    const refreshFavorites = () => {
        if (
            libraryKey == null ||
            favoritesLoading
        ) {
            return false;
        }

        const prefix = `${libraryKey}:`;

        const hasPendingOperation = Array.from(
            favoriteOperations.current.keys()
        ).some(
            (key) => key.startsWith(prefix)
        );

        if (hasPendingOperation) {
            return false;
        }

        updateLibrary((current) => ({
            ...current,
            favoritesLoading: true,
            favoritesError: null,
        }));

        setFavoritesReloadKey(
            (previous) => previous + 1
        );

        return true;
    };

    // ======================================
    // VÉRIFIER SI UNE CHANSON EST FAVORITE
    // ======================================

    const isFavorite = (songId) => {
        return favoriteIds.some(
            (id) => sameId(id, songId)
        );
    };

    // ======================================
    // AJOUTER OU RETIRER UN FAVORI
    // ======================================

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
                message:
                    'Chargement des favoris en cours.',
            };
        }

        if (favoritesError) {
            return {
                success: false,
                message:
                    'Rechargez vos favoris avant de réessayer.',
            };
        }

        const operationKey =
            `${libraryKey}:${songId}`;

        if (
            favoriteOperations.current.has(
                operationKey
            )
        ) {
            return {
                success: false,
                message:
                    'Une opération est déjà en cours.',
            };
        }

        const operation = Symbol('favorite');

        favoriteOperations.current.set(
            operationKey,
            operation
        );

        const alreadyFavorite =
            isFavorite(songId);

        const activeSession =
            sessionRef.current;

        const targetLibraryKey =
            libraryKey;

        const isCurrentSession = () =>
            activeSession != null &&
            activeSession.token === token &&
            sessionRef.current === activeSession;

        try {
            // ==================================
            // SUPPRIMER UN FAVORI
            // ==================================

            if (alreadyFavorite) {
                // DELETE /favorites/:songId
                await removeFavoriteApi({
                    songId,
                    token,
                    profileId,
                });

                if (!isCurrentSession()) {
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

            // ==================================
            // AJOUTER UN FAVORI
            // ==================================

            const knownSong =
                getSongById(songId);

            let song =
                isObject
                    ? normalizeSong(
                        songOrId,
                        knownSong ?? {}
                    )
                    : knownSong;

            // Récupérer les informations manquantes.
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

            if (!isCurrentSession()) {
                return {
                    success: false,
                    message: 'La session a changé.',
                };
            }

            // POST /favorites
            const response = await addFavoriteApi({
                songId,
                token,
                profileId,
            });

            if (!isCurrentSession()) {
                return {
                    success: false,
                    message: 'La session a changé.',
                };
            }

            const addedAt =
                extractFavoriteDate(response) ||
                new Date().toISOString();

            const normalized = normalizeSong({
                ...(song ?? {}),
                id: songId,
            });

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
            if (!isCurrentSession()) {
                return {
                    success: false,
                    message: 'La session a changé.',
                };
            }

            if (isUnauthorizedError(error)) {
                handleSessionExpired?.(token);
            }

            console.warn(
                'Erreur modification favori :',
                error
            );

            return {
                success: false,

                message:
                    error?.message ||
                    'Impossible de modifier le favori.',
            };

        } finally {
            if (
                favoriteOperations.current.get(
                    operationKey
                ) === operation
            ) {
                favoriteOperations.current.delete(
                    operationKey
                );
            }
        }
    };

    // ======================================
    // LISTE DES CHANSONS FAVORITES
    // ======================================

    const favoriteSongs = favoriteIds
        .map((songId) => getSongById(songId))
        .filter(Boolean);

    // ======================================
    // CRÉATION DES PLAYLISTS
    // ======================================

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
            id:
                `local-${Date.now()}-${playlistCounter.current}`,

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

    // ======================================
    // RECHERCHER UNE PLAYLIST
    // ======================================

    const getPlaylistById = (playlistId) => {
        return playlists.find(
            (playlist) =>
                sameId(playlist.id, playlistId)
        );
    };

    // ======================================
    // SUPPRIMER UNE PLAYLIST
    // ======================================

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

    // ======================================
    // MODIFIER UNE PLAYLIST
    // ======================================

    const updatePlaylist = (
        playlistId,
        updates,
        description
    ) => {
        const playlist =
            getPlaylistById(playlistId);

        if (
            libraryKey == null ||
            !playlist
        ) {
            return {
                success: false,
                message: 'Playlist introuvable.',
            };
        }

        // Compatibilité avec les appels utilisant
        // un objet ou un nom et une description.
        const safeUpdates =
            typeof updates === 'string'
                ? {
                    name: updates,
                    description,
                }
                : updates ?? {};

        const cleanName =
            safeUpdates.name !== undefined
                ? String(
                    safeUpdates.name ?? ''
                ).trim()
                : playlist.name;

        const cleanDescription =
            safeUpdates.description !== undefined
                ? String(
                    safeUpdates.description ?? ''
                ).trim()
                : playlist.description;

        if (!cleanName) {
            return {
                success: false,
                message:
                    'Le nom de la playlist est obligatoire.',
            };
        }

        const now = new Date().toISOString();

        const updatedPlaylist = {
            ...playlist,

            name: cleanName,

            description: cleanDescription,

            image:
                safeUpdates.image !== undefined
                    ? safeUpdates.image
                    : playlist.image,

            color:
                safeUpdates.color ??
                playlist.color,

            updatedAt: now,
        };

        updateLibrary((current) => ({
            ...current,

            playlists: current.playlists.map(
                (item) =>
                    sameId(item.id, playlistId)
                        ? {
                            ...item,

                            name:
                                updatedPlaylist.name,

                            description:
                                updatedPlaylist.description,

                            image:
                                updatedPlaylist.image,

                            color:
                                updatedPlaylist.color,

                            updatedAt: now,
                        }
                        : item
            ),
        }));

        return {
            success: true,
            playlist: updatedPlaylist,
        };
    };

    // ======================================
    // AJOUTER UNE CHANSON À UNE PLAYLIST
    // ======================================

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
                message:
                    'Profil ou chanson invalide.',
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
                ? normalizeSong(
                    songOrId,
                    getSongById(songId) ?? {}
                )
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

    // ======================================
    // RETIRER UNE CHANSON D'UNE PLAYLIST
    // ======================================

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

    // ======================================
    // RÉCUPÉRER LES CHANSONS D'UNE PLAYLIST
    // ======================================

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

    // ======================================
    // VÉRIFIER L'APPARTENANCE À UNE PLAYLIST
    // ======================================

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

    // ======================================
    // AJOUTS RÉCENTS
    // ======================================

    const recentAdditions = [];

    // Favoris récemment ajoutés.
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

    // Chansons récemment ajoutées aux playlists.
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

    // Trier du plus récent au plus ancien.
    recentAdditions.sort(
        (first, second) =>
            dateValue(second.addedAt) -
            dateValue(first.addedAt)
    );

    // ======================================
    // PLAYLISTS RÉCENTES
    // ======================================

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

    // ======================================
    // STATISTIQUES
    // ======================================

    const totalFavorites =
        favoriteIds.length;

    const totalPlaylists =
        playlists.length;

    // Une chanson présente dans plusieurs
    // playlists est comptée plusieurs fois.
    const totalSongsInPlaylists =
        playlists.reduce(
            (total, playlist) =>
                total + playlist.songIds.length,
            0
        );

    // Nombre de chansons distinctes
    // présentes dans les playlists.
    const totalUniqueSongs = new Set(
        playlists.flatMap(
            (playlist) =>
                playlist.songIds.map(String)
        )
    ).size;

    // ======================================
    // VALEURS EXPOSÉES PAR LE CONTEXTE
    // ======================================

    return (
        <LibraryContext.Provider
            value={{
                // Catalogue musical
                catalogSongs,
                catalogLoading,
                catalogError,
                catalogLoaded,
                catalogRefreshing,

                // Actualisation du catalogue
                refreshCatalog,

                // Recherche et filtrage
                searchSongs,
                getSongsByCategory,
                getSongsByArtist,

                // Artistes et catégories
                catalogArtists,
                catalogCategories,

                // Informations des chansons
                getSongById,
                registerSong,

                // Favoris
                favoriteIds,
                favoriteSongs,
                isFavorite,
                toggleFavorite,

                // États des favoris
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
// HOOK PERSONNALISÉ
// ==========================================

export function useLibrary() {
    const context = useContext(LibraryContext);

    if (!context) {
        throw new Error(
            'useLibrary doit être utilisé dans LibraryProvider.'
        );
    }

    return context;
}