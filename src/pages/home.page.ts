import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport, waitForPage } from '../../utils/helpers';
import { BasePage } from './base.page';
import { SubscriptionForm } from './components/subscription.component';

/**
 * Represents the site header/navigation, available on every page.
 * Covers the elements needed by the Authentication flows: entry point
 * to Signup/Login, Logout, Delete Account, and the logged-in indicator.
 */
export class HomePage extends BasePage {
  private readonly signupLoginLink: Locator;
  private readonly logoutLink: Locator;
  private readonly deleteAccountLink: Locator;
  private readonly loggedInIndicator: Locator;
  private readonly productsLink: Locator;
  private readonly cartLink: Locator;
  private readonly homeLink: Locator;
  private readonly testCasesLink: Locator;
  private readonly apiTestingLink: Locator;
  private readonly contactUsLink: Locator;
  readonly subscription: SubscriptionForm;

  constructor(page: Page) {
    super(page);
    // Scoped to the nav bar: the site's "Added to cart" modal (present in the
    // DOM even when hidden) also contains a /view_cart link, which would
    // otherwise collide with these locators.
    const nav = page.locator('.shop-menu');
    this.signupLoginLink = nav.locator('a[href="/login"]');
    this.logoutLink = nav.locator('a[href="/logout"]');
    this.deleteAccountLink = nav.locator('a[href="/delete_account"]');
    this.loggedInIndicator = nav.getByText(/Logged in as/);
    this.productsLink = nav.locator('a[href="/products"]');
    this.cartLink = nav.locator('a[href="/view_cart"]');
    this.homeLink = nav.locator('a[href="/"]');
    this.testCasesLink = nav.locator('a[href="/test_cases"]');
    this.apiTestingLink = nav.locator('a[href="/api_list"]');
    this.contactUsLink = nav.locator('a[href="/contact_us"]');
    this.subscription = new SubscriptionForm(page);
  }

  async goto() {
    await this.open('/');
  }

  async goToSignupLogin() {
    await this.signupLoginLink.click();
  }

  async logout() {
    await this.logoutLink.click();
  }

  async goToDeleteAccount() {
    await this.deleteAccountLink.click();
  }

  async goToProducts() {
    await this.productsLink.click();
  }

  async goToCart() {
    await this.cartLink.click();
  }

  async expectLoggedInAs(name: string) {
    await expect(this.loggedInIndicator).toHaveText(`Logged in as ${name}`);
  }

  async expectLoggedOut() {
    await expect(this.signupLoginLink).toBeVisible();
    await expect(this.logoutLink).toBeHidden();
    await expect(this.deleteAccountLink).toBeHidden();
    await expect(this.loggedInIndicator).toBeHidden();
  }

  /** "Logout" and "Delete Account" are shown. */
  async expectAccountLinksVisible() {
    await expect(this.logoutLink).toBeVisible();
    await expect(this.deleteAccountLink).toBeVisible();
  }

  /** The logged-in menu: Logout and Delete Account shown, Signup / Login hidden. */
  async expectLoggedInMenu() {
    await this.expectAccountLinksVisible();
    await expect(this.signupLoginLink).toBeHidden();
  }

  /** The main menu links and the page each one opens (Video Tutorials is external). */
  private get menuLinks(): ReadonlyArray<readonly [Locator, RegExp]> {
    return [
      [this.homeLink, /automationexercise\.com\/?$/],
      [this.productsLink, /\/products$/],
      [this.cartLink, /\/view_cart$/],
      [this.signupLoginLink, /\/login$/],
      [this.testCasesLink, /\/test_cases$/],
      [this.apiTestingLink, /\/api_list$/],
      [this.contactUsLink, /\/contact_us$/],
    ];
  }

  /** Every main menu link is in view, uncovered, and opens its page. */
  async expectMenuLinksOpenTheirPages() {
    for (const [link, url] of this.menuLinks) {
      await this.goto();
      await expectWithinViewport(link);
      await link.click();
      await waitForPage(this.page, url);
    }
  }

  /** Every main menu link is in view and not covered (the current page is not changed). */
  async expectMenuLinksWithinViewport() {
    for (const [link] of this.menuLinks) {
      await expectWithinViewport(link);
    }
  }
}
