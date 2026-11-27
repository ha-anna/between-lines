"use client";

import { useEffect } from "react";
import { preferencesEvent, readPreferences } from "./btl-preferences";

export default function ClientSetup() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function updateAppearance(event?: Event) {
      const appearance = event instanceof CustomEvent ? event.detail : readPreferences().appearance;
      const dark = appearance === "dark" || (appearance === "system" && media.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    }

    updateAppearance();
    media.addEventListener("change", updateAppearance);
    window.addEventListener(preferencesEvent, updateAppearance);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/between-the-lines-sw.js").catch(() => {
        console.warn("Home-screen offline message could not be registered.");
      });
    }
    return () => {
      media.removeEventListener("change", updateAppearance);
      window.removeEventListener(preferencesEvent, updateAppearance);
    };
  }, []);

  return null;
}
