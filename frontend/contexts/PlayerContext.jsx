
import {
    createContext,
    useContext,
    useState,
    useEffect,
} from 'react';

import { songs } from '../data/mockData';

import { useHistory } from './HistoryContext';

// Création du contexte
const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {

    // Accès à l'historique
    const { addToHistory } = useHistory();

    // États du lecteur
    const [currentSong, setCurrentSong] = useState(null);

    const [isPlaying, setIsPlaying] = useState(false);

    const [position, setPosition] = useState(0);

    // Lancer une chanson
    const playSong = (song) => {

        if (!song) {
            return;
        }

        setCurrentSong(song);

        setPosition(0);

        setIsPlaying(true);

        // Ajouter la chanson à l'historique
        addToHistory(song.id);

    };

    // Mettre en pause
    const pause = () => {

        setIsPlaying(false);

    };

    // Reprendre la lecture
    const resume = () => {

        if (currentSong) {

            // Relancer la chanson si elle est terminée
            if (position >= currentSong.duration) {

                playSong(currentSong);

                return;

            }

            setIsPlaying(true);

        }

    };

    // Alterner entre lecture et pause
    const togglePlay = () => {

        if (!currentSong) {
            return;
        }

        // Recommencer une chanson terminée
        if (position >= currentSong.duration) {

            playSong(currentSong);

            return;

        }

        setIsPlaying((previous) => !previous);

    };

    // Lancer une chanson ou alterner lecture/pause
    const playOrToggle = (song) => {

        if (!song) {
            return;
        }

        if (currentSong?.id === song.id) {

            togglePlay();

        } else {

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
            (currentIndex - 1 + songs.length)
            % songs.length;

        playSong(songs[previousIndex]);

    };

    // Modifier la position de lecture
    const seekTo = (seconds) => {

        if (
            !currentSong ||
            !Number.isFinite(seconds)
        ) {
            return;
        }

        const newPosition = Math.max(
            0,
            Math.min(
                seconds,
                currentSong.duration
            )
        );

        setPosition(newPosition);

    };

    // Arrêter complètement le lecteur
    const stop = () => {

        setIsPlaying(false);

        setPosition(0);

        setCurrentSong(null);

    };

    // Simulation de la progression musicale
    useEffect(() => {

        if (!isPlaying || !currentSong) {
            return;
        }

        const interval = setInterval(() => {

            setPosition((previous) =>

                Math.min(
                    previous + 1,
                    currentSong.duration
                )

            );

        }, 1000);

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

    // Durée de la chanson
    const duration = currentSong?.duration ?? 0;

    // Progression entre 0 et 1
    const progress =
        duration > 0
            ? position / duration
            : 0;

    return (

        <PlayerContext.Provider
            value={{
                currentSong,
                isPlaying,
                position,
                duration,
                progress,
                playSong,
                playOrToggle,
                pause,
                resume,
                togglePlay,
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
