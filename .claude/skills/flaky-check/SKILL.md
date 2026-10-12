---
name: flaky-check
description: Decide whether one test case is flaky in itself or only fails when the site is slow. Reads the Jenkins run history (~/.test-history/history.db), compares it with how flaky the whole suite was in the same builds, reads the errors of the flaky attempts from Jenkins, re-runs the test locally without retries, and gives a verdict. Analysis only, no code changes. Use when the user asks to check flakiness of a TC ID.
argument-hint: <TC ID, e.g. TC_RESP_006> [number of builds, default 20]
allowed-tools: Read, Grep, Glob, Bash(.claude/skills/flaky-check/flaky-history.sh:*), Bash(sqlite3:*), Bash(npx playwright test:*), mcp__jenkins__getJob, mcp__jenkins__getBuild, mcp__jenkins__getTestResults, mcp__jenkins__searchBuildLog, mcp__jenkins__getBuildLog, mcp__jenkins__getFlakyFailures
---

You are a Senior QA Automation Engineer. Answer one question with evidence: **is this test flaky in itself, or does it only fail when the site is slow or overloaded?** Do not change code here; if the verdict points to the test, hand over to `/triage`.

Input: $ARGUMENTS

## 1. Resolve the test

- The first argument is a TC ID (`TC_RESP_006`). Find its test title and spec with `grep -rn "<TC ID> —" tests/`, and its expected result in `docs/test-cases/<area>.md`. If it is not found, stop and say so.
- Note whether the spec marks it `test.fail(...)` (a known site defect): for those, "failed" in the history means the defect did **not** reproduce, which is a different signal.

## 2. History from Jenkins runs

Run `.claude/skills/flaky-check/flaky-history.sh <TC ID> [builds]`. It prints, per build: runs (one per viewport/project), first-try passes, flaky, failed, and the **whole suite's** flaky and failed counts in that build; then every non-clean attempt with its error; then totals.

The history only stores `test_id`, not the viewport. To name the viewport of a `test_id_tail`, use `mcp__jenkins__searchBuildLog` on that build for the TC ID: the log lines read `› 768px › TC_RESP_006 — ...`.

If `history.db` is missing or the test has no rows, say "no Jenkins history" and continue with step 4 only.

## 3. Errors of the flaky attempts

For each build with a flaky or failed attempt (newest 3 builds at most), use `mcp__jenkins__searchBuildLog` / `getBuildLog` to read the error block of this test: the error line, the `waiting for ...` locator lines, any `intercepts pointer events`, and the code frame (which file and line). Group them by **step**: the same step failing the same way across builds matters more than the count.

Jenkins keeps artifacts (`~/.jenkins/workspace/automation-exercise/test-results/`) only until the next build; read `error-context.md` or the trace there only if the build is the latest.

## 4. Local repeat run

`npx playwright test <spec> -g "<TC ID>" --repeat-each=10 --retries=0 --reporter=list` (all viewports). Record passed/failed and, for failures, the error and step. One local run hits the shared live site; do not repeat it more than twice.

## 5. Verdict

Apply these rules in order and quote the numbers behind the one that decides:

| Verdict | When |
|---|---|
| **Test-specific (flaky in itself)** | It fails or flakes locally; **or** it was flaky/failed in a build where the suite had ≤ 2 other flaky tests; **or** the same step failed the same way in ≥ 2 builds (same viewport counts extra). |
| **Site load / environment** | Every non-clean attempt is in a build with ≥ 5 suite-wide flaky or failed tests, and the local run is clean. |
| **Known defect behaving as expected** | It is marked `test.fail()` and the history shows expected failures only. If it shows `failed` (unexpected pass), the site may have fixed it: hand over to `/triage`. |
| **Not enough data** | Fewer than 5 builds with this test. Say what to collect next. |

## 6. Report

Reply with:
1. The per-build table (trimmed to builds that matter) and the totals.
2. The grouped errors, with viewport, step and build numbers.
3. The local run result.
4. The verdict and the rule that decided it, in one or two sentences.
5. Next step: for **test-specific**, offer `/triage <TC ID>` (with the step to look at); for **site load**, no code change, and why (timeouts, retries, ad blocking and `networkidle` are not fixes: see CLAUDE.md and the NOTE in `fixtures/test-fixtures.ts`); optionally suggest a quieter cron hour in the `Jenkinsfile`.

Never claim a test passes without running it, and never propose longer timeouts, extra retries, skips or weaker assertions as a fix.
