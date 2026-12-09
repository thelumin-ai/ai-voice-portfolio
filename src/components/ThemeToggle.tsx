"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { resolvedTheme, setTheme } = useTheme();

  if (!mounted) {
    return (
      <button
        type="button"
        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md p-2.5 text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-black dark:hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Switch color theme"
      >
        <Sun className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  }

  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md p-2.5 text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-black dark:hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      aria-label={label}
      title={label}
    >
      {isDark ? (
        <Sun className="h-5 w-5 hover:text-yellow-400 transition-colors" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5 hover:text-blue-600 transition-colors" aria-hidden="true" />
      )}
    </button>
  );
}
