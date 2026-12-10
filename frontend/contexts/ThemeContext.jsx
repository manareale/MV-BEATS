
import { createContext, useContext, useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { themes } from '../constants/themes';

// Clé utilisée pour sauvegarder le thème localement
const THEME_STORAGE_KEY = '@mvbeats/theme';

// Thème sélectionné par défaut
const DEFAULT_THEME = 'dark';

// Création du contexte
const ThemeContext = createContext(null);

// Provider qui partage le thème dans toute l'application
export function ThemeProvider({ children }) {

  const [themeName, setThemeName] = useState(DEFAULT_THEME);

  // Empêche la restauration d'écraser un choix récent
  const themeChangedRef = useRef(false);

  // File d'attente pour sauvegarder les thèmes dans l'ordre
  const saveQueueRef = useRef(Promise.resolve());

  // Récupération du thème sauvegardé au démarrage
  useEffect(() => {
    let active = true;

    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(
          THEME_STORAGE_KEY
        );

        // Vérification du thème sauvegardé
        if (
          active &&
          !themeChangedRef.current &&
          savedTheme &&
          Object.hasOwn(themes, savedTheme)
        ) {
          setThemeName(savedTheme);
        }
      } catch (error) {
        console.warn(
          'Impossible de récupérer le thème sauvegardé',
          error
        );
      }
    };

    loadTheme();

    return () => {
      active = false;
    };
  }, []);

  // Récupération des couleurs du thème actif
  const colors = themes[themeName];

  // Fonction permettant de changer et sauvegarder le thème
  const changeTheme = (newTheme) => {

    // Vérification du thème demandé
    if (!Object.hasOwn(themes, newTheme)) {
      return;
    }

    themeChangedRef.current = true;

    // Modification immédiate du thème
    setThemeName(newTheme);

    // Sauvegarde locale dans l'ordre des modifications
    saveQueueRef.current = saveQueueRef.current
      .then(() =>
        AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme)
      )
      .catch((error) => {
        console.warn(
          'Impossible de sauvegarder le thème',
          error
        );
      });
  };

  return (
    <ThemeContext.Provider
      value={{
        themeName,
        colors,
        changeTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// Hook personnalisé pour accéder au contexte
export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme doit être utilisé dans ThemeProvider'
    );
  }

  return context;
}
