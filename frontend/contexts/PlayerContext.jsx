import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import { songs } from '../data/mockData';

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);

  const playSong = (song) => {
    setCurrentSong(song);
    setPosition(0);
    setIsPlaying(true);
  };

  const pause = () => {
    setIsPlaying(false);
  };

  const resume = () => {
    if (currentSong) {
      setIsPlaying(true);
    }
  };

  const togglePlay = () => {
    if (currentSong) {
      setIsPlaying((previous) => !previous);
    }
  };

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

  const nextSong = () => {
    if (!currentSong || songs.length === 0) {
      return;
    }

    const currentIndex = songs.findIndex(
      (song) => song.id === currentSong.id
    );
    const nextIndex = (currentIndex + 1) % songs.length;
    playSong(songs[nextIndex]);
  };

  const previousSong = () => {
    if (!currentSong || songs.length === 0) {
      return;
    }

    const currentIndex = songs.findIndex(
      (song) => song.id === currentSong.id
    );
    const previousIndex =
      (currentIndex - 1 + songs.length) % songs.length;
    playSong(songs[previousIndex]);
  };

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

  const stop = () => {
    setIsPlaying(false);
    setPosition(0);
    setCurrentSong(null);
  };

  useEffect(() => {
    if (!isPlaying || !currentSong) {
      return;
    }

    const interval = setInterval(() => {
      setPosition((previous) =>
        Math.min(previous + 1, currentSong.duration)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentSong]);

  useEffect(() => {
    if (
      currentSong &&
      isPlaying &&
      position >= currentSong.duration
    ) {
      setIsPlaying(false);
    }
  }, [position, currentSong, isPlaying]);

  const duration = currentSong?.duration ?? 0;
  const progress = duration > 0 ? position / duration : 0;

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

export function usePlayer() {
  const context = useContext(PlayerContext);

  if (!context) {
    throw new Error(
      'usePlayer doit être utilisé dans PlayerProvider'
    );
  }

  return context;
}