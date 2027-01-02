/**
 * Calls `measure` when the site's fonts are there: words then have other
 * widths. Returns what stops it.
 */
export function onFontsArrive(measure: () => void) {
  // Safari sends no loadingdone, and Chrome can be ready too early.
  let isStopped = false;
  void document.fonts.ready.then(() => {
    if (!isStopped) measure();
  });
  document.fonts.addEventListener("loadingdone", measure);
  return () => {
    isStopped = true;
    document.fonts.removeEventListener("loadingdone", measure);
  };
}
