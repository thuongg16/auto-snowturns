import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/** The order confirmation page (`/payment_done/<id>`). */
export class OrderConfirmationPage extends BasePage {
  private readonly orderPlacedHeading: Locator;
  private readonly downloadInvoiceLink: Locator;
  private readonly continueLink: Locator;

  constructor(page: Page) {
    super(page);
    this.orderPlacedHeading = page.getByRole('heading', { name: 'Order Placed!' });
    this.downloadInvoiceLink = page.locator('a:has-text("Download Invoice")');
    this.continueLink = page.locator('a:has-text("Continue")');
  }

  async expectOrderPlaced() {
    await expect(this.orderPlacedHeading).toBeVisible();
  }

  async expectOrderNotPlaced() {
    await expect(this.orderPlacedHeading).toBeHidden();
  }

  /** "Download Invoice" and "Continue" are offered. */
  async expectActionsAvailable() {
    await expect(this.downloadInvoiceLink).toBeVisible();
    await expect(this.continueLink).toBeVisible();
  }

  /** Clicks Download Invoice and waits for the resulting browser download. */
  async downloadInvoice() {
    const downloadPromise = this.page.waitForEvent('download');
    await this.downloadInvoiceLink.click();
    return downloadPromise;
  }
}
