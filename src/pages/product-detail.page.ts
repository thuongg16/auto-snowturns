import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../utils/helpers';
import { BasePage } from './base.page';
import { AddedToCartModal } from './components/added-to-cart-modal.component';

/** A single product detail page (`/product_details/<id>`), including the review form. */
export class ProductDetailPage extends BasePage {
  private readonly productInfo: Locator;
  private readonly quantityInput: Locator;
  private readonly addToCartButton: Locator;
  readonly addedToCartModal: AddedToCartModal;

  private readonly writeReviewTab: Locator;
  private readonly reviewNameInput: Locator;
  private readonly reviewEmailInput: Locator;
  private readonly reviewTextInput: Locator;
  private readonly reviewSubmitButton: Locator;
  private readonly reviewSuccessMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.productInfo = page.locator('.product-information');
    this.quantityInput = page.locator('#quantity');
    this.addToCartButton = this.productInfo.locator('button:has-text("Add to cart")');
    this.addedToCartModal = new AddedToCartModal(page);

    this.writeReviewTab = page.locator('a:has-text("Write Your Review")');
    this.reviewNameInput = page.locator('#name');
    this.reviewEmailInput = page.locator('#email');
    this.reviewTextInput = page.locator('textarea#review');
    this.reviewSubmitButton = page.locator('#button-review');
    this.reviewSuccessMessage = page.getByText('Thank you for your review.');
  }

  async goto(id = 1) {
    await this.open(`/product_details/${id}`);
  }

  async addToCart(quantity?: string) {
    if (quantity) {
      await this.quantityInput.fill(quantity);
    }
    await this.addToCartButton.click();
    await this.addedToCartModal.waitUntilVisible();
  }

  async openReviewForm() {
    await this.writeReviewTab.click();
  }

  /** Fills and submits the review form; does not assume all fields are required. */
  async submitReview({ name, email, review }: { name?: string; email?: string; review?: string }) {
    await this.openReviewForm();
    if (name) await this.reviewNameInput.fill(name);
    if (email) await this.reviewEmailInput.fill(email);
    if (review) await this.reviewTextInput.fill(review);
    await this.reviewSubmitButton.click();
  }

  /** Opens the review form and submits it with every field empty. */
  async submitEmptyReview() {
    await this.openReviewForm();
    await this.reviewSubmitButton.click();
  }

  /** The product information block lists category, availability, condition and brand, with quantity and "Add to cart". */
  async expectProductDetails() {
    await expect(this.productInfo).toContainText('Category:');
    await expect(this.productInfo).toContainText('Availability:');
    await expect(this.productInfo).toContainText('Condition:');
    await expect(this.productInfo).toContainText('Brand:');
    await expect(this.quantityInput).toBeVisible();
    await expect(this.addToCartButton).toBeVisible();
  }

  async expectReviewSubmitted() {
    await expect(this.reviewSuccessMessage).toBeVisible();
  }

  async expectReviewNotSubmitted() {
    await expect(this.reviewSuccessMessage).toBeHidden();
  }

  async expectWriteReviewTabWithinViewport() {
    await expectWithinViewport(this.writeReviewTab);
  }

  async expectReviewFormWithinViewport() {
    await this.expectAllWithinViewport([
      this.reviewNameInput,
      this.reviewEmailInput,
      this.reviewTextInput,
      this.reviewSubmitButton,
    ]);
  }
}
