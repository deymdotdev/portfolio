// @ts-check

/*
 * Light or dark, for the whole site. A plain script of its own, loaded in the
 * head: it runs before the first paint, so the page never flashes the wrong
 * mode, and the content security policy forbids inline scripts.
 *
 * It marks <html> with data-theme="light" or "dark", and every dark style
 * reads that mark (the `dark` variant in src/index.css). The theme switch uses
 * window.theme, through src/theme.ts.
 */
(() => {
  const storageKey = "theme";
  /** The page color of each mode (--color-page), for the browser's bar. */
  const barColors = { light: "#F4F2EE", dark: "#171717" };
  const device = matchMedia("(prefers-color-scheme: dark)");
  let choice = savedChoice();

  /** @returns {import("../src/theme").ThemeChoice} */
  function savedChoice() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      // The browser blocks storage: start on System.
    }
    return "system";
  }

  function apply() {
    const deviceMode = device.matches ? "dark" : "light";
    const mode = choice === "system" ? deviceMode : choice;
    const root = document.documentElement;
    // Everything changes at once: the CSS turns fades off while this mark is on.
    root.dataset.themeChanging = "";
    root.dataset.theme = mode;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", barColors[mode]);
    // Asking for a size makes the browser apply the new colors now, before the
    // mark goes. There is no body yet when this first runs, in the head.
    void document.body?.offsetHeight;
    delete root.dataset.themeChanging;
  }

  window.theme = {
    get choice() {
      return choice;
    },
    choose(next) {
      choice = next;
      apply();
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Blocked: the choice still holds for this visit.
      }
    },
  };

  device.addEventListener("change", apply);
  apply();
})();
