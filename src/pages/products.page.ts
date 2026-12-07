import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';
import { AddedToCartModal } from './components/added-to-cart-modal.component';

/** The "All Products" listing page (`/products`), including search, category/brand navigation. */
export class ProductsPage extends BasePage {
  private readonly searchInput: Locator;
  private readonly searchButton: Locator;
  private readonly productCards: Locator;
  private readonly pageHeading: Locator;
  readonly addedToCartModal: AddedToCartModal;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.locator('#search_product');
    this.searchButton = page.locator('#submit_search');
    this.productCards = page.locator('.product-image-wrapper');
    this.pageHeading = page.locator('.title.text-center').first();
    this.addedToCartModal = new AddedToCartModal(page);
  }

  async goto() {
    await this.open('/products');
  }

  async search(term: string) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  /** Expands a top-level category and follows one of its subcategory links. */
  async openCategory(category: string, subcategory: string) {
    await this.page.locator('a', { hasText: category }).first().click();
    await this.page.locator('a', { hasText: subcategory }).first().click();
  }

  async openBrand(brand: string) {
    await this.page.locator('a', { hasText: brand }).first().click();
  }

  async viewProduct(index = 0) {
    await this.productCards.nth(index).locator('a:has-text("View Product")').click();
  }

  // Parts of a product card (`.productinfo` is the static face; the hover overlay repeats it).
  cardName(index = 0) {
    return this.productCards.nth(index).locator('.productinfo p');
  }

  cardPrice(index = 0) {
    return this.productCards.nth(index).locator('.productinfo h2');
  }

  cardAddToCart(index = 0) {
    return this.productCards.nth(index).locator('.productinfo a.add-to-cart');
  }

  cardViewProduct(index = 0) {
    return this.productCards.nth(index).locator('.choose a');
  }

  async addProductToCart(index = 0) {
    const card = this.productCards.nth(index);
    await card.hover();
    await card.locator('a:has-text("Add to cart")').first().click();
    await this.addedToCartModal.waitUntilVisible();
  }

  /** The page title (e.g. "Searched Products", "Women - Dress Products") matches `pattern`. */
  async expectHeading(pattern: RegExp) {
    await expect(this.pageHeading).toContainText(pattern);
  }

  /** The category and brand navigation panels are shown. */
  async expectCategoryAndBrandPanels() {
    await expect(this.page.getByText('CATEGORY')).toBeVisible();
    await expect(this.page.getByText('BRANDS')).toBeVisible();
  }

  async expectProductsListed() {
    await expect(this.productCards.first()).toBeVisible();
  }

  async expectProductCount(count: number) {
    await expect(this.productCards).toHaveCount(count);
  }

  async productCount(): Promise<number> {
    return this.productCards.count();
  }

  /** Position of every product card on the page, for layout checks. */
  async cardBoxes(): Promise<{ left: number; right: number; top: number }[]> {
    return this.productCards.evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top };
      }),
    );
  }

  async expectSearchFormWithinViewport() {
    await this.expectAllWithinViewport([this.searchInput, this.searchButton]);
  }
}
