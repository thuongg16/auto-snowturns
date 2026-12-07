import { Page, Locator, expect } from '@playwright/test';
import { expectWithinViewport } from '../../utils/helpers';
import { BasePage } from './base.page';

/**
 * Represents the "Signup / Login" page (`/login`), which hosts two
 * independent forms: an existing-user login form and a new-user
 * signup form (name + email only — the rest is collected on the
 * account information step, see AccountPage).
 */
export class LoginPage extends BasePage {
  private readonly loginEmailInput: Locator;
  private readonly loginPasswordInput: Locator;
  private readonly loginButton: Locator;
  private readonly loginErrorMessage: Locator;

  private readonly signupNameInput: Locator;
  private readonly signupEmailInput: Locator;
  private readonly signupButton: Locator;
  private readonly signupErrorMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.loginEmailInput = page.locator('[data-qa="login-email"]');
    this.loginPasswordInput = page.locator('[data-qa="login-password"]');
    this.loginButton = page.locator('[data-qa="login-button"]');
    this.loginErrorMessage = page.getByText('Your email or password is incorrect!');

    this.signupNameInput = page.locator('[data-qa="signup-name"]');
    this.signupEmailInput = page.locator('[data-qa="signup-email"]');
    this.signupButton = page.locator('[data-qa="signup-button"]');
    this.signupErrorMessage = page.getByText('Email Address already exist!');
  }

  async goto() {
    await this.open('/login');
  }

  async login(email: string, password: string) {
    await this.loginEmailInput.fill(email);
    await this.loginPasswordInput.fill(password);
    await this.loginButton.click();
  }

  /** Submits the login form as it is (used to check required-field validation). */
  async submitLoginForm() {
    await this.loginButton.click();
  }

  async startSignup(name: string, email: string) {
    await this.signupNameInput.fill(name);
    await this.signupEmailInput.fill(email);
    await this.signupButton.click();
  }

  async expectLoginError() {
    await expect(this.loginErrorMessage).toBeVisible();
  }

  async expectSignupError() {
    await expect(this.signupErrorMessage).toBeVisible();
  }

  async expectNoSignupError() {
    await expect(this.signupErrorMessage).toBeHidden();
  }

  /** The login form (email and password fields) is displayed. */
  async expectLoginFormVisible() {
    await expect(this.loginEmailInput).toBeVisible();
    await expect(this.loginPasswordInput).toBeVisible();
  }

  /** HTML5 validity of the login email field (false when empty or malformed). */
  async isLoginEmailValid(): Promise<boolean> {
    return this.loginEmailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
  }

  /** HTML5 validity of the signup email field (false when malformed). */
  async isSignupEmailValid(): Promise<boolean> {
    return this.signupEmailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
  }

  async expectLoginFormWithinViewport() {
    await this.expectAllWithinViewport([this.loginEmailInput, this.loginPasswordInput, this.loginButton]);
  }

  async expectSignupFormWithinViewport() {
    await this.expectAllWithinViewport([this.signupNameInput, this.signupEmailInput, this.signupButton]);
  }

  async expectLoginErrorWithinViewport() {
    await expectWithinViewport(this.loginErrorMessage, { clickable: false });
  }
}
