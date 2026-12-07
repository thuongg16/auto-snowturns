import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../../utils/helpers';

/**
 * The "Added!" confirmation overlay shown after any "Add to cart" action,
 * on both the product listing and product detail pages.
 */
export class AddedToCartModal {
  private readonly container: Locator;
  private readonly viewCartLink: Locator;
  private readonly continueShoppingLink: Locator;

  constructor(page: Page) {
    this.container = page.locator('.modal-content:visible');
    this.viewCartLink = this.container.getByText('View Cart');
    this.continueShoppingLink = this.container.getByText('Continue Shopping');
  }

  /** Bounded by the expect timeout: if the site rejects the add (503), no modal appears. */
  async waitUntilVisible() {
    await expect(this.container, 'the "Added!" modal after "Add to cart"').toBeVisible();
  }

  async goToCart() {
    await this.viewCartLink.click();
  }

  async continueShopping() {
    await this.continueShoppingLink.click();
  }

  /** The confirmation text and both action links are shown. */
  async expectAddedConfirmation() {
    await expect(this.container).toContainText('Added!');
    await expect(this.container).toContainText('Your product has been added to cart.');
    await expect(this.viewCartLink).toBeVisible();
    await expect(this.continueShoppingLink).toBeVisible();
  }

  async expectClosed() {
    await expect(this.container).toBeHidden();
  }

  async expectModalWithinViewport() {
    await expectWithinViewport(this.container, { clickable: false });
  }

  async expectViewCartWithinViewport() {
    await expectWithinViewport(this.viewCartLink);
  }

  async expectContinueShoppingWithinViewport() {
    await expectWithinViewport(this.continueShoppingLink);
  }
}
