# Site content lives in typed TypeScript files

All of the site's words and lists live in typed TypeScript files under `src/content/`, kept apart from the components that lay them out: projects, case studies (as structured sections), experience, certificates, How I work phases and site settings. We chose this over Markdown or MDX files and over a content management system. The owner can change words without touching layout, TypeScript catches a missing or misnamed field at build time, and it adds no dependency or outside service for the owner to maintain and explain.

## Considered Options

- **Markdown or MDX:** pleasant for long text, but it needs a parser or MDX tooling, and fields like status, years and tools would need extra validation (for example Zod) to stay consistent.
- **A headless content management system:** made for teams of editors, which one owner doesn't need. It adds an account, an outside service and a build-time fetch, against the brief's free-only, few-tools constraints.

## Consequences

- Editing text means editing a `.ts` file and opening a pull request, like any other change.
- If case studies grow long and full of images, moving them to MDX would touch every case study and its rendering. That is the point to revisit this decision.
- Checked on 2026-12-30, while planning milestone 2: one case study with eleven screens and a video still fits typed files, as one new kind of block. Check again when a second case study arrives.
