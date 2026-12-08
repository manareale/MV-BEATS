/*
 * MV Beats - LibraryContext
 *
 * Architecture Offline First.
 *
 * SQLite : source locale des donnees.
 * API REST : catalogue musical et artistes.
 * Sync : operations en attente dans SQLite.
 */

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useMemo,
    useCallback,
    useRef,
} from 'react';

import { useAuth } from './AuthContext';

// Services API
import {
    fetchSongs,
    fetchSongById,
} from '../services/songs.api';

import {
    fetchArtists,
} from '../services/artists.api';

import {
    isUnauthorizedError,
} from '../services/apiClient';

// Repository SQLite
import * as repository from '../db/localRepository';

const LibraryContext = createContext(null);

// ==========================================
// 1. FONCTIONS UTILITAIRES
// ==========================================

function sameId(first, second) {
    return (
        first != null &&
        second != null &&
        String(first) === String(second)
    );
}

function normalizeText(value) {
    return String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function getCategoryKey(category) {
    if (!category) {
        return '';
    }

    const value =
        typeof category === 'object'
            ? category.slug ??
              category.id ??
              category.name
            : category;

    return normalizeText(value);
}

function dateValue(value) {
    if (!value) {
        return 0;
    }

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
}

function getErrorMessage(
    error,
    fallback = 'Une erreur est survenue.'
) {
    return (
        typeof error?.message === 'string' &&
        error.message.trim()
    )
        ? error.message
        : fallback;
}

function validServerId(value) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        return false;
    }

    const id = Number(value);

    return (
        Number.isSafeInteger(id) &&
        id > 0
    );
}

function failure(message) {
    return {
        success: false,
        message,
    };
}

function sessionChanged() {
    return failure(
        'Le profil ou la session a changé.'
    );
}

// ==========================================
// 2. NORMALISATION DES CHANSONS
// ==========================================

function normalizeSong(song) {
    if (
        !song ||
        !validServerId(song.id)
    ) {
        return null;
    }

    const artist =
        (
            typeof song.artist === 'string'
                ? song.artist
                : song.artist?.name
        ) ||
        song.artistName ||
        song.artist_name ||
        'Artiste inconnu';

    const album =
        (
            typeof song.album === 'string'
                ? song.album
                : song.album?.name
        ) ||
        song.albumName ||
        song.album_name ||
        'Album inconnu';

    const coverUri =
        song.coverUri ||
        song.cover_uri ||
        song.cover ||
        song.image ||
        null;

    const duration = Number(song.duration);

    const artistId =
        song.artistId ??
        song.artist_id ??
        null;

    const activeValue =
        song.isActive ??
        song.is_active ??
        true;

    return {
        ...song,

        id: Number(song.id),

        title:
            song.title ||
            'Titre inconnu',

        artist,

        artistName: artist,

        artistId:
            validServerId(artistId)
                ? Number(artistId)
                : null,

        album,

        albumName: album,

        coverUri,

        cover: coverUri,

        image: coverUri,

        audioUrl:
            song.audioUrl ||
            song.audio_url ||
            null,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        category:
            getCategoryKey(song.category) ||
            null,

        categoryId:
            song.categoryId ??
            song.category_id ??
            null,

        externalId:
            song.externalId ??
            song.external_id ??
            null,

        source:
            song.source ||
            'UNKNOWN',

        releaseDate:
            song.releaseDate ??
            song.release_date ??
            null,

        createdAt:
            song.createdAt ??
            song.created_at ??
            null,

        updatedAt:
            song.updatedAt ??
            song.updated_at ??
            null,

        isActive:
            ![
                false,
                0,
                '0',
                'false',
            ].includes(activeValue),
    };
}

function normalizeSongs(rows) {
    if (!Array.isArray(rows)) {
        return [];
    }

    const unique = new Map();

    rows.forEach((row) => {
        const song = normalizeSong(row);

        if (song) {
            unique.set(
                String(song.id),
                song
            );
        }
    });

    return [...unique.values()];
}

// ==========================================
// 3. NORMALISATION DES ARTISTES
// ==========================================

function normalizeArtist(artist) {
    if (
        !artist ||
        !validServerId(artist.id)
    ) {
        return null;
    }

    const image =
        artist.image ||
        artist.imageUri ||
        artist.image_uri ||
        artist.coverUri ||
        null;

    const count =
        artist.songCount ??
        artist.songsCount ??
        artist.song_count ??
        null;

    const songCount =
        count != null &&
        Number.isFinite(Number(count))
            ? Math.max(0, Number(count))
            : null;

    return {
        ...artist,

        id: Number(artist.id),

        artistId: Number(artist.id),

        name:
            artist.name ||
            'Artiste inconnu',

        image,

        imageUri: image,

        coverUri: image,

        externalId:
            artist.externalId ??
            artist.external_id ??
            null,

        website:
            artist.website ??
            null,

        joinDate:
            artist.joinDate ??
            artist.joindate ??
            artist.join_date ??
            null,

        shortUrl:
            artist.shortUrl ??
            artist.shorturl ??
            artist.short_url ??
            null,

        shareUrl:
            artist.shareUrl ??
            artist.shareurl ??
            artist.share_url ??
            null,

        songCount,

        songsCount: songCount,
    };
}

function normalizeArtists(rows) {
    if (!Array.isArray(rows)) {
        return [];
    }

    const unique = new Map();

    rows.forEach((row) => {
        const artist = normalizeArtist(row);

        if (artist) {
            unique.set(
                String(artist.id),
                artist
            );
        }
    });

    return [...unique.values()].sort(
        (first, second) =>
            first.name.localeCompare(
                second.name
            )
    );
}

// ==========================================
// 4. NORMALISATION DES PLAYLISTS
// ==========================================

function normalizePlaylist(row) {
    const songs = normalizeSongs(
        row.songs
    );

    const coverUri =
        row.cover_uri ??
        row.coverUri ??
        null;

    return {
        ...row,

        id: String(row.local_id),

        localId: String(row.local_id),

        serverId:
            row.server_id ??
            null,

        profileId:
            row.profile_id,

        name:
            row.name ||
            'Playlist',

        description:
            row.description ||
            '',

        coverUri,

        image: coverUri,

        color: '#6339B8',

        songs,

        songIds:
            songs.map(
                (song) => song.id
            ),

        songCount: songs.length,

        createdAt:
            row.created_at ??
            null,

        updatedAt:
            row.updated_at ??
            null,

        syncStatus:
            row.sync_status ??
            'PENDING',
    };
}

// ==========================================
// 5. ETATS INITIAUX
// ==========================================

const EMPTY_CATALOG = {
    songs: [],
    artists: [],
    loaded: false,
    loading: false,
    error: null,
    artistsError: null,
};

const EMPTY_LIBRARY = {
    playlists: [],
    favoriteSongs: [],
    favoriteAddedAt: {},
    playlistSongsAddedAt: {},
    pendingOperations: 0,
    loaded: false,
    loading: false,
    error: null,
};

// ==========================================
// 6. PROVIDER PRINCIPAL
// ==========================================

export function LibraryProvider({
    children,
}) {
    const {
        user,
        token,
        profile,
        handleSessionExpired,
    } = useAuth();

    const profileId =
        profile?.id ??
        null;

    const userId =
        user?.id ??
        null;

    const hasSession =
        Boolean(token) &&
        userId != null;

    const hasProfile =
        hasSession &&
        validServerId(profileId);

    // Une nouvelle identite est creee lors
    // d'un changement de session ou de profil.

    const session = useMemo(
        () => ({
            token,
            userId,
            profileId,
            hasSession,
            hasProfile,
        }),
        [
            token,
            userId,
            profileId,
            hasSession,
            hasProfile,
        ]
    );

    const sessionRef = useRef(session);

    useEffect(() => {
        sessionRef.current = session;

        return () => {
            if (
                sessionRef.current === session
            ) {
                sessionRef.current = null;
            }
        };
    }, [session]);

    const isCurrentSession = useCallback(
        (expectedSession) =>
            sessionRef.current ===
            expectedSession,
        []
    );

    // ======================================
    // 7. ETATS REACT
    // ======================================

    const [catalogState, setCatalogState] =
        useState({
            owner: null,
            ...EMPTY_CATALOG,
        });

    const [libraryState, setLibraryState] =
        useState({
            owner: null,
            ...EMPTY_LIBRARY,
        });

    const [registeredSongs, setRegisteredSongs] =
        useState({
            owner: null,
            songs: {},
        });

    // Les donnees d'une ancienne session
    // ne doivent pas etre affichees.

    const catalog =
        catalogState.owner === session
            ? catalogState
            : EMPTY_CATALOG;

    const library =
        libraryState.owner === session
            ? libraryState
            : EMPTY_LIBRARY;

    const extraSongs =
        registeredSongs.owner === session
            ? registeredSongs.songs
            : {};

    const catalogSongs = catalog.songs;

    const catalogLoading =
        catalog.loading;

    const catalogLoaded =
        catalog.loaded;

    const catalogRefreshing =
        catalog.loading &&
        catalog.loaded;

    const catalogError =
        catalog.error;

    const artistsError =
        catalog.artistsError;

    const playlists =
        library.playlists;

    const favoriteSongs =
        library.favoriteSongs;

    const favoriteAddedAt =
        library.favoriteAddedAt;

    const playlistSongsAddedAt =
        library.playlistSongsAddedAt;

    const favoritesLoading =
        library.loading;

    const favoritesError =
        library.error;

    const libraryLoading =
        library.loading;

    const libraryLoaded =
        library.loaded;

    const libraryError =
        library.error;

    const pendingOperations =
        library.pendingOperations;

    // ======================================
    // 8. PROTECTION DES OPERATIONS
    // ======================================

    const catalogRequestRef =
        useRef(null);

    const libraryRequestRef =
        useRef(0);

    const mutationQueueRef =
        useRef(Promise.resolve());

    const favoriteOperations =
        useRef(new Map());

    // ======================================
    // 9. GESTION DES ERREURS API
    // ======================================

    const handleApiError = useCallback(
        (error, expectedSession) => {
            if (
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return;
            }

            if (
                isUnauthorizedError(error)
            ) {
                handleSessionExpired?.(
                    expectedSession.token
                );
            }
        },
        [
            handleSessionExpired,
            isCurrentSession,
        ]
    );

    // ======================================
    // 10. CHARGER LE CATALOGUE LOCAL
    // ======================================

    const loadLocalCatalog = useCallback(
        async (
            expectedSession = session
        ) => {
            const [songs, artists] =
                await Promise.all([
                    repository.listerChansons(),

                    repository.listerArtistes(),
                ]);

            if (
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return false;
            }

            setCatalogState((current) => ({
                ...(
                    current.owner ===
                    expectedSession
                        ? current
                        : EMPTY_CATALOG
                ),

                owner: expectedSession,

                songs:
                    normalizeSongs(songs),

                artists:
                    normalizeArtists(artists),

                loaded: true,
            }));

            return true;
        },
        [
            session,
            isCurrentSession,
        ]
    );

    // ======================================
    // 11. ACTUALISER LE CATALOGUE
    // ======================================

    const refreshCatalog = useCallback(
        async () => {
            const expectedSession = session;

            if (
                !expectedSession.hasSession ||
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return false;
            }

            // Eviter deux actualisations
            // simultanees pour la meme session.

            const existing =
                catalogRequestRef.current;

            if (
                existing?.session ===
                expectedSession
            ) {
                return existing.promise;
            }

            const request = {
                session: expectedSession,
                promise: null,
            };

            catalogRequestRef.current =
                request;

            request.promise = (async () => {
                setCatalogState((current) => ({
                    ...(
                        current.owner ===
                        expectedSession
                            ? current
                            : EMPTY_CATALOG
                    ),

                    owner: expectedSession,

                    loading: true,

                    error: null,

                    artistsError: null,
                }));

                try {
                    // Charger d'abord SQLite.

                    await loadLocalCatalog(
                        expectedSession
                    );

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        return false;
                    }

                    // Recuperer les donnees
                    // distantes en parallele.

                    const [
                        songsResult,
                        artistsResult,
                    ] = await Promise.allSettled([
                        fetchSongs({
                            token:
                                expectedSession.token,
                        }),

                        fetchArtists(),
                    ]);

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        return false;
                    }

                    let songsError = null;

                    let nextArtistsError = null;

                    // Enregistrer les chansons.

                    if (
                        songsResult.status ===
                        'fulfilled'
                    ) {
                        try {
                            await repository
                                .enregistrerChansons(
                                    songsResult.value,
                                    {
                                        catalogueComplet:
                                            true,
                                    }
                                );
                        } catch (error) {
                            songsError = error;
                        }
                    } else {
                        songsError =
                            songsResult.reason;
                    }

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        return false;
                    }

                    // Enregistrer les artistes.

                    if (
                        artistsResult.status ===
                        'fulfilled'
                    ) {
                        try {
                            await repository
                                .enregistrerArtistes(
                                    artistsResult.value
                                );
                        } catch (error) {
                            nextArtistsError =
                                error;
                        }
                    } else {
                        nextArtistsError =
                            artistsResult.reason;
                    }

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        return false;
                    }

                    // Relire les donnees locales
                    // apres les mises a jour.

                    await loadLocalCatalog(
                        expectedSession
                    );

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        return false;
                    }

                    setCatalogState((current) => ({
                        ...current,

                        owner: expectedSession,

                        error:
                            songsError
                                ? getErrorMessage(
                                    songsError
                                )
                                : null,

                        artistsError:
                            nextArtistsError
                                ? getErrorMessage(
                                    nextArtistsError
                                )
                                : null,
                    }));

                    if (songsError) {
                        handleApiError(
                            songsError,
                            expectedSession
                        );
                    }

                    return !songsError;

                } catch (error) {
                    if (
                        isCurrentSession(
                            expectedSession
                        )
                    ) {
                        setCatalogState(
                            (current) => ({
                                ...current,

                                owner:
                                    expectedSession,

                                error:
                                    getErrorMessage(
                                        error,
                                        'Impossible de charger le catalogue.'
                                    ),
                            })
                        );

                        handleApiError(
                            error,
                            expectedSession
                        );
                    }

                    return false;

                } finally {
                    if (
                        catalogRequestRef.current ===
                        request
                    ) {
                        catalogRequestRef.current =
                            null;
                    }

                    if (
                        isCurrentSession(
                            expectedSession
                        )
                    ) {
                        setCatalogState(
                            (current) => ({
                                ...current,

                                owner:
                                    expectedSession,

                                loading: false,
                            })
                        );
                    }
                }
            })();

            return request.promise;
        },
        [
            session,
            loadLocalCatalog,
            isCurrentSession,
            handleApiError,
        ]
    );

    // ======================================
    // 12. CHARGER LA BIBLIOTHEQUE SQLITE
    // ======================================

    const loadLocalLibrary = useCallback(
        async (
            expectedSession = session,
            { silent = false } = {}
        ) => {
            if (
                !expectedSession.hasProfile ||
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return false;
            }

            const requestId =
                ++libraryRequestRef.current;

            const activeProfileId =
                expectedSession.profileId;

            const canUpdate = () =>
                isCurrentSession(
                    expectedSession
                ) &&
                requestId ===
                    libraryRequestRef.current;

            setLibraryState((current) => ({
                ...(
                    current.owner ===
                    expectedSession
                        ? current
                        : EMPTY_LIBRARY
                ),

                owner: expectedSession,

                loading:
                    !silent ||
                    current.owner !==
                        expectedSession,

                error: null,
            }));

            try {
                const [
                    playlistRows,
                    favoriteRows,
                    pendingCount,
                ] = await Promise.all([
                    repository
                        .listerPlaylistsCompletes(
                            activeProfileId
                        ),

                    repository
                        .listerFavoris(
                            activeProfileId
                        ),

                    repository
                        .compterOperationsEnAttente(
                            activeProfileId
                        ),
                ]);

                if (!canUpdate()) {
                    return false;
                }

                const nextPlaylists =
                    playlistRows.map(
                        normalizePlaylist
                    );

                const nextFavoriteSongs =
                    normalizeSongs(
                        favoriteRows
                    );

                // Dates des favoris.

                const nextFavoriteAddedAt = {};

                favoriteRows.forEach((row) => {
                    if (
                        row.favorite_added_at
                    ) {
                        nextFavoriteAddedAt[
                            String(row.id)
                        ] =
                            row.favorite_added_at;
                    }
                });

                // Dates des chansons
                // ajoutees aux playlists.

                const nextPlaylistSongsAddedAt =
                    {};

                nextPlaylists.forEach(
                    (playlist) => {
                        const dates = {};

                        playlist.songs.forEach(
                            (song) => {
                                if (
                                    song.playlist_added_at
                                ) {
                                    dates[
                                        String(song.id)
                                    ] =
                                        song.playlist_added_at;
                                }
                            }
                        );

                        nextPlaylistSongsAddedAt[
                            String(playlist.id)
                        ] = dates;
                    }
                );

                setLibraryState({
                    owner: expectedSession,

                    playlists:
                        nextPlaylists,

                    favoriteSongs:
                        nextFavoriteSongs,

                    favoriteAddedAt:
                        nextFavoriteAddedAt,

                    playlistSongsAddedAt:
                        nextPlaylistSongsAddedAt,

                    pendingOperations:
                        Number(pendingCount) || 0,

                    loaded: true,

                    loading: false,

                    error: null,
                });

                return true;

            } catch (error) {
                if (canUpdate()) {
                    setLibraryState(
                        (current) => ({
                            ...current,

                            owner:
                                expectedSession,

                            loading: false,

                            error:
                                getErrorMessage(
                                    error,
                                    'Impossible de charger la bibliothèque locale.'
                                ),
                        })
                    );
                }

                return false;
            }
        },
        [
            session,
            isCurrentSession,
        ]
    );

    // Compatibilite avec les ecrans existants.

    const refreshFavorites = useCallback(
        () => loadLocalLibrary(session),
        [
            loadLocalLibrary,
            session,
        ]
    );

    const refreshLibrary =
        refreshFavorites;

    const refreshPlaylists =
        refreshFavorites;

    // ======================================
    // 13. INITIALISATION AUTOMATIQUE
    // ======================================

    useEffect(() => {
        if (!session.hasSession) {
            setCatalogState({
                owner: session,
                ...EMPTY_CATALOG,
            });

            setRegisteredSongs({
                owner: session,
                songs: {},
            });

            return;
        }

        void refreshCatalog();

    }, [
        session,
        refreshCatalog,
    ]);

    useEffect(() => {
        if (!session.hasProfile) {
            libraryRequestRef.current += 1;

            setLibraryState({
                owner: session,
                ...EMPTY_LIBRARY,
            });

            return;
        }

        void loadLocalLibrary(session);

    }, [
        session,
        loadLocalLibrary,
    ]);

    // ======================================
    // 14. INDEX DES CHANSONS CONNUES
    // ======================================

    const knownSongsById = useMemo(() => {
        const index = {};

        const addSong = (song) => {
            const normalized =
                normalizeSong(song);

            if (normalized) {
                index[
                    String(normalized.id)
                ] = normalized;
            }
        };

        favoriteSongs.forEach(addSong);

        playlists.forEach((playlist) => {
            playlist.songs.forEach(
                addSong
            );
        });

        Object.values(extraSongs)
            .forEach(addSong);

        // Priorite au catalogue actualise.

        catalogSongs.forEach(addSong);

        return index;

    }, [
        favoriteSongs,
        playlists,
        extraSongs,
        catalogSongs,
    ]);

    // ======================================
    // 15. RECHERCHER UNE CHANSON PAR ID
    // ======================================

    const getSongById = useCallback(
        (songId) => {
            if (songId == null) {
                return null;
            }

            return (
                knownSongsById[
                    String(songId)
                ] ??
                null
            );
        },
        [knownSongsById]
    );

    // ======================================
    // 16. ENREGISTRER UNE CHANSON CONNUE
    // ======================================

    const registerSong = useCallback(
        async (song) => {
            const expectedSession = session;

            if (
                !expectedSession.hasSession ||
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return null;
            }

            const normalized =
                normalizeSong(song);

            if (!normalized) {
                return null;
            }

            try {
                const existing =
                    await repository
                        .chercherChanson(
                            normalized.id
                        );

                if (!existing) {
                    await repository
                        .enregistrerChanson(
                            normalized
                        );
                }

                const saved =
                    await repository
                        .chercherChanson(
                            normalized.id
                        );

                if (
                    !isCurrentSession(
                        expectedSession
                    )
                ) {
                    return null;
                }

                const result =
                    normalizeSong(saved);

                if (!result) {
                    return null;
                }

                setRegisteredSongs(
                    (current) => ({
                        owner:
                            expectedSession,

                        songs: {
                            ...(
                                current.owner ===
                                expectedSession
                                    ? current.songs
                                    : {}
                            ),

                            [String(result.id)]:
                                result,
                        },
                    })
                );

                return result;

            } catch (error) {
                console.warn(
                    '[Library] Enregistrement chanson :',
                    error
                );

                return null;
            }
        },
        [
            session,
            isCurrentSession,
        ]
    );

    // ======================================
    // 17. RESOUDRE UNE CHANSON
    // ======================================

    const resolveSong = useCallback(
        async (
            songOrId,
            expectedSession
        ) => {
            if (
                !isCurrentSession(
                    expectedSession
                )
            ) {
                throw new Error(
                    'La session a changé.'
                );
            }

            const providedSong =
                typeof songOrId === 'object'
                    ? songOrId
                    : null;

            const songId =
                providedSong?.id ??
                songOrId;

            if (!validServerId(songId)) {
                throw new Error(
                    'Identifiant de chanson invalide.'
                );
            }

            // Priorite a SQLite.

            const localSong =
                await repository
                    .chercherChanson(songId);

            if (localSong) {
                return normalizeSong(
                    localSong
                );
            }

            // Utiliser une chanson connue
            // si elle est deja disponible.

            const knownSong =
                getSongById(songId) ||
                normalizeSong(providedSong);

            if (knownSong) {
                return knownSong;
            }

            // Dernier recours : backend.

            const remoteSong =
                await fetchSongById(
                    songId,
                    {
                        token:
                            expectedSession.token,
                    }
                );

            if (
                !isCurrentSession(
                    expectedSession
                )
            ) {
                throw new Error(
                    'La session a changé.'
                );
            }

            if (!remoteSong) {
                throw new Error(
                    'Chanson introuvable.'
                );
            }

            return normalizeSong(
                remoteSong
            );
        },
        [
            getSongById,
            isCurrentSession,
        ]
    );

    // ======================================
    // 18. SERIALISER LES MODIFICATIONS
    // ======================================

    const executeMutation = useCallback(
        (
            expectedSession,
            callback
        ) => {
            if (
                !expectedSession.hasProfile ||
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return Promise.resolve(
                    failure(
                        'Aucun profil actif.'
                    )
                );
            }

            const operation =
                mutationQueueRef.current.then(
                    async () => {
                        if (
                            !isCurrentSession(
                                expectedSession
                            )
                        ) {
                            return sessionChanged();
                        }

                        try {
                            const result =
                                await callback();

                            if (
                                !isCurrentSession(
                                    expectedSession
                                )
                            ) {
                                return sessionChanged();
                            }

                            // La modification est
                            // deja enregistree dans
                            // SQLite a ce stade.

                            const refreshed =
                                await loadLocalLibrary(
                                    expectedSession,
                                    {
                                        silent: true,
                                    }
                                );

                            if (
                                !isCurrentSession(
                                    expectedSession
                                )
                            ) {
                                return sessionChanged();
                            }

                            return {
                                success: true,

                                ...result,

                                refreshed,

                                warning:
                                    refreshed
                                        ? null
                                        : 'Modification enregistrée. Actualisez la bibliothèque.',
                            };

                        } catch (error) {
                            handleApiError(
                                error,
                                expectedSession
                            );

                            return failure(
                                getErrorMessage(
                                    error
                                )
                            );
                        }
                    }
                );

            mutationQueueRef.current =
                operation.catch(
                    () => undefined
                );

            return operation;
        },
        [
            isCurrentSession,
            loadLocalLibrary,
            handleApiError,
        ]
    );

    // ======================================
    // 19. FAVORIS
    // ======================================

    const favoriteIds = useMemo(
        () =>
            favoriteSongs.map(
                (song) => song.id
            ),
        [favoriteSongs]
    );

    const favoriteIdSet = useMemo(
        () =>
            new Set(
                favoriteIds.map(String)
            ),
        [favoriteIds]
    );

    const isFavorite = useCallback(
        (songId) => {
            const id =
                typeof songId === 'object'
                    ? songId?.id
                    : songId;

            return (
                id != null &&
                favoriteIdSet.has(
                    String(id)
                )
            );
        },
        [favoriteIdSet]
    );

    // ======================================
    // 20. AJOUTER OU RETIRER UN FAVORI
    // ======================================

    const toggleFavorite = useCallback(
        async (songOrId) => {
            const expectedSession = session;

            const songId =
                typeof songOrId === 'object'
                    ? songOrId?.id
                    : songOrId;

            if (!validServerId(songId)) {
                return failure(
                    'Chanson invalide.'
                );
            }

            if (
                !expectedSession.hasProfile ||
                !isCurrentSession(
                    expectedSession
                )
            ) {
                return failure(
                    'Aucun profil actif.'
                );
            }

            const operationKey =
                `${expectedSession.userId}:` +
                `${expectedSession.profileId}:` +
                `${songId}`;

            const existing =
                favoriteOperations.current.get(
                    operationKey
                );

            if (
                existing?.session ===
                expectedSession
            ) {
                return failure(
                    'Une modification est déjà en cours.'
                );
            }

            const operation = {
                session: expectedSession,
            };

            favoriteOperations.current.set(
                operationKey,
                operation
            );

            try {
                return await executeMutation(
                    expectedSession,

                    async () => {
                        const activeProfileId =
                            expectedSession.profileId;

                        // Lire l'etat reel dans
                        // SQLite, pas seulement React.

                        const alreadyFavorite =
                            await repository.estFavori(
                                activeProfileId,
                                songId
                            );

                        if (
                            !isCurrentSession(
                                expectedSession
                            )
                        ) {
                            throw new Error(
                                'La session a changé.'
                            );
                        }

                        if (alreadyFavorite) {
                            await repository
                                .retirerFavori(
                                    activeProfileId,
                                    songId
                                );

                            return {
                                isFavorite: false,
                            };
                        }

                        const song =
                            await resolveSong(
                                songOrId,
                                expectedSession
                            );

                        if (
                            !song ||
                            !song.isActive
                        ) {
                            throw new Error(
                                'Cette chanson est indisponible.'
                            );
                        }

                        if (
                            !isCurrentSession(
                                expectedSession
                            )
                        ) {
                            throw new Error(
                                'La session a changé.'
                            );
                        }

                        await repository
                            .ajouterFavori(
                                activeProfileId,
                                song
                            );

                        return {
                            isFavorite: true,
                        };
                    }
                );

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
        },
        [
            session,
            executeMutation,
            resolveSong,
            isCurrentSession,
        ]
    );

    // ======================================
    // 21. CREER UNE PLAYLIST
    // ======================================

    const createPlaylist = useCallback(
        async (
            name,
            description = '',
            coverUri = null
        ) => {
            const cleanName =
                String(name ?? '').trim();

            const cleanDescription =
                String(
                    description ?? ''
                ).trim();

            if (!cleanName) {
                return failure(
                    'Le nom de la playlist est obligatoire.'
                );
            }

            const expectedSession = session;

            return executeMutation(
                expectedSession,

                async () => {
                    const localId =
                        await repository
                            .creerPlaylist(
                                expectedSession.profileId,
                                cleanName,
                                cleanDescription,
                                coverUri
                            );

                    const row =
                        await repository
                            .chercherPlaylist(
                                expectedSession.profileId,
                                localId
                            );

                    const playlist = row
                        ? normalizePlaylist({
                            ...row,
                            songs: [],
                        })
                        : {
                            id: localId,

                            localId,

                            serverId: null,

                            name: cleanName,

                            description:
                                cleanDescription,

                            image: coverUri,

                            coverUri,

                            color: '#6339B8',

                            songs: [],

                            songIds: [],

                            songCount: 0,

                            syncStatus:
                                'PENDING',
                        };

                    return {
                        playlist,

                        playlistId:
                            localId,
                    };
                }
            );
        },
        [
            session,
            executeMutation,
        ]
    );

    // ======================================
    // 22. RECHERCHER UNE PLAYLIST
    // ======================================

    const getPlaylistById = useCallback(
        (playlistId) =>
            playlists.find(
                (playlist) =>
                    sameId(
                        playlist.id,
                        playlistId
                    )
            ),
        [playlists]
    );

    // ======================================
    // 23. MODIFIER UNE PLAYLIST
    // ======================================

    const updatePlaylist = useCallback(
        async (
            playlistId,
            nameOrUpdates,
            description = undefined,
            coverUri = undefined
        ) => {
            const expectedSession = session;

            // Supporter les deux signatures :
            //
            // updatePlaylist(id, name, description)
            //
            // updatePlaylist(id, { name, description })

            const updates =
                nameOrUpdates &&
                typeof nameOrUpdates === 'object'
                    ? nameOrUpdates
                    : {
                        name: nameOrUpdates,
                        description,
                        coverUri,
                    };

            return executeMutation(
                expectedSession,

                async () => {
                    const current =
                        await repository
                            .chercherPlaylist(
                                expectedSession.profileId,
                                playlistId
                            );

                    if (!current) {
                        throw new Error(
                            'Playlist introuvable.'
                        );
                    }

                    const nextName =
                        String(
                            updates.name ??
                            current.name
                        ).trim();

                    if (!nextName) {
                        throw new Error(
                            'Le nom est obligatoire.'
                        );
                    }

                    const nextDescription =
                        updates.description ===
                        undefined
                            ? undefined
                            : String(
                                updates.description ??
                                ''
                            ).trim();

                    const nextCover =
                        updates.coverUri !==
                        undefined
                            ? updates.coverUri
                            : updates.image;

                    await repository
                        .modifierPlaylist(
                            expectedSession.profileId,
                            playlistId,
                            nextName,
                            nextDescription,
                            nextCover
                        );

                    return {
                        playlistId:
                            String(playlistId),
                    };
                }
            );
        },
        [
            session,
            executeMutation,
        ]
    );

    // ======================================
    // 24. SUPPRIMER UNE PLAYLIST
    // ======================================

    const deletePlaylist = useCallback(
        async (playlistId) => {
            const expectedSession = session;

            return executeMutation(
                expectedSession,

                async () => {
                    await repository
                        .supprimerPlaylist(
                            expectedSession.profileId,
                            playlistId
                        );

                    return {
                        playlistId:
                            String(playlistId),
                    };
                }
            );
        },
        [
            session,
            executeMutation,
        ]
    );

    // ======================================
    // 25. AJOUTER UNE CHANSON
    // ======================================

    const addSongToPlaylist = useCallback(
        async (
            playlistId,
            songOrId
        ) => {
            const expectedSession = session;

            return executeMutation(
                expectedSession,

                async () => {
                    const song =
                        await resolveSong(
                            songOrId,
                            expectedSession
                        );

                    if (
                        !song ||
                        !song.isActive
                    ) {
                        throw new Error(
                            'Cette chanson est indisponible.'
                        );
                    }

                    if (
                        !isCurrentSession(
                            expectedSession
                        )
                    ) {
                        throw new Error(
                            'La session a changé.'
                        );
                    }

                    await repository
                        .ajouterChansonPlaylist(
                            expectedSession.profileId,
                            playlistId,
                            song
                        );

                    return {
                        playlistId:
                            String(playlistId),

                        songId: song.id,
                    };
                }
            );
        },
        [
            session,
            executeMutation,
            resolveSong,
            isCurrentSession,
        ]
    );

    // ======================================
    // 26. RETIRER UNE CHANSON
    // ======================================

    const removeSongFromPlaylist =
        useCallback(
            async (
                playlistId,
                songOrId
            ) => {
                const expectedSession = session;

                const songId =
                    typeof songOrId === 'object'
                        ? songOrId?.id
                        : songOrId;

                if (!validServerId(songId)) {
                    return failure(
                        'Chanson invalide.'
                    );
                }

                return executeMutation(
                    expectedSession,

                    async () => {
                        await repository
                            .retirerChansonPlaylist(
                                expectedSession.profileId,
                                playlistId,
                                songId
                            );

                        return {
                            playlistId:
                                String(playlistId),

                            songId:
                                Number(songId),
                        };
                    }
                );
            },
            [
                session,
                executeMutation,
            ]
        );

    // ======================================
    // 27. CONSULTER UNE PLAYLIST
    // ======================================

    const getPlaylistSongs = useCallback(
        (playlistId) => {
            const playlist =
                getPlaylistById(
                    playlistId
                );

            if (!playlist) {
                return [];
            }

            return playlist.songs.map(
                (song) =>
                    getSongById(song.id) ||
                    song
            );
        },
        [
            getPlaylistById,
            getSongById,
        ]
    );

    const isSongInPlaylist = useCallback(
        (
            playlistId,
            songOrId
        ) => {
            const songId =
                typeof songOrId === 'object'
                    ? songOrId?.id
                    : songOrId;

            const playlist =
                getPlaylistById(
                    playlistId
                );

            return (
                playlist?.songIds.some(
                    (id) =>
                        sameId(id, songId)
                ) ??
                false
            );
        },
        [getPlaylistById]
    );

    // ======================================
    // 28. RECHERCHE MUSICALE LOCALE
    // ======================================

    const searchSongs = useCallback(
        (query = '') => {
            const search =
                normalizeText(query);

            if (!search) {
                return catalogSongs;
            }

            return catalogSongs.filter(
                (song) =>
                    normalizeText(
                        song.title
                    ).includes(search) ||

                    normalizeText(
                        song.artist
                    ).includes(search) ||

                    normalizeText(
                        song.album
                    ).includes(search)
            );
        },
        [catalogSongs]
    );

    // ======================================
    // 29. FILTRER PAR CATEGORIE
    // ======================================

    const getSongsByCategory = useCallback(
        (category) => {
            const key =
                getCategoryKey(category);

            if (
                !key ||
                key === 'all' ||
                key === 'toutes'
            ) {
                return catalogSongs;
            }

            return catalogSongs.filter(
                (song) =>
                    getCategoryKey(
                        song.category
                    ) === key
            );
        },
        [catalogSongs]
    );

    const catalogCategories = useMemo(
        () =>
            [
                ...new Set(
                    catalogSongs
                        .map(
                            (song) =>
                                getCategoryKey(
                                    song.category
                                )
                        )
                        .filter(Boolean)
                ),
            ].sort(),
        [catalogSongs]
    );

    // ======================================
    // 30. ARTISTES DU CATALOGUE
    // ======================================

    const catalogArtists = useMemo(() => {
        const artists = new Map();

        // Artistes reels du backend.

        catalog.artists.forEach(
            (artist) => {
                artists.set(
                    String(artist.id),
                    {
                        ...artist,
                        songCount: 0,
                        songsCount: 0,
                    }
                );
            }
        );

        // Completer avec les artistes
        // presents dans le catalogue local.

        catalogSongs.forEach((song) => {
            if (
                !validServerId(
                    song.artistId
                )
            ) {
                return;
            }

            const key =
                String(song.artistId);

            const current =
                artists.get(key);

            if (current) {
                current.songCount += 1;

                current.songsCount =
                    current.songCount;

                if (!current.image) {
                    current.image =
                        song.coverUri;

                    current.imageUri =
                        song.coverUri;

                    current.coverUri =
                        song.coverUri;
                }

                return;
            }

            artists.set(key, {
                id: Number(song.artistId),

                artistId:
                    Number(song.artistId),

                name: song.artist,

                image: song.coverUri,

                imageUri: song.coverUri,

                coverUri: song.coverUri,

                songCount: 1,

                songsCount: 1,
            });
        });

        return [...artists.values()].sort(
            (first, second) =>
                first.name.localeCompare(
                    second.name
                )
        );

    }, [
        catalog.artists,
        catalogSongs,
    ]);

    // ======================================
    // 31. CHANSONS D'UN ARTISTE
    // ======================================

    const getSongsByArtist = useCallback(
        (artistOrId) => {
            const rawId =
                typeof artistOrId === 'object'
                    ? artistOrId?.artistId ??
                      artistOrId?.id
                    : artistOrId;

            const artistId =
                String(rawId ?? '')
                    .replace(/^artist-/, '');

            const artistName =
                typeof artistOrId === 'object'
                    ? artistOrId?.name
                    : null;

            if (!artistId && !artistName) {
                return [];
            }

            return catalogSongs.filter(
                (song) => {
                    if (
                        validServerId(artistId)
                    ) {
                        return sameId(
                            song.artistId,
                            artistId
                        );
                    }

                    return (
                        normalizeText(
                            song.artist
                        ) ===
                        normalizeText(
                            artistName ||
                            artistId
                        )
                    );
                }
            );
        },
        [catalogSongs]
    );

    const getArtistById = useCallback(
        (artistId) =>
            catalogArtists.find(
                (artist) =>
                    sameId(
                        artist.id,
                        artistId
                    )
            ) ?? null,
        [catalogArtists]
    );

    // ======================================
    // 32. AJOUTS RECENTS
    // ======================================

    const recentAdditions = useMemo(() => {
        const additions = [];

        favoriteSongs.forEach((song) => {
            const addedAt =
                favoriteAddedAt[
                    String(song.id)
                ];

            if (!addedAt) {
                return;
            }

            additions.push({
                id:
                    `favorite-${song.id}`,

                song:
                    getSongById(song.id) ||
                    song,

                type: 'favorite',

                addedAt,

                label:
                    'Ajoutée aux favoris',
            });
        });

        playlists.forEach((playlist) => {
            playlist.songs.forEach(
                (song) => {
                    const addedAt =
                        playlistSongsAddedAt[
                            String(playlist.id)
                        ]?.[
                            String(song.id)
                        ];

                    if (!addedAt) {
                        return;
                    }

                    additions.push({
                        id:
                            `playlist-${playlist.id}-${song.id}`,

                        song:
                            getSongById(song.id) ||
                            song,

                        type: 'playlist',

                        playlistId:
                            playlist.id,

                        playlistName:
                            playlist.name,

                        addedAt,

                        label:
                            `Ajoutée à ${playlist.name}`,
                    });
                }
            );
        });

        return additions.sort(
            (first, second) =>
                dateValue(second.addedAt) -
                dateValue(first.addedAt)
        );

    }, [
        favoriteSongs,
        favoriteAddedAt,
        playlists,
        playlistSongsAddedAt,
        getSongById,
    ]);

    // ======================================
    // 33. PLAYLISTS RECENTES
    // ======================================

    const recentPlaylists = useMemo(
        () =>
            [...playlists].sort(
                (first, second) =>
                    dateValue(
                        second.updatedAt ||
                        second.createdAt
                    ) -
                    dateValue(
                        first.updatedAt ||
                        first.createdAt
                    )
            ),
        [playlists]
    );

    // ======================================
    // 34. STATISTIQUES
    // ======================================

    const totalFavorites =
        favoriteIds.length;

    const totalPlaylists =
        playlists.length;

    const totalSongsInPlaylists =
        useMemo(
            () =>
                playlists.reduce(
                    (total, playlist) =>
                        total +
                        playlist.songIds.length,
                    0
                ),
            [playlists]
        );

    const totalUniqueSongs =
        useMemo(
            () =>
                new Set(
                    playlists.flatMap(
                        (playlist) =>
                            playlist.songIds.map(
                                String
                            )
                    )
                ).size,
            [playlists]
        );

    const totalCatalogSongs =
        catalogSongs.length;

    const totalArtists =
        catalogArtists.length;

    const hasPendingSync =
        pendingOperations > 0;

    // ======================================
    // 35. VALEUR DU CONTEXTE
    // ======================================

    const value = {
        // Catalogue musical

        catalogSongs,
        catalogLoading,
        catalogLoaded,
        catalogRefreshing,
        catalogError,

        refreshCatalog,

        catalogCategories,

        searchSongs,
        getSongsByCategory,

        getSongById,
        registerSong,

        // Artistes

        catalogArtists,
        artistsError,

        getArtistById,
        getSongsByArtist,

        // Bibliotheque locale

        libraryLoading,
        libraryLoaded,
        libraryError,

        refreshLibrary,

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

        playlistsLoading:
            libraryLoading,

        playlistsError:
            libraryError,

        refreshPlaylists,

        createPlaylist,
        updatePlaylist,
        deletePlaylist,
        getPlaylistById,

        // Chansons des playlists

        addSongToPlaylist,
        removeSongFromPlaylist,

        getPlaylistSongs,
        isSongInPlaylist,

        // Dates d'ajout

        favoriteAddedAt,
        playlistSongsAddedAt,

        // Activite recente

        recentAdditions,
        recentPlaylists,

        // Statistiques

        totalFavorites,
        totalPlaylists,
        totalSongsInPlaylists,
        totalUniqueSongs,

        totalCatalogSongs,
        totalArtists,

        // Preparation synchronisation

        pendingOperations,
        hasPendingSync,
    };

    return (
        <LibraryContext.Provider
            value={value}
        >
            {children}
        </LibraryContext.Provider>
    );
}

// ==========================================
// 36. HOOK PERSONNALISE
// ==========================================

export function useLibrary() {
    const context =
        useContext(LibraryContext);

    if (!context) {
        throw new Error(
            'useLibrary doit être utilisé dans LibraryProvider.'
        );
    }

    return context;
}