import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../utils/helpers';
import { BasePage } from './base.page';
import { SubscriptionForm } from './components/subscription.component';

/** The shopping cart page (`/view_cart`). */
export class CartPage extends BasePage {
  private readonly emptyCartMessage: Locator;
  private readonly cartRows: Locator;
  private readonly proceedToCheckoutLink: Locator;
  readonly subscription: SubscriptionForm;

  /** The "Register / Login account to proceed on checkout." gate shown to guests. */
  private readonly checkoutLoginGate: Locator;
  private readonly checkoutLoginGateMessage: Locator;
  private readonly checkoutLoginGateLink: Locator;

  constructor(page: Page) {
    super(page);
    this.emptyCartMessage = page.getByText('Cart is empty! Click here to buy products.');
    this.cartRows = page.locator('#cart_info tbody tr');
    this.proceedToCheckoutLink = page.locator('a:has-text("Proceed To Checkout")');
    this.subscription = new SubscriptionForm(page);

    this.checkoutLoginGate = page.locator('.modal-content:visible');
    this.checkoutLoginGateMessage = this.checkoutLoginGate.getByText(
      'Register / Login account to proceed on checkout.',
    );
    this.checkoutLoginGateLink = this.checkoutLoginGate.getByRole('link', { name: 'Register / Login' });
  }

  async goto() {
    await this.open('/view_cart');
  }

  async removeProduct(index = 0) {
    await this.cartRows.nth(index).locator('.cart_quantity_delete').click();
  }

  /**
   * Removes every product. The cart lives in the session, so tests that reuse a
   * logged-in account (authTest) call this to start from an empty cart.
   */
  async clear() {
    await this.goto();
    for (let count = await this.cartRows.count(); count > 0; count--) {
      await this.removeProduct(0);
      await expect(this.cartRows).toHaveCount(count - 1);
    }
  }

  async proceedToCheckout() {
    await this.proceedToCheckoutLink.click();
  }

  async expectProductCount(count: number) {
    await expect(this.cartRows).toHaveCount(count);
  }

  async expectEmpty() {
    await expect(this.emptyCartMessage).toBeVisible();
  }

  /** A guest who proceeds to checkout sees the "Register / Login" gate with its link. */
  async expectCheckoutLoginGate() {
    await expect(this.checkoutLoginGateMessage).toBeVisible();
    await expect(this.checkoutLoginGateLink).toBeVisible();
  }

  async goToLoginFromCheckoutGate() {
    await this.checkoutLoginGateLink.click();
  }

  async expectCheckoutLoginGateWithinViewport() {
    await expectWithinViewport(this.checkoutLoginGate, { clickable: false });
    await expectWithinViewport(this.checkoutLoginGateLink);
  }
}
