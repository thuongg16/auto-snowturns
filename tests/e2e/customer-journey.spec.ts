import { test, expect } from '../../fixtures/test-fixtures';
import { buildPaymentDetails, generateUniqueEmail, getNewUserDetails, waitForPage } from '../../utils/helpers';

// docs/test-cases/e2e.md — Section 1 (Happy: TC_E2E_001)
// One customer journey in one session, with an account this test creates and deletes itself
// (not authTest: the journey logs out and deletes the account).

// Traces, videos and screenshots record the typed card number; keep it out of CI artifacts.
// These options are per file (they force a new worker), so they must be set at the top level.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

// The account of the running test, built fresh before every run (also every repeat and retry)
// and read by the cleanup hook. One test per file, so no sharing between tests.
const name = 'QA E2E User';
let email: string;
let details: ReturnType<typeof getNewUserDetails>;

test.beforeEach(() => {
  email = generateUniqueEmail('e2e_journey');
  // A unique last name: every account built from users.json is "QA Test", so only a unique name
  // proves the checkout address belongs to this account.
  details = { ...getNewUserDetails(), lastName: `E2E${Date.now()}` };
});

// Cleanup, not under test: the site is shared, so an account must not outlive a run that failed
// or timed out before the journey deleted it. A hook still runs after a timeout, a catch/finally
// in the test body does not (its Playwright calls fail: the page is already closed). After the UI
// deletion the call answers 404, which is harmless. It is best-effort: a failing cleanup must
// never change the test's own result, but its outcome is recorded as an annotation (it shows in
// the report), so an account left on the shared site is visible: HTTP 200 + responseCode 200
// = deleted now, responseCode 404 = already deleted, anything else = still there.
test.afterEach(async ({ request }, testInfo) => {
  const response = await request
    .delete('/api/deleteAccount', { form: { email, password: details.password } })
    .catch(() => undefined);
  const body = await response?.json().catch(() => undefined);
  testInfo.annotations.push({
    type: 'cleanup',
    description: `DELETE /api/deleteAccount: HTTP ${response?.status()}, responseCode ${body?.responseCode}`,
  });
});

test('TC_E2E_001 — Complete a purchase as a new customer', { tag: ['@e2e', '@critical'] }, async ({
  page,
  homePage,
  loginPage,
  accountPage,
  productsPage,
  productDetailPage,
  cartPage,
  checkoutPage,
  paymentPage,
  orderConfirmationPage,
  request,
}) => {
  await test.step('Register a new account', async () => {
    await homePage.goto();
    await homePage.goToSignupLogin();
    await loginPage.startSignup(name, email);
    await expect(page).toHaveURL(/\/signup$/);

    await accountPage.createAccount(details);
    await accountPage.expectAccountCreated();

    await accountPage.continueToHome();
    await homePage.expectLoggedInAs(name);
  });

  await test.step('Log out', async () => {
    await homePage.logout();
    await waitForPage(page, /\/login$/);
    await homePage.expectLoggedOut();
  });

  await test.step('Log in with the new account', async () => {
    await loginPage.login(email, details.password);
    await expect(page).toHaveURL(/\/$/);
    await homePage.expectLoggedInAs(name);
    await homePage.expectAccountLinksVisible();
  });

  await test.step('Add the first product to the cart', async () => {
    await homePage.goToProducts();
    await productsPage.viewProduct(0);
    await productDetailPage.addToCart();
    await productDetailPage.addedToCartModal.expectAddedConfirmation();
  });

  await test.step('Open the cart and proceed to checkout', async () => {
    await productDetailPage.addedToCartModal.goToCart();
    await waitForPage(page, /\/view_cart$/);
    await cartPage.expectProductCount(1);

    await cartPage.proceedToCheckout();
    await waitForPage(page, '**/checkout');
    await checkoutPage.expectCheckoutDetails(`${details.firstName} ${details.lastName}`, 1);
  });

  await test.step('Place the order and pay', async () => {
    await checkoutPage.placeOrder();
    await waitForPage(page, '**/payment');
    await expect(page).toHaveURL(/\/payment$/);

    await paymentPage.pay(buildPaymentDetails(name));
    await waitForPage(page, '**/payment_done/**');
    await orderConfirmationPage.expectOrderPlaced();
  });

  await test.step('Delete the account', async () => {
    await homePage.goToDeleteAccount();
    await accountPage.expectAccountDeleted();

    await accountPage.continueToHome();
    await homePage.expectLoggedOut();

    // Cross-check via the API, independently of the UI's own "success" claim.
    const detailResponse = await request.get(`/api/getUserDetailByEmail?email=${encodeURIComponent(email)}`);
    expect(detailResponse.status()).toBe(200);
    const detailBody = await detailResponse.json();
    expect(detailBody.responseCode).toBe(404);
  });
});
