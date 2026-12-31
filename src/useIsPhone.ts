import { useSyncExternalStore } from "react";

// The same limit as Tailwind's max-sm: below 640px, or more with large text.
const phones = "(width < 40rem)";

function subscribe(onChange: () => void) {
  const query = matchMedia(phones);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** For what CSS can't choose alone, such as which file to load. */
export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => matchMedia(phones).matches);
}
