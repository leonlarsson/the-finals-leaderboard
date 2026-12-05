import { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme: Theme;
  storageKey: string;
};

type ThemeProviderState = {
  selectedTheme: Theme;
  setSelectedTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
  selectedTheme: "light",
  setSelectedTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme,
  storageKey,
  ...props
}: ThemeProviderProps) {
  // Remove old theme key
  localStorage.removeItem("vite-ui-theme");

  const [selectedTheme, setSelectedTheme] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme,
  );

  useEffect(() => {
    const root = window.document.documentElement;

    // Hover colour transitions would otherwise make some text fade in late after the switch
    const pause = document.createElement("style");
    pause.textContent = "*,*::before,*::after{transition:none!important}";
    document.head.appendChild(pause);

    root.classList.remove("light", "dark");
    root.classList.add(selectedTheme);

    // Reading a style flushes the new colours before transitions come back
    window.getComputedStyle(document.body).color;
    setTimeout(() => pause.remove(), 1);
  }, [selectedTheme]);

  const value = {
    selectedTheme: selectedTheme,
    setSelectedTheme: (theme: Theme) => {
      localStorage.setItem(storageKey, theme);
      setSelectedTheme(theme);
    },
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};
