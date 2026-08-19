"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Patch DOMTokenList.prototype.add to safely handle tokens containing space characters
if (typeof window !== 'undefined') {
  const originalAdd = DOMTokenList.prototype.add;
  DOMTokenList.prototype.add = function (...tokens: string[]) {
    const sanitizedTokens = tokens
      .flatMap((t) => (typeof t === 'string' ? t.replace(/[()]/g, '').split(/\s+/) : t))
      .filter((t) => typeof t === 'string' && t.trim().length > 0);
    if (sanitizedTokens.length > 0) {
      try {
        originalAdd.apply(this, sanitizedTokens as [string, ...string[]]);
      } catch (e) {
        // Ignore invalid class name additions gracefully
      }
    }
  };
}

// Silence the false-positive React 19 warning caused by next-themes injecting a script tag
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  const orig = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Encountered a script tag')) {
      return;
    }
    orig.apply(console, args);
  };
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  React.useEffect(() => {
    try {
      // Clear any invalid or conflicting theme keys to prevent crashes
      const oldTheme = localStorage.getItem("theme");
      if (oldTheme && (oldTheme.includes(" ") || oldTheme.includes("(") || oldTheme.includes(")"))) {
        localStorage.removeItem("theme");
      }

      const currentTheme = localStorage.getItem("medassist-theme");
      if (!currentTheme || currentTheme === "light" || currentTheme === "system") {
        localStorage.setItem("medassist-theme", "dark");
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
      }
    } catch (e) {
      // Ignore localStorage access errors
    }
  }, []);

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
