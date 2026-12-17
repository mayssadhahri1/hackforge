import { createContext, useContext, useEffect, useState } from 'react';

// ÉTAPE 1 : DÉCLARER le canal de contexte (une seule fois, hors composant)
export const ThemeContext = createContext(null);

// ÉTAPE 2 : FOURNIR l'état du thème à toute l'application
export function ThemeProvider({ children }) {
  // Thème initial lu dans localStorage (sombre par défaut : ambiance "hacker")
  const [theme, setTheme] = useState(() => localStorage.getItem('hackforge_theme_v3') || 'dark');

  // Effet : on applique le thème sur <html> et on le sauvegarde
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hackforge_theme_v3', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

// ÉTAPE 4 : hook personnalisé pour CONSOMMER le contexte facilement
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme doit être utilisé dans un <ThemeProvider>');
  }
  return context;
}
