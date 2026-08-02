"use client";

import { useState, useEffect } from "react";

export function useAutoRecovery() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [hasRecovered, setHasRecovered] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => {
      setIsOnline(true);
      setHasRecovered(true);
      setTimeout(() => setHasRecovered(false), 4000);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    setIsOnline(navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline, hasRecovered };
}
