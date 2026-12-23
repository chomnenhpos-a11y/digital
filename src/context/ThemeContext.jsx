import React, { createContext, useContext, useEffect, useState } from "react";

const THEME_STORAGE_KEY = "theme";
const LIGHT_THEME_COLOR = "#ffffff";
const DARK_THEME_COLOR = "#122842";
const GLOBAL_LIGHT_ONLY_SEGMENTS = new Set([
  "",
  "login",
  "signin",
  "register",
  "signup",
  "forgot-password",
  "reset-password",
  "print",
  "print-receipt",
]);

export function isLightOnlyRoute(pathname = "") {
  const segments = pathname.split("/").filter(Boolean).map((s) => s.toLowerCase());
  const firstSegment = segments[0] || "";
  const secondSegment = segments[1] || "";

  if (GLOBAL_LIGHT_ONLY_SEGMENTS.has(firstSegment)) {
    return true;
  }

  // Standalone admin print routes: /admin/print-receipt/*, /admin/print-sticker/*, /admin/print-barcode/*
  if (firstSegment === "admin" && secondSegment.startsWith("print-")) {
    return true;
  }

  return false;
}

export const isGlobalLightOnlyRoute = isLightOnlyRoute;

const ThemeContext = createContext({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function getInitialTheme() {
  if (typeof window === "undefined") return "light";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage errors
  }
  return "light";
}

export function ThemeProvider({ pathname = "", children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  const isGlobalOnly = isGlobalLightOnlyRoute(pathname);
  const isDark = !isGlobalOnly && theme === "dark";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";

    const themeColor = isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
    let themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeColorMeta) {
      themeColorMeta = document.createElement("meta");
      themeColorMeta.name = "theme-color";
      document.head.appendChild(themeColorMeta);
    }
    themeColorMeta.setAttribute("content", themeColor);

    const appleStatusMeta = document.querySelector(
      'meta[name="apple-mobile-web-app-status-bar-style"]'
    );
    if (appleStatusMeta) {
      appleStatusMeta.setAttribute("content", isDark ? "black" : "default");
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = (nextTheme) => {
    if (nextTheme === "dark" || nextTheme === "light") {
      setThemeState(nextTheme);
    }
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

