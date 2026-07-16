import { useEffect, useRef } from "react";
import { useLocalStorage } from "./useLocalStorage";

export type Theme = "light" | "dark" | "system";

export function useTheme() {
  const [theme, setTheme] = useLocalStorage<Theme>("theme", "dark");
  const isFirstRun = useRef(true);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
      const isDark = theme === "dark" || (theme === "system" && mq.matches);
      root.classList.toggle("dark", isDark);

      // Crossfade animation on theme change (skip first run)
      if (!isFirstRun.current) {
        root.classList.add("dark-transition");
        const timer = setTimeout(() => root.classList.remove("dark-transition"), 350);
        return () => clearTimeout(timer);
      }
      isFirstRun.current = false;
    };

    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  return { theme, setTheme };
}
