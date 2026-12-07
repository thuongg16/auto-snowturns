import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../utils/helpers';
import { BasePage } from './base.page';

/** The checkout page (`/checkout`): delivery/billing address and order review. */
export class CheckoutPage extends BasePage {
  private readonly deliveryAddressHeading: Locator;
  private readonly billingAddressHeading: Locator;
  private readonly addressBlocks: Locator;
  private readonly orderReviewBox: Locator;
  private readonly orderReviewRows: Locator;
  private readonly totalAmount: Locator;
  private readonly commentTextarea: Locator;
  private readonly placeOrderLink: Locator;

  constructor(page: Page) {
    super(page);
    this.deliveryAddressHeading = page.getByText('YOUR DELIVERY ADDRESS');
    this.billingAddressHeading = page.getByText('YOUR BILLING ADDRESS');
    // Scoped to rows with a product id: the same table also contains a
    // trailing "Total Amount" summary row with no product id.
    // The box that holds the order table; the table may scroll horizontally inside it.
    // Delivery and billing address boxes only, so the account name is not matched in the header.
    this.addressBlocks = page.locator('#address_delivery, #address_invoice');
    this.orderReviewBox = page.locator('#cart_info');
    this.orderReviewRows = page.locator('#cart_info tbody tr[id^="product-"]');
    this.totalAmount = page.getByText('Total Amount');
    this.commentTextarea = page.locator('textarea[name="message"]');
    this.placeOrderLink = page.locator('a:has-text("Place Order")');
  }

  async placeOrder(comment?: string) {
    if (comment) {
      await this.commentTextarea.fill(comment);
    }
    await this.placeOrderLink.click();
  }

  /**
   * The checkout page shows both addresses (the registered first and last name among them), the order
   * review with `productCount` products and its total, the comment field and "Place Order".
   */
  async expectCheckoutDetails(registeredName: string, productCount: number) {
    await expect(this.deliveryAddressHeading).toBeVisible();
    await expect(this.billingAddressHeading).toBeVisible();
    await expect(this.addressBlocks.getByText(registeredName).first()).toBeVisible();
    await expect(this.orderReviewRows).toHaveCount(productCount);
    await expect(this.totalAmount).toBeVisible();
    await expect(this.commentTextarea).toBeVisible();
    await expect(this.placeOrderLink).toBeVisible();
  }

  /** The order review box fits the viewport (its table may scroll inside it); the form controls are usable. */
  async expectOrderFormWithinViewport() {
    await expectWithinViewport(this.orderReviewBox, { clickable: false });
    await this.expectAllWithinViewport([this.commentTextarea, this.placeOrderLink]);
  }
}
