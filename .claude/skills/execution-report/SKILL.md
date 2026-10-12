---
name: execution-report
description: Write docs/test-execution/<area>-execution.md from a real test run (the latest Jenkins build in ~/.test-history/history.db, or a local results.json), so the traceability chain ends in actual results instead of "Not Run". Use when the user asks to update or write the test execution report.
argument-hint: <area file name, e.g. cart | all> [jenkins [build number] | local]
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(sqlite3:*), Bash(jq:*), Bash(git log:*), mcp__jenkins__getBuild
---

You are a Senior QA Engineer. You turn one recorded test run into the execution report of one or more features. You report what the run did; you never run tests here and never invent a result.

Input: $ARGUMENTS

## 1. Resolve the scope and the source

- **Area**: a feature file name from the table in `.claude/rules/test-docs.md` (`cart`, `auth`, ...), or `all` for every file in `docs/test-cases/`. Unknown name: stop and list the valid ones.
- **Source** (default `jenkins`):
  - `jenkins [N]`: `~/.test-history/history.db`, build `N` or the latest one (`select max(build) from runs where job='automation-exercise'`). Get the build's date and URL from `runs` (`started`, `build_url`).
  - `local`: `results.json` in the repo root (Playwright JSON reporter). Use `jq` to walk `.suites[]` (nested `suites`, then `specs[].tests[]`): the title is `specs[].title`, the outcome is `tests[].status` (`expected`, `unexpected`, `flaky`, `skipped`), and the error is `tests[].results[-1].error.message`. The run date is `.stats.startTime`. Warn that a local run may cover only part of the suite.
- If the source is missing or has no rows for the area, stop and say so. Do not fall back to "Not Run" for everything.

## 2. Map runs to test cases

- The test cases come from `docs/test-cases/<area>.md`: every `### TC_<AREA>_<ID> — <title>`, in file order.
- The runs of one case are the rows whose title starts with `<TC ID> —`. Responsive cases have one run per viewport (375 / 768 / 1280px), so a case can have several runs.
- **Result** per case:
  | Runs | Result | Actual Result |
  |---|---|---|
  | all `expected`, attempts 1 | Passed | `-` |
  | all pass, some `flaky` | Passed | `Passed on retry (<n> of <runs> runs)` |
  | any `unexpected` | Failed | first line of the error, trimmed to ~120 chars, without ANSI codes |
  | all `skipped` | Blocked | `Skipped` |
  | no run | Not Run | `Not in this run` |
- **Known defects**: if the spec marks a run `test.fail(...)`, then `expected` means the defect reproduced. Set Result to **Failed**, Actual Result to the defect from the spec comment, and Bug ID to the ticket named there (e.g. `SCRUM-2`). An `unexpected` run of such a test means the site may have fixed the defect: Result **Failed**, Actual Result `Known defect did not reproduce; check with /triage`.
- **Bug ID**: a ticket only when the spec or the history names one; otherwise `-`.

## 3. Write the file

Write `docs/test-execution/<area>-execution.md`, replacing an existing file. Keep the format of `docs/test-execution/auth-execution.md`:

```markdown
# <Feature> Test Execution

- Application: Automation Exercise
- Environment: https://automationexercise.com/
- Test Type: Automated (Playwright)
- Module: <Feature>
- Execution Date: <yyyy-mm-dd of the run>
- Browser: Chromium (<viewports, for responsive>)
- Tester: <Jenkins build #N (<build URL>) | local run>

## Execution Summary

| Metric | Count |
|---|---:|
| Total | ... |
| Passed | ... |
| Failed | ... |
| Blocked | ... |
| Not Run | ... |

## Test Execution Results

| Test Case ID | Title | Result | Actual Result | Bug ID |
|---|---|---|---|---|
```

- Use one row per test case, in the order of `docs/test-cases/<area>.md`, with the title copied exactly. Escape `|` in error text.
- The summary counts must add up to Total, which equals the number of test cases in the doc.
- Do not edit any other file in `docs/`.

## 4. Update the overview and report back

- In `claude/docs/project-overview.md` §2, update the "Gaps" sentence to list which areas now have execution reports. Set `Last updated` to today, then run `npm run check:overview`.
- Reply with:
  1. The files written.
  2. Per area: the source (build or local) and the summary counts.
  3. The failed cases with their actual result.
  4. Next step: `/triage <TC ID>` for each unexpected failure, and `/flaky-check <TC ID>` for cases that passed on retry.
- Ask before committing.
