import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../../utils/helpers';

const SUBSCRIBED_MESSAGE = 'You have been successfully subscribed!';

/** The newsletter subscription widget present on both the home and cart pages. */
export class SubscriptionForm {
  private readonly emailInput: Locator;
  private readonly subscribeButton: Locator;
  private readonly successMessage: Locator;

  constructor(page: Page) {
    this.emailInput = page.locator('#susbscribe_email');
    this.subscribeButton = page.locator('#subscribe');
    this.successMessage = page.locator('.alert-success');
  }

  async subscribe(email: string) {
    await this.emailInput.fill(email);
    await this.subscribeButton.click();
  }

  async expectSubscribed() {
    await expect(this.successMessage).toHaveText(SUBSCRIBED_MESSAGE);
  }

  async expectNotSubscribed() {
    await expect(this.successMessage).toBeHidden();
  }

  /** HTML5 validity of the email field (false for a malformed address). */
  async isEmailValid(): Promise<boolean> {
    return this.emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
  }

  async expectFormWithinViewport() {
    await expectWithinViewport(this.emailInput);
    await expectWithinViewport(this.subscribeButton);
  }

  async expectSuccessMessageWithinViewport() {
    await expectWithinViewport(this.successMessage, { clickable: false });
  }
}
