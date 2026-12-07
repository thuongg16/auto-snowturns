import { test, expect } from '../../fixtures/test-fixtures';
import {
  RESPONSIVE_VIEWPORTS,
  buildApiAccountPayload,
  expectNoHorizontalScroll,
  generateUniqueEmail,
  getNewUserDetails,
} from '../../utils/helpers';

// docs/test-cases/responsive.md — Section 1 (Happy: TC_RESP_005, 006, 008-011), Section 2 (Negative: N01)
// Each case runs once per supported viewport. TC_RESP_007 (checkout) is in checkout.spec.ts.

for (const viewport of RESPONSIVE_VIEWPORTS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport });

    test('TC_RESP_005 — Login form can be filled and submitted', { tag: ['@critical'] }, async ({
      request,
      homePage,
      loginPage,
    }) => {
      // Registration is not under test: create the account via the API, stay logged out.
      const account = buildApiAccountPayload(generateUniqueEmail('resp_login'));
      await request.post('/api/createAccount', { form: account });

      await loginPage.goto();
      await loginPage.expectLoginFormWithinViewport();

      await loginPage.login(account.email, account.password);
      await homePage.expectLoggedInAs(account.name);
    });

    test('TC_RESP_006 — Signup and account information forms can be completed', { tag: ['@critical'] }, async ({
      page,
      loginPage,
      accountPage,
    }) => {
      await loginPage.goto();
      await loginPage.expectSignupFormWithinViewport();

      await loginPage.startSignup('QA Responsive', generateUniqueEmail('resp_signup'));
      await expect(page).toHaveURL(/\/signup$/);

      await accountPage.expectFormWithinViewport();
      await expectNoHorizontalScroll(page);

      await accountPage.createAccount(getNewUserDetails());
      await accountPage.expectAccountCreated();
    });

    test('TC_RESP_N01 — Login error message is readable within the viewport', async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login(generateUniqueEmail('resp_n01'), 'WrongPass123!');

      await loginPage.expectLoginErrorWithinViewport();
      await expect(page).toHaveURL(/\/login$/);
    });

    test('TC_RESP_008 — Product search form can be used', async ({ productsPage }) => {
      await productsPage.goto();
      await productsPage.expectSearchFormWithinViewport();

      await productsPage.search('Top');

      await productsPage.expectHeading(/searched products/i);
      await productsPage.expectProductsListed();
    });

    test('TC_RESP_009 — Newsletter subscription form can be used', async ({ homePage }) => {
      await homePage.goto();
      await homePage.subscription.expectFormWithinViewport();

      await homePage.subscription.subscribe(generateUniqueEmail('resp_news'));

      await homePage.subscription.expectSubscribed();
      await homePage.subscription.expectSuccessMessageWithinViewport();
    });

    test('TC_RESP_010 — Contact Us form can be filled and submitted', async ({ contactUsPage }) => {
      await contactUsPage.goto();
      await contactUsPage.expectFormWithinViewport();

      await contactUsPage.submit({
        name: 'QA Responsive',
        email: generateUniqueEmail('resp_contact'),
        subject: 'Responsive check',
        message: `Layout test at ${viewport.width}px`,
      });

      await contactUsPage.expectSubmitted();
    });

    test('TC_RESP_011 — Product review form can be filled and submitted', async ({ productDetailPage }) => {
      await productDetailPage.goto(1);
      await productDetailPage.expectWriteReviewTabWithinViewport();
      await productDetailPage.openReviewForm();
      await productDetailPage.expectReviewFormWithinViewport();

      await productDetailPage.submitReview({
        name: 'QA Responsive',
        email: generateUniqueEmail('resp_review'),
        review: 'Responsive review',
      });

      await productDetailPage.expectReviewSubmitted();
    });
  });
}
