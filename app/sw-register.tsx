
"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch((error) => {
          console.error(
            "NIZADSPACE AI: erro ao ativar Service Worker:",
            error
          );
        });
    }
  }, []);

  return null;
}
