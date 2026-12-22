# Project brief: portfolio website

My decisions, constraints and open questions, written before planning. Read this first. I change it; an agent proposes changes and waits for my OK.

## Context and scope
- **What:** my personal portfolio website, as a junior front-end developer.
- **Audience:** technical hiring managers and lead front-end engineers who are open to AI-assisted development.
- **Appetite:** no fixed deadline. About 5 hours a day, finished as early as possible.

## Problem
**Draft, not decided** (see Open questions): hiring managers can't see my current skills or how I work. My one finished project is a PHP capstone. It doesn't show my current stack, and it has no live demo or public code.

## Goals
- Get hired as a junior front-end developer.
- **Version 1 is ready when:** I'm satisfied with the whole look and would share the site without changing it first. A hiring manager can read my work, judge its quality and contact me. It has my real content (unfinished projects may show an honest status and a placeholder image), and is readable, fast, and usable by keyboard and on a phone. After that, the main thing I add is projects.

## Milestones
A milestone is one result someone can use: one main grilling session, one spec, its tickets and one version. It's a group of work, not a date.

One milestone at a time: grill it, build it, then choose the next. Later milestones can change.
- **Milestone 1, now:** foundation. Ends when a hiring manager can read my work and contact me, on any device.
- **Milestone 2, next:** page parts. Ends when a hiring manager can find and judge my projects quickly, on any device. Covers the hero, links, gallery, sidebar, mobile navigation, and the other sections chosen in milestone 1.
- **Candidates:** milestone 3, surface and images; milestone 4, sidebar character and appreciation button. I choose which effects belong in version 1 after milestone 2 is live.

## Non-goals
- Showing this portfolio as a project card. The site and its public repo show it instead.
- More non-goals: grilling proposes them, and I choose which to keep.

## Decisions (Owner)
Decided unless planning finds a serious problem. If it does, say so and explain the trade-off.
- **Stack:** React, Vite, TypeScript and Tailwind CSS, because I want to deepen my skills in them.
- **Hosting:** Vercel's free plan, at `mhelgruezo.vercel.app`. A custom domain can wait until after version 1.
- **Search:** the site is live from ticket 1 but hidden from search (noindex), until I start sending it to companies.
- **Repo:** public on GitHub from the start, so reviewers can follow the process.
- **Workflow:** planning (grilling), a spec, then tickets. One branch and one pull request per ticket, because I want to practise how teams work. Every pull request gets automatic lint, type and build checks. Pull request titles follow Conventional Commits (`feat:`, `fix:` and so on), so they can drive versions.
- **AI use:** agents write the code while I plan, review and make sure I can explain every change.
- **CV:** a link that opens my resume PDF in a new tab, labelled as a PDF, with a clear file name.
- **Tools:** only when they solve a real problem here. "Not now" is a good answer.
- **Visual direction:** decided as a direction, not a spec. The file is under Sources.

## Constraints
- **Privacy:** `context/` is private and never committed. Nothing from the "Keep private" list in my context file goes into commits, issues, pull requests or public docs.
- **Images:** a photo has its metadata removed and is compressed before it becomes public, because my photos carry location data.
- **Demo data:** screenshots and videos use made-up data only, because real client and employee data is confidential.
- **Cost:** free plans only, because this is a personal project with no budget.
- **Dependencies:** explain the problem a new one solves here, and wait for my OK.

## Solution ideas (not decided)
- Possible sections: left sidebar, hero, projects (case studies), how I work and job experience, tech stack, about, footer. Maybe a small "Now" note with my current project and availability.

## Sources
- `docs/design/visual-direction.md`: visual direction.
- `context/project-context.md`: my private facts and options. Read it when a task needs content. Items it marks "Decided" are decided; its options and "For grilling" items are open.
- `references/`: inspiration images, never copied or shipped.

## How decisions are made
- **Owner:** I decide alone. The decisions above. Question one only if it conflicts with another or has a serious problem.
- **Shared:** give me options with trade-offs, and I choose.
- **Delegated:** recommend one option. Explain in plain words what problem it solves here, what it costs me, and what happens if I skip it. I approve. Record hard-to-reverse choices as ADRs.

## Open questions
No milestone number means milestone 1.

**Owner (only I can answer)**
- Facts about one unfinished project are still missing. I add them to my context file. Milestone 1 can start without them.

**Shared (I choose from options)**
- The problem: is my draft problem statement the right one?
- My main message: three candidates in my context file
- The one thing a visitor should do
- Freelance work: is it a goal at all, and does the site mention it
- Which projects to show, and how deep
- Gallery: which unfinished projects get cards, their status words, and placeholder images
- Milestone 2 · Gallery layout
- Where the "How I built this" link to the repo goes
- Job experience (inside How I work) and certificates: which, or none
- Where the CV link goes
- How to show my email
- One page or several
- Is my version 1 sentence right, and my split into four milestones?
- Light, dark and accent colors, and typefaces
- Milestone 2 · Portrait: first, should there be one at all? Then which one, for the hero and About
- Milestone 2 · The capstone's shot list (screens, order, length, size, editing style) and where its video lives (on the site or an unlisted link)
- Stats row, or none
- My availability line, and if it may ever be hidden
- A "Now" line (my current project), or none
- Whether my full-stack and AI goal appears
- After milestone 2 · Which effects belong in version 1: texture, lines, portrait treatment, changing identity, spotlight, theme toggle animation, fire button
- Milestone 4 · How the spotlight should work, if I keep it
- Page title and link preview
- Which name the site shows everywhere
- Logo, or my name as text, and the favicon

**Delegated (recommend one, I approve)**
- Architecture: components, folders, and how content is stored
- Milestone 3 · How to build the background texture
- Milestone 4 · Where the appreciation button's tap count is stored
- Tests and other tools: Vitest, Playwright, Axe, Lighthouse, Zod, or "not now"
- GitHub automation beyond the basic checks: Dependabot version updates, CodeQL, a pull request title check
- Versions and releases: by hand or with release-please
- A 404 page, analytics or none, and speed and accessibility targets
