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

## A check fails on what it doesn't cover

When a test or check filters, limits or lists what it looks at, anything left out fails or is reported. The reviewer names what each filter leaves out.
