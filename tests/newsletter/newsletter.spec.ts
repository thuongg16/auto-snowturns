import { test, expect } from '../../fixtures/test-fixtures';
import { generateUniqueEmail } from '../../utils/helpers';

// docs/test-cases/newsletter.md — Section 1 (Happy: TC_NEWS_001-002), Section 2 (Negative: N01)

test('TC_NEWS_001 — Subscribe to the newsletter with a valid email on the home page', { tag: ['@smoke'] }, async ({
  homePage,
}) => {
  await homePage.goto();
  await homePage.subscription.subscribe(generateUniqueEmail('news_home'));

  await homePage.subscription.expectSubscribed();
});

test('TC_NEWS_002 — Subscribe to the newsletter with a valid email on the cart page', async ({
  cartPage,
}) => {
  await cartPage.goto();
  await cartPage.subscription.subscribe(generateUniqueEmail('news_cart'));

  await cartPage.subscription.expectSubscribed();
});

test('TC_NEWS_N01 — Attempt to subscribe with an invalid email format', async ({ homePage }) => {
  await homePage.goto();
  await homePage.subscription.subscribe('not-an-email');

  await homePage.subscription.expectNotSubscribed();
  const isEmailFieldValid = await homePage.subscription.isEmailValid();
  expect(isEmailFieldValid).toBe(false);
});
