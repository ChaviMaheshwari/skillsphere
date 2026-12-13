import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'midnight' | 'system';
export type AccentColor = 'purple' | 'emerald' | 'cyan' | 'rose';

interface ThemeContextType {
  themeMode: ThemeMode;
  accentColor: AccentColor;
  compactLayout: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentColor: (color: AccentColor) => void;
  setCompactLayout: (compact: boolean) => void;
  applyThemeSettings: (mode: ThemeMode, accent: AccentColor, compact: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_MODE_KEY = 'skillsphere_theme_mode';
const ACCENT_COLOR_KEY = 'skillsphere_accent_color';
const COMPACT_KEY = 'skillsphere_compact_layout';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_MODE_KEY);
    return (saved as ThemeMode) || 'dark';
  });

  const [accentColor, setAccentColorState] = useState<AccentColor>(() => {
    const saved = localStorage.getItem(ACCENT_COLOR_KEY);
    return (saved as AccentColor) || 'purple';
  });

  const [compactLayout, setCompactLayoutState] = useState<boolean>(() => {
    return localStorage.getItem(COMPACT_KEY) === 'true';
  });

  const applyDomChanges = (mode: ThemeMode, accent: AccentColor, compact: boolean) => {
    const body = document.body;
    const doc = document.documentElement;

    // Remove existing theme classes
    body.classList.remove('theme-dark', 'theme-midnight', 'theme-system');
    body.classList.remove('accent-purple', 'accent-emerald', 'accent-cyan', 'accent-rose');
    body.classList.remove('compact-layout');

    // Handle Theme Mode
    let effectiveMode = mode;
    if (mode === 'system') {
      const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      effectiveMode = isSystemDark ? 'midnight' : 'dark';
    }
    body.classList.add(`theme-${effectiveMode}`);
    doc.setAttribute('data-theme', effectiveMode);

    // Handle Accent Color
    body.classList.add(`accent-${accent}`);
    doc.setAttribute('data-accent', accent);

    // Handle Compact Layout
    if (compact) {
      body.classList.add('compact-layout');
    }
  };

  useEffect(() => {
    applyDomChanges(themeMode, accentColor, compactLayout);
  }, [themeMode, accentColor, compactLayout]);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    localStorage.setItem(THEME_MODE_KEY, mode);
  };

  const setAccentColor = (accent: AccentColor) => {
    setAccentColorState(accent);
    localStorage.setItem(ACCENT_COLOR_KEY, accent);
  };

  const setCompactLayout = (compact: boolean) => {
    setCompactLayoutState(compact);
    localStorage.setItem(COMPACT_KEY, compact ? 'true' : 'false');
  };

  const applyThemeSettings = (mode: ThemeMode, accent: AccentColor, compact: boolean) => {
    setThemeMode(mode);
    setAccentColor(accent);
    setCompactLayout(compact);
  };

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        accentColor,
        compactLayout,
        setThemeMode,
        setAccentColor,
        setCompactLayout,
        applyThemeSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
