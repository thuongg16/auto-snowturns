import { test, expect } from '../../fixtures/test-fixtures';
import { createAccountViaApi, generatePassword, generateUniqueEmail } from '../../utils/helpers';

// docs/test-cases/auth.md — Section 1 (Happy: TC_AUTH_002), Section 2 (Negative: N05-N08),
// Section 3 (Edge: E01, E02)

test.describe('login with a registered account', () => {
  let name: string;
  let email: string;
  let password: string;

  // Registration itself isn't under test here, so the account is created via
  // the API only (fast, no extra page loads on the shared site). The browser stays
  // logged out, so each test performs its own login attempt against a known,
  // pre-existing account.
  test.beforeEach(async ({ request }) => {
    name = 'QA Login Test';
    email = generateUniqueEmail('auth_login');
    ({ password } = await createAccountViaApi(request, name, email));
  });

  test('TC_AUTH_002 — Login with valid credentials', { tag: ['@smoke', '@critical'] }, async ({ page, homePage, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(email, password);

    await expect(page).toHaveURL(/automationexercise\.com\/?$/);
    await homePage.expectLoggedInAs(name);
    await homePage.expectLoggedInMenu();
  });

  test('TC_AUTH_N06 — Login with a registered email and an incorrect password', { tag: ['@critical'] }, async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(email, 'WrongPassword1!');

    await expect(page).toHaveURL(/\/login$/);
    await loginPage.expectLoginError();
  });

  test('TC_AUTH_E01 — Login with the registered email in different letter case', async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(email.toUpperCase(), password);

    await expect(page).toHaveURL(/\/login$/);
    await loginPage.expectLoginError();
  });

  test('TC_AUTH_E02 — Login with leading and trailing whitespace in the email field', async ({
    page,
    homePage,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(`  ${email}  `, password);

    await expect(page).toHaveURL(/automationexercise\.com\/?$/);
    await homePage.expectLoggedInAs(name);
  });
});

test.describe('login without a matching account', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('TC_AUTH_N05 — Login with an unregistered email and password combination', { tag: ['@critical'] }, async ({
    page,
    loginPage,
    homePage,
  }) => {
    await loginPage.login(generateUniqueEmail('no_such_user'), 'RandomPass999!');

    await expect(page).toHaveURL(/\/login$/);
    await loginPage.expectLoginError();
    await homePage.expectLoggedOut();
  });

  test('TC_AUTH_N07 — Login with an unregistered email', async ({ page, loginPage }) => {
    await loginPage.login(generateUniqueEmail('unregistered'), generatePassword());

    await expect(page).toHaveURL(/\/login$/);
    await loginPage.expectLoginError();
  });

  test('TC_AUTH_N08 — Login with missing required credentials', async ({ page, loginPage }) => {
    await loginPage.submitLoginForm();

    await expect(page).toHaveURL(/\/login$/);
    const isEmailFieldValid = await loginPage.isLoginEmailValid();
    expect(isEmailFieldValid).toBe(false);
  });
});
