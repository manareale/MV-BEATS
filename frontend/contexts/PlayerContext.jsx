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

// ==========================================
// CRÉATION DU CONTEXTE
// ==========================================

const PlayerContext = createContext(null);

// ==========================================
// FONCTIONS UTILITAIRES
// ==========================================

// Comparer les identifiants
const sameId = (firstId, secondId) => {
    return (
        firstId != null &&
        secondId != null &&
        String(firstId) === String(secondId)
    );
};

// Récupérer une URL audio valide
const getAudioUri = (song) => {
    return [
        song?.audioUrl,
        song?.audio_url,
    ].find(
        (value) =>
            typeof value === 'string' &&
            value.trim().length > 0
    )?.trim() ?? null;
};

// Sécuriser les valeurs numériques
const safeNumber = (value) => {
    const number = Number(value);

    return Number.isFinite(number)
        ? Math.max(0, number)
        : 0;
};

// ==========================================
// PROVIDER DU LECTEUR AUDIO
// ==========================================

export function PlayerProvider({ children }) {

    // Historique d'écoute
    const { addToHistory } = useHistory();

    // ==========================================
    // RÉFÉRENCES DU LECTEUR
    // ==========================================

    const playerRef = useRef(null);
    const statusSubRef = useRef(null);

    // Identifier chaque demande de lecture
    const requestRef = useRef(0);

    // Indiquer si la chanson est terminée
    const finishedRef = useRef(false);

    // Indiquer si le lecteur est en chargement
    const loadingRef = useRef(false);

    // ==========================================
    // ÉTATS DU LECTEUR
    // ==========================================

    const [currentSong, setCurrentSong] = useState(null);

    const [isPlaying, setIsPlaying] = useState(false);

    const [isLoading, setIsLoading] = useState(false);

    const [position, setPosition] = useState(0);

    const [duration, setDuration] = useState(0);

    const [error, setError] = useState(null);

    // ==========================================
    // FILE DE LECTURE
    // ==========================================

    const [queue, setQueue] = useState([]);

    const queueRef = useRef([]);

    // Modifier la file de lecture
    const setPlaybackQueue = (songList) => {

        const validSongs = [];

        const seenIds = new Set();

        if (Array.isArray(songList)) {

            songList.forEach((song) => {

                // Ignorer les chansons invalides
                if (
                    song?.id == null ||
                    !getAudioUri(song)
                ) {
                    return;
                }

                const songKey = String(song.id);

                // Éviter les doublons
                if (seenIds.has(songKey)) {
                    return;
                }

                seenIds.add(songKey);

                validSongs.push(song);
            });
        }

        queueRef.current = validSongs;

        setQueue(validSongs);
    };

    // ==========================================
    // NETTOYAGE DU LECTEUR AUDIO
    // ==========================================

    const cleanupPlayer = () => {

        const subscription = statusSubRef.current;

        const player = playerRef.current;

        statusSubRef.current = null;

        playerRef.current = null;

        // Supprimer l'écouteur d'événements
        if (subscription) {

            try {

                subscription.remove();

            } catch (err) {

                console.warn(
                    'Erreur abonnement audio :',
                    err
                );
            }
        }

        // Libérer les ressources audio
        if (player) {

            try {

                player.pause();

            } catch (err) {

                console.warn(
                    'Erreur pause audio :',
                    err
                );
            }

            try {

                player.remove();

            } catch (err) {

                console.warn(
                    'Erreur nettoyage audio :',
                    err
                );
            }
        }
    };

    // ==========================================
    // LANCER UNE CHANSON
    // ==========================================

    const playSong = async (
        song,
        songList = null
    ) => {

        // Vérifier la chanson
        if (!song || song.id == null) {
            return;
        }

        const audioUri = getAudioUri(song);

        // Vérifier la présence d'une source audio
        if (!audioUri) {

            setError(
                'Cette chanson ne possède pas de source audio.'
            );

            return;
        }

        // Normaliser les informations audio
        const playableSong = {
            ...song,
            audioUrl: audioUri,
            duration: safeNumber(song.duration),
        };

        // Actualiser la file si elle est fournie
        if (Array.isArray(songList)) {

            setPlaybackQueue(songList);
        }

        // Vérifier si la chanson est déjà dans la file
        const exists = queueRef.current.some(
            (item) =>
                sameId(item.id, playableSong.id)
        );

        // Ajouter la chanson si nécessaire
        if (!exists) {

            setPlaybackQueue([
                ...queueRef.current,
                playableSong,
            ]);
        }

        // Identifier cette nouvelle demande
        const requestId = ++requestRef.current;

        // Arrêter et supprimer l'ancien lecteur
        cleanupPlayer();

        finishedRef.current = false;

        loadingRef.current = true;

        // Réinitialiser les états
        setCurrentSong(playableSong);

        setPosition(0);

        setDuration(playableSong.duration);

        setIsPlaying(false);

        setIsLoading(true);

        setError(null);

        try {

            // Configuration audio du téléphone
            await setAudioModeAsync({

                // Autoriser la lecture en mode silencieux
                playsInSilentMode: true,

                // Lecture en arrière-plan désactivée
                shouldPlayInBackground: false,
            });

            // Ignorer une ancienne demande
            if (requestId !== requestRef.current) {
                return;
            }

            // Créer le lecteur audio
            const player = createAudioPlayer({
                uri: audioUri,
            });

            playerRef.current = player;

            // Empêcher plusieurs enregistrements
            // pour une même lecture
            let historyRecorded = false;

            // ==========================================
            // OBSERVER L'ÉTAT RÉEL DU LECTEUR
            // ==========================================

            statusSubRef.current = player.addListener(

                'playbackStatusUpdate',

                (status) => {

                    // Ignorer les événements d'un ancien lecteur
                    if (
                        requestId !== requestRef.current ||
                        playerRef.current !== player
                    ) {
                        return;
                    }

                    // Attendre le chargement audio
                    if (!status.isLoaded) {
                        return;
                    }

                    loadingRef.current = false;

                    setIsLoading(false);

                    // État réel de lecture
                    setIsPlaying(
                        Boolean(status.playing)
                    );

                    // Position actuelle en secondes
                    setPosition(
                        safeNumber(status.currentTime)
                    );

                    // Durée réelle de la chanson
                    const actualDuration = safeNumber(
                        status.duration
                    );

                    if (actualDuration > 0) {

                        setDuration(actualDuration);
                    }

                    // ==========================================
                    // ENREGISTREMENT DANS L'HISTORIQUE
                    // ==========================================

                    // Enregistrer uniquement lorsque
                    // la lecture commence réellement
                    if (
                        status.playing &&
                        !historyRecorded
                    ) {

                        historyRecorded = true;

                        try {

                            // Transmettre la chanson complète
                            Promise.resolve(
                                addToHistory(playableSong)
                            )
                                .then((result) => {

                                    if (
                                        result?.success === false
                                    ) {

                                        console.warn(
                                            'Historique :',
                                            result.message
                                        );
                                    }
                                })
                                .catch((err) => {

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

                    // ==========================================
                    // FIN DE LA CHANSON
                    // ==========================================

                    if (status.didJustFinish) {

                        finishedRef.current = true;

                        setIsPlaying(false);

                        setPosition(
                            actualDuration ||
                            playableSong.duration
                        );
                    }
                }
            );

            // Démarrer réellement la lecture
            player.play();

        } catch (err) {

            // Ignorer les erreurs d'une ancienne demande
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

    // ==========================================
    // METTRE EN PAUSE
    // ==========================================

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

            console.warn(
                'Erreur pause :',
                err
            );

            setError(
                'Impossible de mettre la chanson en pause.'
            );
        }
    };

    // ==========================================
    // REPRENDRE LA LECTURE
    // ==========================================

    const resume = async () => {

        if (
            !currentSong ||
            loadingRef.current
        ) {
            return;
        }

        // Recommencer une chanson terminée
        // ou dont le lecteur a été supprimé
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

            console.warn(
                'Erreur reprise :',
                err
            );

            await playSong(currentSong);
        }
    };

    // ==========================================
    // ALTERNER LECTURE ET PAUSE
    // ==========================================

    const togglePlay = async () => {

        if (!currentSong) {
            return;
        }

        if (
            isPlaying ||
            loadingRef.current
        ) {

            pause();

        } else {

            await resume();
        }
    };

    // ==========================================
    // LANCER OU METTRE EN PAUSE UNE CHANSON
    // ==========================================

    const playOrToggle = async (
        song,
        songList = null
    ) => {

        if (song?.id == null) {
            return;
        }

        // Si c'est la chanson actuellement sélectionnée
        if (
            currentSong &&
            sameId(currentSong.id, song.id)
        ) {

            if (Array.isArray(songList)) {

                setPlaybackQueue(songList);
            }

            await togglePlay();

        } else {

            await playSong(
                song,
                songList
            );
        }
    };

    // ==========================================
    // CHANSON SUIVANTE
    // ==========================================

    const nextSong = async () => {

        const songList = queueRef.current;

        if (
            !currentSong ||
            songList.length === 0
        ) {
            return;
        }

        const currentIndex = songList.findIndex(
            (song) =>
                sameId(song.id, currentSong.id)
        );

        // Revenir au début si on atteint la fin
        const nextIndex =
            (currentIndex + 1) % songList.length;

        await playSong(
            songList[nextIndex]
        );
    };

    // ==========================================
    // CHANSON PRÉCÉDENTE
    // ==========================================

    const previousSong = async () => {

        const songList = queueRef.current;

        if (
            !currentSong ||
            songList.length === 0
        ) {
            return;
        }

        const currentIndex = songList.findIndex(
            (song) =>
                sameId(song.id, currentSong.id)
        );

        const previousIndex =
            currentIndex < 0

                ? songList.length - 1

                : (
                    currentIndex -
                    1 +
                    songList.length
                ) % songList.length;

        await playSong(
            songList[previousIndex]
        );
    };

    // ==========================================
    // MODIFIER LA POSITION DE LECTURE
    // ==========================================

    const seekTo = async (seconds) => {

        if (
            !currentSong ||
            !playerRef.current ||
            loadingRef.current ||
            !Number.isFinite(seconds)
        ) {
            return;
        }

        const player = playerRef.current;

        const maxDuration =
            safeNumber(duration) ||
            safeNumber(currentSong.duration);

        if (maxDuration <= 0) {
            return;
        }

        // Empêcher une position hors limites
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

            // Ignorer les erreurs d'un ancien lecteur
            if (playerRef.current !== player) {
                return;
            }

            console.warn(
                'Erreur déplacement audio :',
                err
            );

            setError(
                'Impossible de modifier la position de lecture.'
            );
        }
    };

    // ==========================================
    // ARRÊTER COMPLÈTEMENT LE LECTEUR
    // ==========================================

    const stop = () => {

        // Invalider les anciennes demandes
        requestRef.current++;

        // Libérer les ressources audio
        cleanupPlayer();

        finishedRef.current = false;

        loadingRef.current = false;

        // Réinitialiser tous les états
        setIsPlaying(false);

        setIsLoading(false);

        setPosition(0);

        setDuration(0);

        setCurrentSong(null);

        setError(null);

        // Vider la file de lecture
        setPlaybackQueue([]);
    };

    // ==========================================
    // NETTOYAGE AU DÉMONTAGE
    // ==========================================

    useEffect(() => {

        return () => {

            requestRef.current++;

            cleanupPlayer();
        };

    }, []);

    // ==========================================
    // DURÉE ET PROGRESSION
    // ==========================================

    const totalDuration =
        safeNumber(duration) ||
        safeNumber(currentSong?.duration);

    // Progression comprise entre 0 et 1
    const progress =
        totalDuration > 0

            ? Math.max(
                0,
                Math.min(
                    1,
                    position / totalDuration
                )
            )

            : 0;

    // ==========================================
    // DONNÉES PARTAGÉES
    // ==========================================

    return (

        <PlayerContext.Provider
            value={{

                // Informations du lecteur
                currentSong,
                isPlaying,
                isLoading,
                position,
                duration: totalDuration,
                progress,
                error,

                // File de lecture
                queue,
                setPlaybackQueue,

                // Actions audio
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

// ==========================================
// HOOK PERSONNALISÉ
// ==========================================

export function usePlayer() {

    const context = useContext(PlayerContext);

    if (!context) {

        throw new Error(
            'usePlayer doit être utilisé dans PlayerProvider'
        );
    }

    return context;
}