import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { fontFallbacks } from "./font-fallbacks.ts";
import { headersForPath } from "./vercel-headers.ts";

// The local preview server sends the same headers as Vercel, read from
// vercel.json, so the browser tests run under the real policy.
function vercelHeaders(): Plugin {
  return {
    name: "vercel-headers",
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? "/", "http://localhost").pathname;
        for (const [key, value] of Object.entries(headersForPath(path))) {
          res.setHeader(key, value);
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), fontFallbacks(), vercelHeaders()],
});
