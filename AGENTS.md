## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for deymdotdev/portfolio. Read and write them with the commands in `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels as-is (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Project docs

Each fact has one home: point to it instead of copying it, because copies drift.

- docs/project-brief.md: my problem, goals, decisions, constraints and open questions. Read it before planning or any decision.
- docs/design/visual-direction.md: visual direction (see Visual design).
- context/project-context.md: my private facts and options (see Private sources).
- CODING_STANDARDS.md: the rules a reviewer applies to every pull request. Read it before writing or reviewing code.

The brief wins on goals, scope and constraints. The newest spec wins on the details of what it covers. If they disagree, tell me. If a ticket or spec says something about the site that the code contradicts, tell me before building on it. When I change something a ticket or spec agreed, comment the new values on both before the next push.

## Visual design

For design work, read docs/design/visual-direction.md first. It sets the direction. It is not a spec or a feature list.

- Agreed choices are in the spec and the ticket. Follow them on specifics.
- An idea that is only in a conversation or a reference image is not approved. Ask before building it.
- references/ holds design references. Borrowing a reference's layout and measurements is fine. Never copy its images, words, code or logos, or ship them in the site.
- If a request conflicts with the direction, say so and explain the trade-off. Don't resolve it silently.
- Before you ask me to approve a photo or a drawing, look at close-ups of its faces and edges, in each mode and state.
- Values for a spec or ticket are measured on the prototype's rendered page: another style can overrule the number in its code.
- Change visual-direction.md only after I agree.

## Private sources

- context/ holds my private sources: my context file, portrait candidates and documents. Read them when a task needs them.
- This repo is public, and its history keeps whatever was pushed. Never copy personal details, file paths or anything from the context file's "Keep private" list into committed files, issues, pull requests or commit messages.
- Never commit anything from context/. The only exceptions go through a ticket I approved: the contact details the site shows and the final resume. No place names in their file names or alt text. Before a photo, video or PDF goes into public/, remove its metadata, which can hold a location, a name or file paths, and compress a photo. Then run `npm run check:public`, which checks everything in public/, before you commit.
- Screenshots, videos and demos use made-up data only, because real client and employee data is confidential. Capstone screenshots and video come only from the files I approved, made from the capstone's demo copy.

## Tools and dependencies

Before adding a tool, explain what problem it solves here and wait for my OK. A tool here means a new dependency, an outside service or a CI action. Using what's already installed needs no approval. I have to be able to explain and maintain everything in this project.

## Checks

Name the whole test file, such as `tests/projects.spec.ts`: a shorter filter also matches the folder path and can run every test. Before each push, run the tests for what changed and npm run check:code. Don't run the full suite locally. After each push, watch GitHub's checks until they finish. If one fails, fix it and push again. Report only when they're green, or stop and say what's blocking.

When a change adds or alters what a page shows, also run `tests/site.spec.ts`: it holds the accessibility checks.

Only one browser test run at a time on this computer, a reviewer's included. Two at once overload it, and tests run out of time.

Before each push, run code-review on the commits it hasn't covered yet. A commit that only applies its findings, and only in tests or comments, gets one reviewer, and another round only if that one finds something. Any change in `src/` gets the full review.

Build a preview for me into `dist/`, because test runs replace `test-dist/`. Give me the command to start it myself.

When a change touches swiping, scrolling or window height, give me a short list of things to try on my phone and tablet before you polish the tests and the pull request. The test browsers can't imitate all of it.

Before blaming a failed test on timing or load, repeat it on main and on the branch, and report both counts.

## Git and pull requests

- One ticket, one branch, one pull request into main.
- Every change goes through a pull request, docs too.
- Check the current branch before you commit. If it is ticket work and the branch is main, stop and tell me.
- A pull request title becomes the commit on main and a line in the release notes. Start titles and commit messages with their type: feat, fix, perf, refactor, test, docs, ci, build or chore. Then a lowercase summary of what changed, for a reader. Example: "feat: add hero section". Add ! after the type for a change that breaks something that used to work.
- Write pull request descriptions with the pr skill.
- Never merge a pull request, create a release or force-push. I review, merge and release myself, so nothing ships that I can't explain.
- A hook may block risky git commands with a BLOCKED message. Stop, tell me what you wanted to run and why, and never work around it.