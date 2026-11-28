"use client";

import { useEffect } from "react";

export default function ClientSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/between-the-lines-sw.js").catch(() => {
        console.warn("Home-screen offline message could not be registered.");
      });
    }
  }, []);

  return null;
}
