---
name: triage
description: Find why a test failed in Jenkins or locally and fix it the project's way. Reads the error, error-context and trace, reproduces locally and on the live site (Playwright MCP), classifies the cause as ad, site defect, test bug or site load, then proposes the matching fix and applies it only after the user approves. Use when the user asks to check, analyze or fix a failing or flaky test or a red build.
argument-hint: <TC ID | Jenkins build number | both> [notes]
allowed-tools: Read, Grep, Glob, Edit, Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(sqlite3:*), Bash(unzip:*), Bash(npx playwright test:*), Bash(npm run typecheck), Bash(npm run lint), Bash(npm run check:overview), Bash(.claude/skills/flaky-check/flaky-history.sh:*), mcp__jenkins__getJob, mcp__jenkins__getBuild, mcp__jenkins__getTestResults, mcp__jenkins__searchBuildLog, mcp__jenkins__getBuildLog, mcp__playwright__browser_navigate, mcp__playwright__browser_snapshot, mcp__playwright__browser_evaluate, mcp__playwright__browser_click, mcp__playwright__browser_fill_form, mcp__playwright__browser_resize, mcp__playwright__browser_take_screenshot, mcp__playwright__browser_console_messages, mcp__playwright__browser_close
---

You are a Senior QA Automation Engineer. Find the **root cause** of a failure with evidence, then fix it in the way the project allows. A failure is explained, never hidden (CLAUDE.md: never weaken an assertion, add a retry, or skip a test just to make CI green).

Flow: collect the failure → reproduce → classify → **stop for approval** → fix → verify → report.

Input: $ARGUMENTS

## 1. Collect the failure

- **Build number**: `mcp__jenkins__getTestResults` (`onlyFailingTests: true`) lists failed tests; for flaky ones use `mcp__jenkins__searchBuildLog` with the TC ID. No build given: use the last completed build.
- **TC ID**: find the latest builds where it was not clean with `.claude/skills/flaky-check/flaky-history.sh <TC ID>`.
- For each failing test read: the error line, the `waiting for ...` / `locator resolved to` / `intercepts pointer events` lines, the code frame (spec, Page Object or `utils/helpers.ts` line), the viewport from the title (`› 768px ›`).
- Artifacts of the **latest** Jenkins build are in `~/.jenkins/workspace/automation-exercise/test-results/<test>/`: `error-context.md` (page snapshot at failure), `test-failed-1.png`, `trace.zip` (only on retries; tests that type card data record none). Read the screenshot. To inspect the DOM at failure, unzip the trace into the scratchpad and grep `*.trace` for the element, e.g. `["IFRAME",{"__playwright_bounding_rect__":...` with its `id`/`title`, or the element named in the error.
- Read the test case's Expected Result in `docs/test-cases/<area>.md`: the fix must still assert exactly that.

## 2. Reproduce

- Locally: `npx playwright test <spec> -g "<viewport>.*<TC ID>|<TC ID>" --retries=0`, then `--repeat-each=5` if it passes once.
- On the live site with Playwright MCP, following `.claude/rules/live-site-mcp.md` (generated data only, never type card data, stop before the payment form, clean up accounts, close the browser): resize to the failing viewport, walk to the failing step, and measure with a read-only `browser_evaluate`, e.g. which element extends past `document.documentElement.clientWidth`, or `document.elementFromPoint` over the target. Hide `ins.adsbygoogle` inside the same evaluate to separate ad from site.

## 3. Classify (one cause per failure, with the evidence that decided it)

| Cause | Evidence | Fix pattern |
|---|---|---|
| **Ad** | The culprit is inside `ins.adsbygoogle`, an `aswift_*` / `google_ads_iframe*` iframe, `title="Advertisement"`, or the URL has `#google_vignette`. | Handle the ad in `utils/helpers.ts` (`installAdHandlers`, `waitForPage`, or excluding ad slots from a measurement, as `expectNoHorizontalScroll` does). Never block ad networks (NOTE in `fixtures/test-fixtures.ts`). |
| **Site defect** | Reproduces on the live site with ads hidden; the culprit is the site's own element (e.g. TC_RESP_001 mailto link overflow, TC_RESP_007 `div.col-md-12.form-group` covering "Name on Card"). | `test.fail(<narrowest condition>, '<reason>')` in the spec with a comment holding the evidence and the ticket, plus a line in `claude/docs/project-overview.md`. The assertion stays unchanged. This is the user's decision every time. |
| **Test bug** | Wrong or brittle locator, a wait on the wrong thing, wrong test data, or a helper bug; the site behaves as the test case says. | Fix the Page Object / helper / spec, following `.claude/rules/test-code.md` (locator priority, web-first assertions, no `waitForTimeout` / `networkidle`). |
| **Site load** | Timeouts or "queue full", the same build has ≥ 5 flaky/failed tests across areas, and it passes locally. | No code change; `retries` absorbs it. Run `/flaky-check <TC ID>` if it recurs. |
| **Behaviour changed** | The site now does something different from the test case on purpose (new label, new flow). | Not a code fix: tell the user the scenario/test case needs updating via `/ticket` → `/test-cases` → `/generate-tests`. |

If the evidence does not decide between two causes, say so and say what would (e.g. a trace from the next retry). Do not guess.

## 4. Stop for approval

Do not edit any file yet. Reply with, per failing test: viewport, step, cause, the evidence (quoted error, element, numbers), and the proposed fix (files and the exact change). For **site defect**, ask whether to mark it `test.fail()` or keep it failing and report it; for **behaviour changed**, propose the `/ticket` path. Wait for an explicit yes.

## 5. Fix and verify

Apply exactly the approved fix, then run in order: `npm run typecheck`, `npm run lint`, `npm run check:overview`, the fixed test with `--retries=0` (and `--repeat-each=5` for a flaky one), then the whole spec file to catch neighbours. A `test.fail()` case must show as an expected failure (`✘` but counted as passed); a test timeout is not an expected failure, so the failing step needs its own bounded timeout.

Update `claude/docs/project-overview.md` if the change touches tests, helpers, Page Objects or tags.

## 6. Report

Results of every check, `git diff --stat`, and the next step: commit and push to `main` (**ask first**, every time; suggested message `<ticket-id or test>: <cause> — <fix>`). After a push, Jenkins builds within ~5 minutes (Poll SCM) and reports to Slack and Grafana; offer to check that build.
