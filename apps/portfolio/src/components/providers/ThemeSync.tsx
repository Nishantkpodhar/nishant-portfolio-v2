
"use client";

import { useEffect, useRef } from "react";
import {
  useAppDispatch,
  useAppSelector,
} from "../../store/hooks";
import { setTheme } from "../../features/theme/themeSlice";

const STORAGE_KEY = "nishant-portfolio-theme";

export default function ThemeSync() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.theme.mode);

  const initialized = useRef(false);

  // Initialize theme only once
  useEffect(() => {
    if (initialized.current) return;

    initialized.current = true;

    const savedTheme = localStorage.getItem(STORAGE_KEY);

    const systemTheme = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches
      ? "dark"
      : "light";

    const initialTheme =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : systemTheme;

    dispatch(setTheme(initialTheme));
  }, [dispatch]);

  // Apply theme to HTML
  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      theme === "dark"
    );

    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleChange = (event: MediaQueryListEvent) => {
      const savedTheme = localStorage.getItem(STORAGE_KEY);

      if (savedTheme) return;

      dispatch(
        setTheme(event.matches ? "dark" : "light")
      );
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, [dispatch]);

  return null;
}
