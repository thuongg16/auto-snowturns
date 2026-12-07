import { test, expect } from '../../fixtures/test-fixtures';
import { generateUniqueEmail } from '../../utils/helpers';

// docs/test-cases/products.md — Section 1 (Happy: TC_PROD_005-007), Section 2 (Negative: N02)

test('TC_PROD_005 — View individual product detail information', { tag: ['@critical'] }, async ({
  page,
  productsPage,
  productDetailPage,
}) => {
  await productsPage.goto();
  await productsPage.viewProduct(0);

  await expect(page).toHaveURL(/\/product_details\/\d+/);
  await productDetailPage.expectProductDetails();
});

test('TC_PROD_006 — Add a product to the cart with a specified quantity from the detail page', { tag: ['@critical'] }, async ({
  productsPage,
  productDetailPage,
}) => {
  await productsPage.goto();
  await productsPage.viewProduct(0);

  await productDetailPage.addToCart('4');

  await productDetailPage.addedToCartModal.expectAddedConfirmation();
});

test('TC_PROD_007 — Submit a product review with valid information', async ({
  productsPage,
  productDetailPage,
}) => {
  await productsPage.goto();
  await productsPage.viewProduct(0);

  await productDetailPage.submitReview({
    name: 'QA Reviewer',
    email: generateUniqueEmail('prod_review'),
    review: 'This is a great product for testing purposes.',
  });

  await productDetailPage.expectReviewSubmitted();
});

test('TC_PROD_N02 — Submit a product review with missing required information', async ({
  productsPage,
  productDetailPage,
}) => {
  await productsPage.goto();
  await productsPage.viewProduct(0);

  await productDetailPage.submitEmptyReview();

  await productDetailPage.expectReviewNotSubmitted();
});
