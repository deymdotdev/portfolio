# Project brief: portfolio website

My decisions, constraints and open questions, written before planning. Read this first. I change it; an agent proposes changes and waits for my OK.

## Context and scope
- **What:** my personal portfolio website, as a junior front-end developer.
- **Audience:** technical hiring managers and lead front-end engineers who are open to AI-assisted development.
- **Appetite:** no fixed deadline. About 5 hours a day, finished as early as possible.

## Problem
My only finished project is an older PHP capstone, so a hiring manager can't yet see what I build with React and TypeScript. They can see how I plan, review and ship: this site and its public repo are the first proof of that.

## Goals
- Get hired as a junior front-end developer.
- **Version 1 is ready when:** I'm satisfied with the whole look and would share the site without changing it first. A hiring manager can read my work, judge its quality and contact me. It has my real content (unfinished projects may show an honest status and a placeholder image), and is readable, fast, and usable by keyboard and on a phone. After that, the main thing I add is projects.

## Milestones
A milestone is one piece of the project that a single grilling session can plan: one spec, its tickets and one version. It can hold one result or several, as long as they make a reasonable piece to plan together. It's a group of work, not a date.

One milestone at a time: grill it, build it, then choose the next. Later milestones can change.
- **Milestone 1, done (v0.1.0):** foundation. A hiring manager can read my work and contact me, on any device.
- **Milestone 2, next:** the capstone and the first impression. On any device, a hiring manager quickly sees who I am, finds their way around easily, watches my capstone work in real screens and a short video, and can judge it from its case study.
  - **Why it holds two results:** their look was chosen together in one prototype, they share the same pieces (corners, links, focus and dark mode), and the portrait's lines end at the project cards.
  - **Capstone:** its screens, its video, a corrected case study, and the Projects section with its new cards.
  - **Page parts:** link states, the sidebar, a Light / System / Dark theme switch, a bottom bar below 1024px, the hero, and a portrait with its treatment.
  - **Done:** both results are live, the video included, and the done check has passed. The screens can go live before the video.
- **Candidates after milestone 2:**
  - milestone 3, finishing the look: final grain, decorative lines beyond the first screen, How I work on phones, the certificate card;
  - milestone 4, sidebar character and appreciation button, with the theme switch's animation;
  - other effects: spotlight, changing identity.

  I choose which of them belong in version 1 at my effects checkpoint, after milestone 2 is live.
- **After the portfolio milestones:** the Daily Time Record app, in its own repo with its own planning. I plan to build it once the portfolio is finished or I'm satisfied with it, and I can start it anytime. Its card says "Building" until it's finished.
- **Last:** ready to send. The site can reach version 1 without the app, but I don't send it until the app is finished and on the site (see the list below).

## Before the site is sent
Live, version 1 and sent are three separate moments. Before I send the site to any company:
- at least one finished project besides the capstone is on the site. I plan for this to be the Daily Time Record app;
- noindex is removed (a small ticket);
- the one-story check: resume, LinkedIn, GitHub and Credly describe me the same way;
- my GitHub profile has a README, and the portfolio repo is pinned;
- this repo's README tells how I built the site, because "How I built this" links to it;
- I decide on analytics.

## Non-goals
- Showing this portfolio as a project card. The site and its public repo show it instead.
- Version 1 has none of these: a blog, a contact form, a content management system, analytics before the site is sent, per-page link previews or pre-rendering, a Filipino translation, testimonials, a stats row, my pay, a photography section, the live capstone or its code, a custom domain, or a theme toggle in milestone 1.
- "No photography section" doesn't rule out photos. They may appear where they work, such as the hero or About. Later milestones decide whether and how.

## Decisions (Owner)
Decided unless planning finds a serious problem. If it does, say so and explain the trade-off.
- **Stack:** React, Vite, TypeScript and Tailwind CSS, because I want to deepen my skills in them.
- **Hosting:** Vercel's free plan, at `mhelgruezo.vercel.app`. A custom domain can wait until after version 1.
- **Search:** the site is live from ticket 1 but hidden from search (noindex), until I start sending it to companies.
- **Repo:** public on GitHub from the start, so reviewers can follow the process.
- **Workflow:** planning (grilling), a spec, then tickets. One branch and one pull request per ticket, because I want to practise how teams work. Every pull request gets automatic lint, type and build checks. Pull request titles follow Conventional Commits (`feat:`, `fix:` and so on), so they can drive versions.
- **AI use:** agents write the code while I plan, review and make sure I can explain every change.
- **Resume:** a link that opens my resume PDF in a new tab, labelled as a PDF, with a clear file name.
- **Tools:** only when they solve a real problem here. "Not now" is a good answer.
- **Visual direction:** decided as a direction, not a spec. The file is under Sources.

## Constraints
- **Privacy:** `context/` is private and never committed. Nothing from the "Keep private" list in my context file goes into commits, issues, pull requests or public docs.
- **Public files, demo data and new tools:** the rules are in `AGENTS.md`, under Private sources and Tools and dependencies.
- **Cost:** free plans only, because this is a personal project with no budget.

## Solution
Decided in milestone 1 planning. The spec holds the decisions: milestone 1 spec, issue #1. Terms are in `GLOSSARY.md`, and the hard-to-reverse choices are in `docs/adr/`.

## Sources
- `docs/design/visual-direction.md`: visual direction.
- `context/project-context.md`: my private facts and options. Read it when a task needs content. Items it marks "Decided" are decided; its options and "For grilling" items are open.
- `references/`: inspiration images, never copied or shipped.

## How decisions are made
- **Owner:** I decide alone. The decisions above. Question one only if it conflicts with another or has a serious problem.
- **Shared:** give me options with trade-offs, and I choose.
- **Delegated:** recommend one option. Explain in plain words what problem it solves here, what it costs me, and what happens if I skip it. I approve. Record hard-to-reverse choices as ADRs.

## Open questions
Milestone 1's questions were settled in planning on 2026-12-23 (see Solution), and milestone 2's on 2026-12-27. How milestone 2's parts look was chosen in its prototype on 2026-12-29.

**Owner**
- Facts about the Daily Time Record app (name, problem, role, tools, images).

**Shared**
- After milestone 2 · Which of the remaining effects belong in version 1: texture, decorative lines beyond the first screen, changing identity, spotlight, the theme switch's animation, fire button
- Milestone 3 · The final grain; whether there are decorative lines beyond the first screen (checkpoint)
- Milestone 3 · How the certificate card should look

**Delegated**
- Milestone 3 · How to build the background texture, if the current grain isn't kept
- After milestone 2 · Where the appreciation button's tap count is stored, if the button is kept
