import {
    createContext,
    useContext,
    useState,
    useEffect,
    useRef,
} from 'react';

import {
    createAudioPlayer,
    setAudioModeAsync,
} from 'expo-audio';

import { useHistory } from './HistoryContext';

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {

    // Historique d'écoute
    const { addToHistory } = useHistory();

    // Références du lecteur audio
    const playerRef = useRef(null);
    const statusSubRef = useRef(null);
    const requestRef = useRef(0);
    const finishedRef = useRef(false);
    const loadingRef = useRef(false);

    // États du lecteur
    const [currentSong, setCurrentSong] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState(null);

    // File de lecture
    const [queue, setQueue] = useState([]);
    const queueRef = useRef([]);

    // Récupérer l'URL audio d'une chanson
    const getAudioUri = (song) => {
        return song?.audioUrl || song?.audio_url || null;
    };

    // Modifier la file de lecture
    const setPlaybackQueue = (songList) => {

        const validSongs = Array.isArray(songList)
            ? songList.filter(
                (song) => song?.id != null && getAudioUri(song)
            )
            : [];

        queueRef.current = validSongs;
        setQueue(validSongs);
    };

    // Libérer les ressources du lecteur
    const cleanupPlayer = () => {

        const subscription = statusSubRef.current;
        const player = playerRef.current;

        statusSubRef.current = null;
        playerRef.current = null;

        if (subscription) {
            try {
                subscription.remove();
            } catch (err) {
                console.warn('Erreur abonnement audio :', err);
            }
        }

        if (player) {

            try {
                player.pause();
            } catch (err) {
                console.warn('Erreur pause audio :', err);
            }

            try {
                player.remove();
            } catch (err) {
                console.warn('Erreur nettoyage audio :', err);
            }
        }
    };

    // Lancer une chanson
    const playSong = async (song, songList = null) => {

        if (!song || song.id == null) {
            return;
        }

        const audioUri = getAudioUri(song);

        if (!audioUri) {
            setError('Cette chanson ne possède pas de source audio.');
            return;
        }

        // Actualiser la file de lecture si elle est fournie
        if (Array.isArray(songList)) {
            setPlaybackQueue(songList);
        }

        // Ajouter la chanson si elle ne figure pas dans la file
        const exists = queueRef.current.some(
            (item) => String(item.id) === String(song.id)
        );

        if (!exists) {
            setPlaybackQueue([
                ...queueRef.current,
                song,
            ]);
        }

        // Identifier cette demande de lecture
        const requestId = ++requestRef.current;

        cleanupPlayer();

        finishedRef.current = false;
        loadingRef.current = true;

        setCurrentSong(song);
        setPosition(0);
        setDuration(Number(song.duration) || 0);
        setIsPlaying(false);
        setIsLoading(true);
        setError(null);

        try {

            // Configuration audio du téléphone
            await setAudioModeAsync({
                playsInSilentMode: true,
                shouldPlayInBackground: false,
            });

            // Ignorer une ancienne demande de lecture
            if (requestId !== requestRef.current) {
                return;
            }

            const player = createAudioPlayer({
                uri: audioUri,
            });

            playerRef.current = player;

            let historyRecorded = false;

            // Observer l'état réel du lecteur
            statusSubRef.current = player.addListener(
                'playbackStatusUpdate',
                (status) => {

                    if (
                        requestId !== requestRef.current ||
                        playerRef.current !== player
                    ) {
                        return;
                    }

                    if (!status.isLoaded) {
                        return;
                    }

                    loadingRef.current = false;
                    setIsLoading(false);

                    setIsPlaying(Boolean(status.playing));

                    setPosition(
                        Number(status.currentTime) || 0
                    );

                    if (
                        Number.isFinite(status.duration) &&
                        status.duration > 0
                    ) {
                        setDuration(status.duration);
                    }

                    // Enregistrer uniquement une lecture réelle
                    if (status.playing && !historyRecorded) {

                        historyRecorded = true;

                        try {
                            Promise.resolve(
                                addToHistory(song.id)
                            ).catch((err) => {
                                console.warn(
                                    'Erreur historique :',
                                    err
                                );
                            });
                        } catch (err) {
                            console.warn(
                                'Erreur historique :',
                                err
                            );
                        }
                    }

                    // Fin de la chanson
                    if (status.didJustFinish) {

                        finishedRef.current = true;

                        setIsPlaying(false);

                        setPosition(
                            status.duration ||
                            Number(song.duration) ||
                            0
                        );
                    }
                }
            );

            // Démarrer la lecture audio réelle
            player.play();

        } catch (err) {

            if (requestId !== requestRef.current) {
                return;
            }

            cleanupPlayer();

            loadingRef.current = false;

            setIsPlaying(false);
            setIsLoading(false);

            setError(
                'Impossible de lire cette chanson.'
            );

            console.warn(
                'Erreur lecture audio :',
                err
            );
        }
    };

    // Mettre en pause
    const pause = () => {

        // Annuler une lecture encore en préparation
        if (loadingRef.current) {

            requestRef.current++;

            cleanupPlayer();

            loadingRef.current = false;

            setIsLoading(false);
            setIsPlaying(false);

            return;
        }

        if (!playerRef.current) {
            return;
        }

        try {

            playerRef.current.pause();

            setIsPlaying(false);

        } catch (err) {

            console.warn('Erreur pause :', err);

            setError(
                'Impossible de mettre la chanson en pause.'
            );
        }
    };

    // Reprendre la lecture
    const resume = async () => {

        if (!currentSong || loadingRef.current) {
            return;
        }

        // Recommencer une chanson terminée
        if (
            finishedRef.current ||
            !playerRef.current
        ) {
            await playSong(currentSong);
            return;
        }

        try {

            playerRef.current.play();

            setError(null);

        } catch (err) {

            console.warn('Erreur reprise :', err);

            await playSong(currentSong);
        }
    };

    // Alterner lecture et pause
    const togglePlay = async () => {

        if (!currentSong) {
            return;
        }

        if (isPlaying || loadingRef.current) {
            pause();
        } else {
            await resume();
        }
    };

    // Lancer une chanson ou alterner lecture/pause
    const playOrToggle = async (
        song,
        songList = null
    ) => {

        if (!song) {
            return;
        }

        if (
            currentSong &&
            String(currentSong.id) === String(song.id)
        ) {

            if (Array.isArray(songList)) {
                setPlaybackQueue(songList);
            }

            await togglePlay();

        } else {

            await playSong(song, songList);
        }
    };

    // Chanson suivante
    const nextSong = async () => {

        const songList = queueRef.current;

        if (!currentSong || songList.length === 0) {
            return;
        }

        const currentIndex = songList.findIndex(
            (song) =>
                String(song.id) === String(currentSong.id)
        );

        const nextIndex =
            (currentIndex + 1) % songList.length;

        await playSong(songList[nextIndex]);
    };

    // Chanson précédente
    const previousSong = async () => {

        const songList = queueRef.current;

        if (!currentSong || songList.length === 0) {
            return;
        }

        const currentIndex = songList.findIndex(
            (song) =>
                String(song.id) === String(currentSong.id)
        );

        const previousIndex =
            currentIndex < 0
                ? songList.length - 1
                : (
                    currentIndex - 1 + songList.length
                ) % songList.length;

        await playSong(songList[previousIndex]);
    };

    // Modifier la position de lecture
    const seekTo = async (seconds) => {

        if (
            !currentSong ||
            !playerRef.current ||
            !Number.isFinite(seconds)
        ) {
            return;
        }

        const player = playerRef.current;

        const maxDuration =
            duration ||
            Number(currentSong.duration) ||
            0;

        if (maxDuration <= 0) {
            return;
        }

        const newPosition = Math.max(
            0,
            Math.min(seconds, maxDuration)
        );

        try {

            await player.seekTo(newPosition);

            // Vérifier que la chanson n'a pas changé
            if (playerRef.current !== player) {
                return;
            }

            setPosition(newPosition);

            finishedRef.current =
                newPosition >= maxDuration;

        } catch (err) {

            console.warn(
                'Erreur déplacement audio :',
                err
            );

            setError(
                'Impossible de modifier la position de lecture.'
            );
        }
    };

    // Arrêter complètement le lecteur
    const stop = () => {

        requestRef.current++;

        cleanupPlayer();

        finishedRef.current = false;
        loadingRef.current = false;

        setIsPlaying(false);
        setIsLoading(false);
        setPosition(0);
        setDuration(0);
        setCurrentSong(null);
        setError(null);

        setPlaybackQueue([]);
    };

    // Nettoyage lors du démontage du composant
    useEffect(() => {

        return () => {

            requestRef.current++;

            cleanupPlayer();
        };

    }, []);

    // Durée totale
    const totalDuration =
        duration > 0
            ? duration
            : Number(currentSong?.duration) || 0;

    // Progression réelle entre 0 et 1
    const progress =
        totalDuration > 0
            ? Math.max(
                0,
                Math.min(1, position / totalDuration)
            )
            : 0;

    return (

        <PlayerContext.Provider
            value={{
                currentSong,
                isPlaying,
                isLoading,
                position,
                duration: totalDuration,
                progress,
                error,

                queue,
                setPlaybackQueue,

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