import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export type ContactDetails = {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
};

/** The Contact Us page (`/contact_us`). */
export class ContactUsPage extends BasePage {
  private readonly nameInput: Locator;
  private readonly emailInput: Locator;
  private readonly subjectInput: Locator;
  private readonly messageInput: Locator;
  private readonly submitButton: Locator;
  private readonly successMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.nameInput = page.locator('input[name="name"]');
    this.emailInput = page.locator('input[name="email"]');
    this.subjectInput = page.locator('input[name="subject"]');
    this.messageInput = page.locator('textarea[name="message"]');
    this.submitButton = page.locator('input[name="submit"]');
    // Scoped to #contact-page: the page also contains a hidden #success-subscribe
    // element (the newsletter widget's template) with this same success text.
    this.successMessage = page
      .locator('#contact-page')
      .getByText('Success! Your details have been submitted successfully.');
  }

  async goto() {
    await this.open('/contact_us');
  }

  /**
   * Fills the fields present in `details` and submits. Submission (when it
   * succeeds) triggers a native "Press OK to proceed!" confirm dialog, which
   * this accepts automatically.
   */
  async submit(details: ContactDetails) {
    if (details.name) await this.nameInput.fill(details.name);
    if (details.email) await this.emailInput.fill(details.email);
    if (details.subject) await this.subjectInput.fill(details.subject);
    if (details.message) await this.messageInput.fill(details.message);

    this.page.once('dialog', (dialog) => dialog.accept());
    await this.submitButton.click();
  }

  async expectSubmitted() {
    await expect(this.successMessage).toBeVisible();
  }

  async expectNotSubmitted() {
    await expect(this.successMessage).toBeHidden();
  }

  /** HTML5 validity of the email field (false when empty or malformed). */
  async isEmailValid(): Promise<boolean> {
    return this.emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
  }

  async expectFormWithinViewport() {
    await this.expectAllWithinViewport([
      this.nameInput,
      this.emailInput,
      this.subjectInput,
      this.messageInput,
      this.submitButton,
    ]);
  }
}
