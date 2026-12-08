# Project overview (AI context)

Read this first when planning. It summarizes what exists so you can open only the files a task needs.
Last updated: 2026-12-08. Updated by `/ticket`, `/test-cases` and `/generate-tests`, and by any other change to features, tests, Page Objects, tags, commands or CI. `npm run check:overview` (run in CI) verifies the counts, tags and Page Object list, and that spec titles match `docs/test-cases/` and `@critical` matches `Priority: High`.

## 1. What this project is

- QA automation portfolio for https://automationexercise.com/, a public demo e-commerce site (not ours; ad-heavy; sometimes "queue full" under load).
- Stack: Playwright `^1.63` + TypeScript (strict), Page Object Model, Playwright fixtures, ESLint (`eslint-plugin-playwright`).
- Two test types: UI (project `chromium`) and API (project `api`, `tests/api/` only).

## 2. Feature inventory

One file name per feature across docs and tests (see `.claude/rules/test-docs.md`).

| Feature file | Area | Scenarios | Test cases | Automated tests | Page Objects used |
|---|---|---:|---:|---:|---|
| `auth.md` | AUTH | 14 | 16 | 16 | login, account, home |
| `products.md` | PROD | 10 | 10 | 10 | products, product-detail |
| `cart.md` | CART | 5 | 5 | 5 | products, cart, added-to-cart-modal |
| `checkout.md` | CHECKOUT | 4 | 4 | 4 | cart, checkout, payment, order-confirmation |
| `contact-us.md` | CONTACT | 3 | 3 | 3 | contact-us |
| `newsletter.md` | NEWS | 3 | 3 | 3 | subscription (component) |
| `api.md` | API | 15 | 16 | 16 | none (request API) |
| `responsive.md` | RESP | 8 | 16 | 16 | home, products, product-detail, cart, login, account, checkout, payment, contact-us (at 375 / 768 / 1280px) |
| `e2e.md` | E2E | 1 | 1 | 1 | home, login, account, products, product-detail, cart, checkout, payment, order-confirmation |

`tests/e2e/` holds the one customer-journey test (TC_E2E_001: register, log out, log in, add to cart, check out, pay, delete the account; own account, no `authTest`). Plus `tests/home.spec.ts` (1 smoke test, no TC ID). Every documented test case is automated. A scenario can have more than one case.

Responsive tests (`tests/responsive/`) run each case at 375 / 768 / 1280px. Known site defects at 768px are marked `test.fail()` with the evidence in the spec (SCRUM-2): TC_RESP_001 (`/contact_us` e-mail link overflows) and TC_RESP_007 (payment form fields overlap); an unexpected pass means the site fixed it and the marker must be removed. Gaps: `docs/test-execution/` has only `auth-execution.md` (all "Not Run"; fill it from a real run with `/execution-report`); `docs/user-flows/` is empty.

## 3. Code map

**Page Objects** (`src/pages/`, public methods):

| File | Methods |
|---|---|
| `base.page.ts` | abstract parent of every Page Object: protected `page`, protected `open(path)` (goto with `domcontentloaded`, used by each page's `goto`), protected `expectAllWithinViewport`. Locators of every Page Object are `private`: specs call methods only |
| `home.page.ts` | goto, goToSignupLogin, goToProducts, goToCart, goToDeleteAccount, logout, expectLoggedInAs, expectLoggedOut, expectAccountLinksVisible, expectLoggedInMenu, expectMenuLinksOpenTheirPages, expectMenuLinksWithinViewport, gapBelowHeader |
| `login.page.ts` | goto, login, submitLoginForm, startSignup, expectLoginError, expectSignupError, expectNoSignupError, expectLoginFormVisible, isLoginEmailValid, isSignupEmailValid, expect{LoginForm,SignupForm,LoginError}WithinViewport |
| `account.page.ts` | fillAccountDetails, createAccount, submitAccountForm, expectAccountCreated, expectAccountNotCreated, expectAccountDeleted, expectAccountForm, expectNoAccountForm, expectFormWithinViewport, continueToHome |
| `products.page.ts` | goto, search, openCategory, openBrand, viewProduct, addProductToCart, cardName, cardPrice, cardAddToCart, cardViewProduct, expectHeading, expectProductsListed, expectProductCount, productCount, cardBoxes, expectCategoryAndBrandPanels, expectSearchFormWithinViewport |
| `product-detail.page.ts` | goto, addToCart, openReviewForm, submitReview, submitEmptyReview, expectProductDetails, expectReviewSubmitted, expectReviewNotSubmitted, expectWriteReviewTabWithinViewport, expectReviewFormWithinViewport |
| `cart.page.ts` | goto, removeProduct, clear, proceedToCheckout, expectProductCount, expectEmpty, expectCheckoutLoginGate, goToLoginFromCheckoutGate, expectCheckoutLoginGateWithinViewport |
| `checkout.page.ts` | placeOrder, expectCheckoutDetails, expectOrderFormWithinViewport |
| `payment.page.ts` | fillPaymentDetails, pay, expectFormWithinViewport |
| `order-confirmation.page.ts` | expectOrderPlaced, expectOrderNotPlaced, expectActionsAvailable, downloadInvoice |
| `contact-us.page.ts` | goto, submit, expectSubmitted, expectNotSubmitted, isEmailValid, expectFormWithinViewport |
| `components/added-to-cart-modal.component.ts` | waitUntilVisible, goToCart, continueShopping, expectAddedConfirmation, expectClosed, expectModalWithinViewport, expectViewCartWithinViewport, expectContinueShoppingWithinViewport |
| `components/subscription.component.ts` | subscribe, expectSubscribed, expectNotSubscribed, isEmailValid, expectFormWithinViewport, expectSuccessMessageWithinViewport |

**Fixtures**: `fixtures/test-fixtures.ts` exposes each page as a fixture (`homePage`, `loginPage`, `accountPage`, `productsPage`, `productDetailPage`, `cartPage`, `checkoutPage`, `paymentPage`, `orderConfirmationPage`, `contactUsPage`). Specs import `test`/`expect` from here. `authTest` adds a logged-in session shared per worker (one account per worker, login once; fixture `account`), used by `tests/checkout/` (login is setup there). It also holds the note explaining why ad blocking was reverted.

**Helpers** (`utils/helpers.ts`): `generateUniqueEmail`, `generatePassword`, `buildPaymentDetails`, `getNewUserDetails`, `registerNewUser` (UI), `registerNewUserViaApi` (fast setup, logged in), `createAccountViaApi` (API only, stays logged out), `buildApiAccountPayload`, `addFirstProductToCartAndCheckout`; ads: `installAdHandlers`, `waitForPage`; responsive: `RESPONSIVE_VIEWPORTS`, `expectNoHorizontalScroll`, `expectWithinViewport`.

**Tags**: `@smoke` (10 tests: home, TC_AUTH_002, TC_AUTH_004, TC_PROD_004, TC_CART_002, TC_CHECKOUT_002, TC_CHECKOUT_003, TC_CONTACT_001, TC_NEWS_001, TC_API_001) and `@critical` (the 31 cases with `Priority: High`). `@e2e` (1 test: TC_E2E_001, the customer journey with its own account; also `@critical`, not `@smoke` because it is slow). Scripts: `npm run test:smoke`, `npm run test:critical`, `npm run test:e2e`.

**Test data**: `test-data/users.json` (`newUser`, no password). Passwords are generated per account (`generatePassword`); payment details come from `buildPaymentDetails` (card number from the `TEST_CARD_NUMBER` secret, generated CVC/expiry), and the paying tests turn off trace/video/screenshot. **Secrets**: local git-ignored `.env` (template `.env.example`, loaded by `playwright.config.ts`); Jenkins credential `test-card-number` (Secret text); GitHub Actions secret `TEST_CARD_NUMBER`. **API reference**: `postman/automation-exercise-api.postman_collection.json` + `postman/environments/`.

**Config** (`playwright.config.ts`): `BASE_URL` env (default the live site), `fullyParallel`, `workers`: 2 local, 1 CI; `retries: 2` on CI only; timeouts 30s test / 5s expect; trace on first retry, screenshot and video on failure; reporters `html`, `list`, `json` → `results.json`, `junit` → `results.xml`.

## 4. Documentation chain

```
docs/test-plans/test-plan.md          scope, strategy, risks (one file)
  → docs/test-scenarios/<feature>.md  <AREA>-Sxx: what to test, + coverage summary table
    → docs/test-cases/<feature>.md    TC_<AREA>_001 / _N01 / _E01: steps + expected result
      → tests/<feature>/*.spec.ts     test title starts with the TC ID; header comment cites the doc section
        → docs/test-execution/<feature>-execution.md
```

Formats and ID rules: `.claude/rules/test-docs.md`. Code standards: `.claude/rules/test-code.md`.

## 5. AI workflow (current state)

| Step | Tool | Status |
|---|---|---|
| Test plan | `/plan-playwright <url>` | exists only in `~/.claude/commands/` (not in repo) |
| Requirement → scenarios | `/ticket <url or text>`: report + scenario change plan in `claude/tickets/`, then after approval creates branch `feature/<username>-<title>-<ticket-id>` and edits `docs/test-scenarios/` | done |
| Scenarios → test cases | `/test-cases [report \| ticket ID]`: on the ticket branch, test case change plan appended to the report, then after approval edits `docs/test-cases/` + traceability table | done |
| Test cases → code | `/generate-tests [report \| ticket ID \| TC IDs]`: on the ticket branch, code change plan appended to the report, then after approval writes specs/Page Objects and runs typecheck, lint and the new tests | done |
| Review | `standards-reviewer` subagent (`.claude/agents/`, read-only; review-only rules of `test-code.md`), run by `/generate-tests` after the tests pass; built-in `/code-review` | done |
| Execution report | `/execution-report <area \| all> [jenkins [build] \| local]` (`.claude/skills/execution-report/`): latest Jenkins build (`history.db`) or `results.json` → `docs/test-execution/<area>-execution.md` | done |
| Run tests | `npx playwright test`, CI | done |
| Failure analysis | `/triage <TC ID \| build>` (`.claude/skills/triage/`): error, trace and live-site reproduction → cause (ad / site defect / test bug / site load / changed behaviour) → fix after approval; `/flaky-check <TC ID>` (`.claude/skills/flaky-check/`, script `flaky-history.sh` over `~/.test-history/history.db`): flaky in itself vs site load, no code changes | done |
| Ticket end to end | `/do-ticket [Jira key]` (`.claude/skills/do-ticket/`): assigned Jira ticket → `/ticket`, `/triage` or a Jenkins run → Slack thread reply + Grafana check → Jira comment and Done after the user's yes | done |

Live-site checks in `/ticket`, `/test-cases` and `/generate-tests` are delegated to the `live-site-checker` subagent (`.claude/agents/`, Playwright MCP only), so page snapshots stay out of the main context.

Claude Code hooks (`.claude/settings.json`): after each Edit/Write of a `.ts`/`.js`/`.mjs` file, ESLint runs on it and errors go back to Claude; before Claude stops with changes under `tests/`, `src/`, `docs/`, `fixtures/`, `utils/` or `claude/docs/`, `npm run check:overview` runs. Permissions `ask` before `git commit` and `git push`, whatever local allow rules say; Jenkins `triggerBuild` and Slack `slack_send_message` run without a prompt.

Human approval gates: scenario plan, test cases, code review, commit/push. Git rules: `.claude/rules/git.md`.

## 6. Quality gates (source of truth)

| Check | Local | GitHub Actions (push/PR to main) | Jenkins (daily ~08:xx + manual) |
|---|---|---|---|
| Type check | `npm run typecheck` | yes | yes |
| Lint | `npm run lint` | yes | yes |
| Overview up to date | `npm run check:overview` | yes | yes |
| Tests | `npm test` | yes | yes |

## 7. CI and reporting (Jenkins, local machine)

- `Jenkinsfile` triggers: daily `cron('H 8 * * *')`, and `pollSCM('H/5 * * * *')` so every push to `main` is built within ~5 minutes (Jenkins is on localhost, so no GitHub webhook); each build reports to Slack and Grafana. A trigger change takes effect after the first build that runs the new Jenkinsfile.
- `Jenkinsfile`: `npm ci` → type check → lint + overview check → install browsers → `npx playwright test` chosen by the `TEST_SCOPE` parameter (`important` default = `@critical|@smoke` with responsive tests at 375px only, 35 of 105 tests, used by the daily and push builds; `feature` = only the `TEST_FILTER` folder or title pattern; `smoke`; `all`) → post: archive report, `publishHTML` (tab `PlaywrightReport`), `junit`, `node utils/report.js`, `slackSend`.
- `utils/report.js`: reads `results.json`; (1) appends the run to SQLite `~/.test-history/history.db` (tables `runs`, `tests`); (2) writes `slack-attachments.json` (per-test cells with a deep link `PlaywrightReport/index.html#?testId=<id>`).
- Slack channel `#qa-results`. Grafana `http://localhost:3000`, dashboard "Playwright test history" (`grafana/dashboard.json`), data source SQLite. Details: `claude/docs/grafana.md`.
- Jenkins runs at `localhost:9090` with CSP relaxed by `~/.jenkins/init.groovy.d/relax-csp.groovy`; links work only on this machine.
- Jenkins MCP: plugin `mcp-server` (needs Jenkins ≥ 2.541.3) serves `http://localhost:9090/mcp-server/mcp`. Claude Code reaches it as the `jenkins` MCP server, registered in **local** scope (`~/.claude.json`, not `.mcp.json`) because its header carries the API token. Register once per machine from `.env` (`JENKINS_USER` = Jenkins user ID, `JENKINS_API_TOKEN`): `set -a; . ./.env; set +a; claude mcp add --scope local --transport http jenkins http://localhost:9090/mcp-server/mcp --header "Authorization: Basic $(printf '%s:%s' "$JENKINS_USER" "$JENKINS_API_TOKEN" | base64)"`. Read tools (`getBuild`, `getBuildLog`, `getTestResults`, ...) are free; `triggerBuild` / `replayBuild` / `rebuildBuild` need the user's yes every time (each build posts to Slack).

## 8. Folder guide

| Path | Contents | Edit? |
|---|---|---|
| `docs/` | Manual QA docs (above) | only when asked or via an approved plan |
| `tests/`, `src/pages/`, `fixtures/`, `utils/`, `test-data/` | Test framework | yes, following the rules |
| `claude/docs/` | Docs for/by Claude (this file, `grafana.md`) | yes |
| `claude/tickets/` | `/ticket` reports | written by `/ticket` |
| `.claude/rules/`, `.claude/commands/`, `.claude/skills/`, `.claude/agents/`, `.claude/settings.json` | Rules, commands, skills, subagents, shared permissions and hooks | yes |
| `.mcp.json` | Project MCP servers for Claude Code: `playwright` (`@playwright/mcp`, an interactive browser used by `/ticket`, `/test-cases` and `/generate-tests` to check behaviour and locators on the live site, and for debugging UI failures; rules in `.claude/rules/live-site-mcp.md`; not used by the test suite or CI), and `atlassian` (official Atlassian Rovo MCP server, `https://mcp.atlassian.com/v2/mcp`, Jira Cloud only; `/ticket` reads Jira issues, comments, attachments and linked Confluence pages through it, read-only, with the `curl` + `JIRA_TOKEN` path as fallback; each user logs in once via `/mcp`), and `slack` (official Slack MCP server, `https://mcp.slack.com/mcp`, OAuth with Slack's public client ID, callback port 3118; reads `#qa-results` and replies in the Jenkins build thread; posting rules in `CLAUDE.md`; needs the workspace admin to approve the Slack MCP integration, each user logs in once via `/mcp`), and `context7` (`@upstash/context7-mcp`, current docs for Playwright, TypeScript and ESLint APIs; no login) | yes |
| `grafana/` | Dashboard JSON | yes |
| `playwright-report/`, `test-results/`, `results.*`, `slack-attachments.json`, `.playwright-mcp/` | Generated, git-ignored | no |
