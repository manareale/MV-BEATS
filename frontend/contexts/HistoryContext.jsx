import {
    createContext,
    useContext,
    useState,
    useRef,
    useEffect,
    useMemo,
} from 'react';

// Contextes
import { useAuth } from './AuthContext';
import { useLibrary } from './LibraryContext';

// ==========================================
// CRÉATION DU CONTEXTE
// ==========================================

const HistoryContext = createContext(null);

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Comparer les identifiants numériques et textuels
const sameId = (firstId, secondId) => {
    return (
        firstId != null &&
        secondId != null &&
        String(firstId) === String(secondId)
    );
};

// Normaliser les informations d'une chanson
const normalizeSong = (song) => {
    if (!song || song.id == null) {
        return null;
    }

    const coverUri = [
        song.coverUri,
        song.cover_uri,
        song.cover,
        song.coverUrl,
        song.cover_url,
        song.image,
        song.imageUri,
        song.image_uri,
        song.image_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;

    const artist =
        song.artist?.name ||
        song.artistName ||
        song.artist_name ||
        (
            typeof song.artist === 'string'
                ? song.artist
                : 'Artiste inconnu'
        );

    const audioUrl = [
        song.audioUrl,
        song.audio_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;

    const duration = Number(song.duration);

    return {
        ...song,

        id: song.id,

        title: song.title || 'Titre inconnu',

        artist,

        artistId:
            song.artistId ??
            song.artist_id ??
            null,

        coverUri,

        image: coverUri,

        audioUrl,

        duration:
            Number.isFinite(duration)
                ? Math.max(0, duration)
                : 0,

        category: song.category ?? null,

        externalId:
            song.externalId ??
            song.external_id ??
            null,

        source: song.source || 'JAMENDO',
    };
};

// ==========================================
// PROVIDER DE L'HISTORIQUE
// ==========================================

export function HistoryProvider({ children }) {

    // Utilisateur et profil actifs
    const {
        user,
        profile,
        isAuthenticated,
    } = useAuth();

    // Catalogue musical réel
    const {
        getSongById,
    } = useLibrary();

    const userId = user?.id;

    const profileId = profile?.id;

    // Séparer les historiques par utilisateur et profil
    const historyKey =
        isAuthenticated &&
        userId != null &&
        profileId != null
            ? `${userId}:${profileId}`
            : null;

    // ==========================================
    // ÉTATS
    // ==========================================

    const [histories, setHistories] = useState({});

    // Générer des identifiants uniques
    const entryCounter = useRef(0);

    // Historique du profil actuellement sélectionné
    const history =
        historyKey == null
            ? []
            : histories[historyKey] ?? [];

    // ==========================================
    // DÉCONNEXION
    // ==========================================

    useEffect(() => {
        if (!isAuthenticated) {

            // Ne pas conserver les données
            // d'un utilisateur déconnecté en mémoire
            setHistories({});

            entryCounter.current = 0;
        }
    }, [isAuthenticated]);

    // ==========================================
    // MODIFICATION DE L'HISTORIQUE
    // ==========================================

    const updateHistory = (updater) => {

        if (historyKey == null) {
            return;
        }

        setHistories((previous) => {

            const currentHistory =
                previous[historyKey] ?? [];

            return {
                ...previous,

                [historyKey]: updater(
                    currentHistory
                ),
            };
        });
    };

    // ==========================================
    // AJOUT D'UNE ÉCOUTE
    // ==========================================

    const addToHistory = (songOrId) => {

        if (
            historyKey == null ||
            songOrId == null
        ) {
            return {
                success: false,
                message: 'Aucun profil ou chanson valide.',
            };
        }

        // Accepter un objet chanson ou un identifiant
        const isSongObject =
            typeof songOrId === 'object';

        const songId = isSongObject
            ? songOrId.id
            : songOrId;

        if (songId == null) {
            return {
                success: false,
                message: 'Identifiant de chanson invalide.',
            };
        }

        // Récupérer les informations du catalogue
        const catalogSong = getSongById(songId);

        // Utiliser les informations de lecture
        // lorsqu'elles sont directement disponibles
        const rawSong = isSongObject
            ? {
                ...(catalogSong ?? {}),
                ...songOrId,
            }
            : catalogSong;

        const song = normalizeSong(rawSong);

        if (!song) {
            return {
                success: false,
                message: 'Chanson introuvable.',
            };
        }

        entryCounter.current += 1;

        // Créer une nouvelle entrée indépendante
        const newEntry = {
            id: `${Date.now()}-${entryCounter.current}`,

            profileId,

            songId: song.id,

            // Conserver les métadonnées de la chanson
            song: { ...song },

            listenedAt: new Date().toISOString(),
        };

        updateHistory((currentHistory) => [
            newEntry,
            ...currentHistory,
        ]);

        return {
            success: true,
            entry: newEntry,
        };
    };

    // ==========================================
    // HISTORIQUE TRIÉ
    // ==========================================

    const sortedHistory = useMemo(() => {

        return [...history].sort(
            (a, b) =>
                new Date(b.listenedAt).getTime() -
                new Date(a.listenedAt).getTime()
        );

    }, [history]);

    // ==========================================
    // INFORMATIONS DES CHANSONS
    // ==========================================

    const historyEntries = sortedHistory

        .map((entry) => {

            // Informations éventuellement actualisées
            const catalogSong = getSongById(
                entry.songId
            );

            // Conserver les anciennes informations
            // si la chanson n'est plus dans le catalogue
            const song = normalizeSong(
                catalogSong
                    ? {
                        ...entry.song,
                        ...catalogSong,
                    }
                    : entry.song
            );

            return {
                ...entry,
                song,
            };
        })

        .filter((entry) => entry.song != null);

    // ==========================================
    // CHANSONS RÉCENTES SANS DOUBLONS
    // ==========================================

    const recentSongs = [];

    const seenSongIds = new Set();

    historyEntries.forEach((entry) => {

        const songKey = String(entry.songId);

        if (!seenSongIds.has(songKey)) {

            seenSongIds.add(songKey);

            recentSongs.push(entry.song);
        }
    });

    // ==========================================
    // STATISTIQUES
    // ==========================================

    // Nombre total de lectures
    const totalListens = historyEntries.length;

    // Nombre de chansons différentes écoutées
    const totalUniqueSongs = recentSongs.length;

    // ==========================================
    // SUPPRESSION D'UNE ÉCOUTE
    // ==========================================

    const removeHistoryEntry = (entryId) => {

        if (
            historyKey == null ||
            entryId == null
        ) {
            return {
                success: false,
            };
        }

        updateHistory((currentHistory) =>

            currentHistory.filter(
                (entry) =>
                    !sameId(entry.id, entryId)
            )
        );

        return {
            success: true,
        };
    };

    // ==========================================
    // EFFACEMENT DE L'HISTORIQUE
    // ==========================================

    const clearHistory = () => {

        if (historyKey == null) {
            return {
                success: false,
            };
        }

        updateHistory(() => []);

        return {
            success: true,
        };
    };

    // ==========================================
    // DONNÉES PARTAGÉES
    // ==========================================

    return (
        <HistoryContext.Provider
            value={{
                history,

                historyEntries,

                recentSongs,

                totalListens,

                totalUniqueSongs,

                addToHistory,

                removeHistoryEntry,

                clearHistory,
            }}
        >
            {children}
        </HistoryContext.Provider>
    );
}

// ==========================================
// HOOK PERSONNALISÉ
// ==========================================

export function useHistory() {

    const context = useContext(HistoryContext);

    if (!context) {

        throw new Error(
            'useHistory doit être utilisé dans HistoryProvider'
        );
    }

    return context;
}