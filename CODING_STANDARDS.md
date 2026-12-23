# Coding standards

Rules the reviewer applies to every pull request. Each one is a judgement call that no automatic check can make. Mechanical rules live in the checks that `npm run check` runs.

## Tests get their expected values independently

A test states its expected value literally, or reads it from the source of truth (a config file such as `vercel.json`, a content file in `src/content/`). It never gets the expected value through the code it is testing.

**Why:** if the expected value comes from the code under test, a bug there makes the code and the test agree, and the test passes while proving nothing.

**Example:** the content security policy test reads the policy from `vercel.json` itself, not from `vercel-headers.ts`, the module the preview server uses to send it.
