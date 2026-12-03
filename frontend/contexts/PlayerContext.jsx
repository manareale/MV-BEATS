import {
    createContext,
    useContext,
    useState,
    useEffect,
    useRef,
} from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { songs } from '../data/mockData';

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
    const playerRef = useRef(null);
    const statusSubRef = useRef(null);

    const [currentSong, setCurrentSong] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);

    const cleanupPlayer = () => {
        if (statusSubRef.current) {
            try {
                statusSubRef.current.remove();
            } catch {
                // ignore
            }
            statusSubRef.current = null;
        }
        if (playerRef.current) {
            try {
                playerRef.current.pause();
                playerRef.current.remove();
            } catch {
                // ignore
            }
            playerRef.current = null;
        }
    };

    const playSong = async (song) => {
        if (!song) return;

        const audioUri = song.audioUrl || song.audio_url;
        setCurrentSong(song);
        setPosition(0);
        setDuration(song.duration ?? 0);

        cleanupPlayer();

        if (!audioUri) {
            setIsPlaying(false);
            return;
        }

        try {
            await setAudioModeAsync({
                playsInSilentMode: true,
                shouldPlayInBackground: false,
            });

            const player = createAudioPlayer({ uri: audioUri });
            playerRef.current = player;

            statusSubRef.current = player.addListener('playbackStatusUpdate', (status) => {
                if (!status.isLoaded) return;
                setIsPlaying(Boolean(status.playing));
                setPosition(status.currentTime ?? 0);
                if (status.duration && status.duration > 0) {
                    setDuration(status.duration);
                }
                if (status.didJustFinish) {
                    setIsPlaying(false);
                    setPosition(0);
                }
            });

            player.play();
            setIsPlaying(true);
        } catch (err) {
            console.warn('Erreur lecture audio (expo-audio):', err);
            setIsPlaying(false);
        }
    };

    const pause = () => {
        if (playerRef.current) {
            try {
                playerRef.current.pause();
            } catch {
                // ignore
            }
        }
        setIsPlaying(false);
    };

    const resume = async () => {
        if (!currentSong) return;
        if (playerRef.current) {
            try {
                playerRef.current.play();
                setIsPlaying(true);
            } catch {
                await playSong(currentSong);
            }
        } else {
            await playSong(currentSong);
        }
    };

    const togglePlay = async () => {
        if (!currentSong) return;
        if (isPlaying) {
            pause();
        } else {
            await resume();
        }
    };

    const playOrToggle = async (song) => {
        if (!song) return;
        if (currentSong?.id === song.id) {
            await togglePlay();
        } else {
            await playSong(song);
        }
    };

    const nextSong = async () => {
        if (!currentSong || songs.length === 0) return;
        const currentIndex = songs.findIndex((s) => s.id === currentSong.id);
        const safeIndex = currentIndex >= 0 ? currentIndex : 0;
        const nextIndex = (safeIndex + 1) % songs.length;
        await playSong(songs[nextIndex]);
    };

    const previousSong = async () => {
        if (!currentSong || songs.length === 0) return;
        const currentIndex = songs.findIndex((s) => s.id === currentSong.id);
        const safeIndex = currentIndex >= 0 ? currentIndex : 0;
        const prevIndex = (safeIndex - 1 + songs.length) % songs.length;
        await playSong(songs[prevIndex]);
    };

    const seekTo = (seconds) => {
        if (!currentSong || !Number.isFinite(seconds)) return;
        const maxSec = duration || currentSong.duration || 0;
        const clampedSec = Math.max(0, Math.min(seconds, maxSec));
        setPosition(clampedSec);

        if (playerRef.current) {
            try {
                playerRef.current.seekTo(clampedSec);
            } catch {
                // ignore
            }
        }
    };

    const stop = () => {
        cleanupPlayer();
        setIsPlaying(false);
        setPosition(0);
        setDuration(0);
        setCurrentSong(null);
    };

    useEffect(() => {
        return () => {
            cleanupPlayer();
        };
    }, []);

    const totalDuration = duration > 0 ? duration : (currentSong?.duration ?? 0);
    const progress = totalDuration > 0 ? Math.min(1, position / totalDuration) : 0;

    return (
        <PlayerContext.Provider
            value={{
                currentSong,
                isPlaying,
                position,
                duration: totalDuration,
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

export function usePlayer() {
    const context = useContext(PlayerContext);
    if (!context) {
        throw new Error('usePlayer doit être utilisé dans PlayerProvider');
    }
    return context;
}