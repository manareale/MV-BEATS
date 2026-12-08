
import {
    createContext,
    useContext,
    useState,
    useRef,
} from 'react';

import { useAuth } from './AuthContext';

import { songs } from '../data/mockData';

// Création du contexte
const HistoryContext = createContext(null);

// Provider de l'historique
export function HistoryProvider({ children }) {

    // Récupérer le profil actif
    const { profile } = useAuth();

    const profileId = profile?.id;

    // Historique indépendant pour chaque profil
    const [histories, setHistories] = useState({});

    // Compteur pour générer des identifiants uniques
    const entryCounter = useRef(0);

    // Historique du profil actif
    const history =
        profileId == null
            ? []
            : histories[profileId] ?? [];

    // Modifier l'historique du profil actif
    const updateHistory = (updater) => {

        if (profileId == null) {
            return;
        }

        setHistories((previous) => {

            const currentHistory =
                previous[profileId] ?? [];

            return {
                ...previous,
                [profileId]: updater(currentHistory),
            };

        });

    };

    // Ajouter une chanson à l'historique
    const addToHistory = (songId) => {

        if (profileId == null) {
            return;
        }

        // Vérifier que la chanson existe
        const songExists = songs.some(
            (song) => song.id === songId
        );

        if (!songExists) {
            return;
        }

        entryCounter.current += 1;

        const newEntry = {
            id: `${Date.now()}-${entryCounter.current}`,
            songId: songId,
            listenedAt: new Date().toISOString(),
        };

        updateHistory((currentHistory) => [

            newEntry,
            ...currentHistory,

        ]);

    };

    // Trier les chansons de la plus récente
    // à la plus ancienne
    const sortedHistory = [...history].sort(
        (a, b) =>
            new Date(b.listenedAt).getTime() -
            new Date(a.listenedAt).getTime()
    );

    // Associer les informations des chansons
    const historyEntries = sortedHistory

        .map((entry) => ({

            ...entry,

            song: songs.find(
                (song) => song.id === entry.songId
            ),

        }))

        .filter((entry) => entry.song != null);

    // Chansons récentes sans doublons
    const recentSongs = [];

    const seenSongIds = new Set();

    historyEntries.forEach((entry) => {

        if (!seenSongIds.has(entry.songId)) {

            seenSongIds.add(entry.songId);

            recentSongs.push(entry.song);

        }

    });

    // Nombre total de lectures
    const totalListens = historyEntries.length;

    // Nombre de chansons différentes lancées
    const totalUniqueSongs = recentSongs.length;

    // Supprimer une entrée de l'historique
    const removeHistoryEntry = (entryId) => {

        updateHistory((currentHistory) =>

            currentHistory.filter(
                (entry) => entry.id !== entryId
            )

        );

    };

    // Effacer complètement l'historique
    const clearHistory = () => {

        updateHistory(() => []);

    };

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

// Hook personnalisé
export function useHistory() {

    const context = useContext(HistoryContext);

    if (!context) {

        throw new Error(
            'useHistory doit être utilisé dans HistoryProvider'
        );

    }

    return context;

}
