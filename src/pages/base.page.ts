import { Locator, Page } from '@playwright/test';
import { expectWithinViewport } from '../../utils/helpers';

/**
 * Parent of every Page Object. Holds the Playwright `page` (protected: specs talk to
 * the page through Page Object methods, never through `xxxPage.page`) and the
 * behaviour shared by all pages.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /**
   * 'domcontentloaded' avoids waiting on slow third-party ad resources that can keep
   * the 'load' event from firing.
   */
  protected async open(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  /** Responsive checks: every control is fully in view and not covered, one after the other. */
  protected async expectAllWithinViewport(controls: Locator[]): Promise<void> {
    for (const control of controls) {
      await expectWithinViewport(control);
    }
  }

  /**
   * Gap in px between the header's bottom edge and the first visible block after it;
   * negative when the header overlaps the page content. The header is on every page.
   */
  async gapBelowHeader(): Promise<number> {
    return this.page.locator('#header').evaluate((header) => {
      let next = header.nextElementSibling;
      while (next && (next as HTMLElement).offsetHeight === 0) next = next.nextElementSibling;
      return next ? next.getBoundingClientRect().top - header.getBoundingClientRect().bottom : 0;
    });
  }
}
