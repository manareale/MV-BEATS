import { createContext, useContext, useState } from 'react';
import { themes } from '../constants/themes';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeName, setThemeName] = useState('dark');

  const colors = themes[themeName] ?? themes.dark;

  const changeTheme = (newTheme) => {
    if (Object.hasOwn(themes, newTheme)) {
      setThemeName(newTheme);
    }
  };

  const toggleTheme = () => {
    setThemeName((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{
        themeName,
        colors,
        changeTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme doit être utilisé dans ThemeProvider'
    );
  }

  return context;
}