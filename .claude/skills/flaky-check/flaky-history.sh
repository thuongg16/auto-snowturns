#!/usr/bin/env bash
# Per-build history of one test case from the Jenkins run history (~/.test-history/history.db,
# written by utils/report.js), next to how flaky the whole suite was in the same build.
#
# Usage: flaky-history.sh <TC ID> [number of builds, default 20]
#   e.g. flaky-history.sh TC_RESP_006 30
#
# One row per build. A test runs once per viewport/project, so "runs" can be > 1.
#   first_try  = passed on the first attempt
#   flaky      = failed, then passed on a retry
#   failed     = failed every attempt (for test.fail() cases: "unexpected" = the defect did not reproduce)
#   suite_flaky / suite_failed = the same counts for the whole suite in that build (all tests)
set -euo pipefail

TC="${1:-}"
LIMIT="${2:-20}"
DB="${TEST_HISTORY_DB:-$HOME/.test-history/history.db}"

if [[ ! "$TC" =~ ^TC_[A-Z0-9]+_[A-Z0-9]+$ ]]; then
  echo "usage: $0 <TC ID, e.g. TC_RESP_006> [builds]" >&2
  exit 2
fi
if [[ ! "$LIMIT" =~ ^[0-9]+$ ]]; then
  echo "builds must be a number" >&2
  exit 2
fi
if [[ ! -f "$DB" ]]; then
  echo "no run history at $DB (it is written by Jenkins builds via utils/report.js)" >&2
  exit 1
fi

echo "== $TC: last $LIMIT builds (job automation-exercise)"
sqlite3 -header -column "$DB" "
  SELECT t.build,
         substr(r.started, 1, 16)                                   AS started_utc,
         count(*)                                                   AS runs,
         sum(t.status = 'expected' AND t.attempts = 1)              AS first_try,
         sum(t.status = 'flaky')                                    AS flaky,
         sum(t.status = 'unexpected')                               AS failed,
         r.flaky                                                    AS suite_flaky,
         r.failed                                                   AS suite_failed
  FROM tests t JOIN runs r ON r.job = t.job AND r.build = t.build
  WHERE t.job = 'automation-exercise' AND t.title LIKE '${TC} %'
  GROUP BY t.build
  ORDER BY t.build DESC
  LIMIT ${LIMIT};"

echo
echo "== $TC: attempts that were not a clean first-try pass (newest first)"
sqlite3 -header -column "$DB" "
  SELECT t.build, substr(t.test_id, -8) AS test_id_tail, t.status, t.attempts,
         replace(substr(t.error, 1, 160), char(10), ' ') AS error
  FROM tests t
  WHERE t.job = 'automation-exercise' AND t.title LIKE '${TC} %'
    AND (t.status != 'expected' OR t.attempts > 1)
    AND t.build IN (SELECT DISTINCT build FROM tests WHERE job = 'automation-exercise'
                    ORDER BY build DESC LIMIT ${LIMIT})
  ORDER BY t.build DESC;"

echo
echo "== Totals over these builds"
sqlite3 -header -column "$DB" "
  WITH b AS (SELECT DISTINCT build FROM tests WHERE job = 'automation-exercise'
             AND title LIKE '${TC} %' ORDER BY build DESC LIMIT ${LIMIT})
  SELECT count(*) AS runs,
         sum(status = 'expected' AND attempts = 1) AS first_try,
         sum(status = 'flaky') AS flaky,
         sum(status = 'unexpected') AS failed,
         (SELECT count(*) FROM runs WHERE job = 'automation-exercise' AND build IN b AND flaky >= 5)
           AS builds_with_suite_flaky_ge_5
  FROM tests WHERE job = 'automation-exercise' AND title LIKE '${TC} %' AND build IN b;"
