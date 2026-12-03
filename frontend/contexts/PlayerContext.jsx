
import {
    createContext,
    useContext,
    useState,
    useEffect,
} from 'react';

import { songs } from '../data/mockData';

// Création du contexte
const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {

    // Chanson actuellement sélectionnée
    const [currentSong, setCurrentSong] = useState(null);

    // État de lecture
    const [isPlaying, setIsPlaying] = useState(false);

    // Progression en secondes
    const [position, setPosition] = useState(0);

    // Sélectionner et lire une chanson
    const playSong = (song) => {
        setCurrentSong(song);
        setPosition(0);
        setIsPlaying(true);
    };

    // Mettre en pause
    const pause = () => {
        setIsPlaying(false);
    };

    // Reprendre la lecture
    const resume = () => {
        if (currentSong) {
            setIsPlaying(true);
        }
    };

    // Alterner entre lecture et pause
    const togglePlay = () => {
        if (currentSong) {
            setIsPlaying((previous) => !previous);
        }
    };
    // Lire une nouvelle chanson ou contrôler
    // la chanson actuellement sélectionnée
    const playOrToggle = (song) => {

        if (!song) {
            return;
        }

        // Si la chanson est déjà sélectionnée
        if (currentSong?.id === song.id) {

            togglePlay();

        } else {

            // Sinon, démarrer une nouvelle chanson
            playSong(song);

        }

    };

    // Chanson suivante
    const nextSong = () => {

        if (!currentSong || songs.length === 0) {
            return;
        }

        const currentIndex = songs.findIndex(
            (song) => song.id === currentSong.id
        );

        const nextIndex =
            (currentIndex + 1) % songs.length;

        playSong(songs[nextIndex]);
    };

    // Chanson précédente
    const previousSong = () => {

        if (!currentSong || songs.length === 0) {
            return;
        }

        const currentIndex = songs.findIndex(
            (song) => song.id === currentSong.id
        );

        const previousIndex =
            (currentIndex - 1 + songs.length) %
            songs.length;

        playSong(songs[previousIndex]);
    };

    // Modifier la position de lecture
    const seekTo = (seconds) => {

        if (!currentSong || !Number.isFinite(seconds)) {
            return;
        }

        const newPosition = Math.max(
            0,
            Math.min(seconds, currentSong.duration)
        );

        setPosition(newPosition);
    };

    // Arrêter complètement le lecteur
    const stop = () => {
        setIsPlaying(false);
        setPosition(0);
        setCurrentSong(null);
    };

    // Simulation de la progression
    useEffect(() => {

        if (!isPlaying || !currentSong) {
            return;
        }

        const interval = setInterval(() => {

            setPosition((previous) =>
                Math.min(previous + 1, currentSong.duration)
            );

        }, 1000);

        // Nettoyage du timer
        return () => clearInterval(interval);

    }, [isPlaying, currentSong]);

    // Arrêter la lecture à la fin de la chanson
    useEffect(() => {

        if (
            currentSong &&
            isPlaying &&
            position >= currentSong.duration
        ) {
            setIsPlaying(false);
        }

    }, [position, currentSong, isPlaying]);

    // Durée totale
    const duration = currentSong?.duration ?? 0;

    // Progression entre 0 et 1
    const progress =
        duration > 0 ? position / duration : 0;

    return (
        <PlayerContext.Provider
            value={{
                currentSong,
                isPlaying,
                position,
                duration,
                progress,
                playSong,
                pause,
                resume,
                togglePlay,
                playOrToggle,
                nextSong,
                previousSong,
                seekTo,
                stop,
            }}
        >
            {children}
        </PlayerContext.Provider>
    );
}

// Hook personnalisé
export function usePlayer() {

    const context = useContext(PlayerContext);

    if (!context) {
        throw new Error(
            'usePlayer doit être utilisé dans PlayerProvider'
        );
    }

    return context;
}
