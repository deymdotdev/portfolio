import type { Page } from "@playwright/test";

declare global {
  interface Window {
    /** Filled in the browser by collectPolicyViolations. */
    __cspViolations: string[];
  }
}

/** Records content security policy violations from the moment the page starts loading. */
export async function collectPolicyViolations(page: Page) {
  await page.addInitScript(() => {
    const found: string[] = [];
    window.__cspViolations = found;
    document.addEventListener("securitypolicyviolation", (event) => {
      found.push(
        `${event.violatedDirective} blocked ${event.blockedURI || "inline code"}`,
      );
    });
  });
  return () => page.evaluate(() => window.__cspViolations);
}
