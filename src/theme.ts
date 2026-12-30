import { useSyncExternalStore } from "react";

/** What a visitor can choose. System follows the device. */
export type ThemeChoice = "light" | "system" | "dark";

declare global {
  interface Window {
    /** Set by public/theme.js before the app starts. Missing if that file didn't load. */
    theme?: {
      readonly choice: ThemeChoice;
      /** Applies the choice to the page at once and remembers it on this device. */
      choose(next: ThemeChoice): void;
    };
  }
}

// The sidebar and the footer each hold a theme switch, so both are told.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current choice, or undefined when there is no theme to choose. */
export function useThemeChoice() {
  return useSyncExternalStore(subscribe, () => window.theme?.choice);
}

export function chooseTheme(next: ThemeChoice) {
  window.theme?.choose(next);
  listeners.forEach((listener) => listener());
}
