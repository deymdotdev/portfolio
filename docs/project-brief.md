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
A milestone is one result someone can use: one main grilling session, one spec, its tickets and one version. It's a group of work, not a date.

One milestone at a time: grill it, build it, then choose the next. Later milestones can change.
- **Milestone 1, now:** foundation. Ends when a hiring manager can read my work and contact me, on any device. Project work is shown as text; images come in milestone 2.
- **Milestone 2, next:** page parts. Ends when a hiring manager can find and judge my projects quickly, on any device. Covers the hero, links, Projects section, sidebar, top bar, and the other sections chosen in milestone 1.
- **Candidates:** milestone 3, surface and images; milestone 4, sidebar character and appreciation button. I choose which effects belong in version 1 after milestone 2 is live.

## Before the site is sent
Live, version 1 and sent are three separate moments. Before I send the site to any company:
- at least one finished project besides the capstone is on the site;
- noindex is removed (a small ticket);
- the one-story check: resume, LinkedIn, GitHub and Credly describe me the same way;
- my GitHub profile has a README, and the portfolio repo is pinned;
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
- **Images and PDFs:** a photo or PDF has its metadata removed before it becomes public, and a photo is also compressed, because my photos carry location data and a PDF can carry my name, software and file paths.
- **Demo data:** screenshots and videos use made-up data only, because real client and employee data is confidential.
- **Cost:** free plans only, because this is a personal project with no budget.
- **Dependencies:** explain the problem a new one solves here, and wait for my OK.

## Solution
Decided in milestone 1 planning. The spec holds the decisions: milestone 1 spec, issue #__ (filled in once /to-spec publishes it). Terms are in `GLOSSARY.md`, and the hard-to-reverse choices are in `docs/adr/`.

## Sources
- `docs/design/visual-direction.md`: visual direction.
- `context/project-context.md`: my private facts and options. Read it when a task needs content. Items it marks "Decided" are decided; its options and "For grilling" items are open.
- `references/`: inspiration images, never copied or shipped.

## How decisions are made
- **Owner:** I decide alone. The decisions above. Question one only if it conflicts with another or has a serious problem.
- **Shared:** give me options with trade-offs, and I choose.
- **Delegated:** recommend one option. Explain in plain words what problem it solves here, what it costs me, and what happens if I skip it. I approve. Record hard-to-reverse choices as ADRs.

## Open questions
Milestone 1's questions were settled in planning on 2026-12-23 (see Solution).

**Owner**
- Facts about the Daily Time Record app (name, problem, role, tools, images).

**Shared**
- Milestone 2 · Projects section layout, How I work diagram, certificate card, placeholder look, sidebar presentation and scroll highlight, theme toggle
- Milestone 2 · Portrait: whether to use one, then which, for the hero and About
- Milestone 2 · The capstone's shot list, and where its video lives
- After milestone 2 · Which effects belong in version 1: texture, lines, portrait treatment, changing identity, spotlight, theme toggle animation, fire button
- Milestone 3 · Surface and images, including the final grain; whether decorative lines stay (checkpoint)
- Milestone 4 · The spotlight, if kept

**Delegated**
- Milestone 3 · How to build the background texture
- Milestone 4 · Where the appreciation button's tap count is stored
