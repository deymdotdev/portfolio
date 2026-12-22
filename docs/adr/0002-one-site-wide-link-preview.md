# One site-wide link preview, no pre-rendering

The site is a client-side React app (Vite and React Router) served on Vercel, which sends every address to the app. Link-preview crawlers (chat apps, LinkedIn, social sites) don't run JavaScript, so every page, case studies included, shows the same title, description and preview image from `index.html` when shared. Page titles in the browser still change per page. We accept this for version 1 instead of adding pre-rendering or server rendering, because the site isn't sent to anyone until later, and a pre-render step or framework adds build complexity the owner must maintain and explain.

## Considered Options

- **Pre-render each route at build time:** per-page previews, but a new build step and dependency, plus keeping the route list in sync.
- **A framework with server or static rendering (for example Next.js or Astro):** per-page previews and HTML that works before JavaScript loads, but it replaces the chosen stack (React and Vite), which the owner wants to deepen.

## Consequences

- Sharing a case study link shows the site-wide preview card, not the case study's own.
- Revisit this when case studies are shared on their own, typically around the time the site is sent. Changing it touches the build and hosting setup, not the content.
