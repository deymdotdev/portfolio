# Coding standards

Rules the reviewer applies to every pull request. Each one is a judgement call that no automatic check can make. Mechanical rules live in the checks that `npm run check` runs.

## Tests get their expected values independently

A test states its expected value literally, or reads it from the source of truth (a config file such as `vercel.json`, a content file in `src/content/`). It never gets the expected value through the code it is testing.

**Why:** if the expected value comes from the code under test, a bug there makes the code and the test agree, and the test passes while proving nothing.

**Example:** the content security policy test reads the policy from `vercel.json` itself, not from `vercel-headers.ts`, the module the preview server uses to send it.

## A test checks for the result it names

A test looks for the wanted result itself, on the element it names. "Something changed" is enough only when change is the behavior being tested. For each new test, the reviewer names one way to break the feature that the test would miss.

**Why:** a before-and-after comparison passes on any side effect, so the test can pass while the feature is broken.

**Example:** the sidebar focus ring test first passed when a neighbor's ring disappeared. It now looks for the ring's color beside the focused control.

## A new test is seen failing

Before a new test counts, break the feature it covers and see the test fail, in each browser it runs in. Break it in a separate copy, such as a git worktree, so that no broken file can be committed or reviewed. Name what was broken in the pull request description.

**Why:** a test that has only ever passed may not be able to fail.

**Example:** the test of the headline's lines passed in Safari's engine while the feature was broken. Looking into it showed that Safari never measured the headline with the site's own font.

## A test acts the way a visitor does

A test presses Tab, clicks and scrolls, and lets the browser do the rest. Where a test sets focus or scroll position by script, the reviewer names what that hides. A test that replaces another one covers at least as much.

**Why:** a script puts the page in a state the visitor may never get, so the test skips the step that is broken.

**Example:** the focus frame test first focused each control by script and centered it. It passed while Tab left the focus frame's bottom line below the window.

## A test waits for what the visitor would see

Before each next step, a test waits for the result of the last one: the page is there, the scroll has ended, the mark has moved. It waits for that state, never for a fixed time. For a scroll, use `scrollWith` or `waitUntilStill` from `tests/steps.ts`.

**Why:** a browser answers a moment after the key press. A test that goes on at once passes on a fast computer and fails on a busy one, or reads the state from before the step.

**Example:** a bottom bar test pressed the up arrow while the page was still gliding down. The two scrolls ran together, and the bar never came back.

## A CSS value is checked on the built site

A size, a fallback or a rounded value counts as checked only on the built site, where the Playwright tests run. A look at the dev server doesn't count. Measure an agreed distance between the things a visitor sees, such as text to picture. In the pull request description, report any spacing the ticket doesn't name.

**Why:** the build rewrites CSS. It shortens calculations and drops declarations it finds unnecessary, so the two can differ.

**Example:** the build dropped the bottom bar's fallback for browsers without `round()`, which was written as two declarations in a row. In an `@supports` block it stays.

## A shared size is set in one place

A size that both the code and a stylesheet need is set in one of them and handed to the other, for example as a CSS custom property. Tests still state the number literally (see the first rule).

**Why:** with two copies, a change to one leaves the other behind. Nothing fails, and the parts of the page drift apart.

**Example:** the number for where the portrait's picture starts stood in both the code and `portrait.css`. Now `sketch.ts` sets it, and `Portrait.tsx` hands it to the stylesheet.

## A check fails on what it doesn't cover

When a test or check filters, limits or lists what it looks at, anything left out fails or is reported. The reviewer names what each filter leaves out. Each thing left out is a finding: fix it, or give the owner the reason. A test that can't run is skipped with a reason, never passed. A test that needs a certain state, such as a dark page, first checks that it has it.
