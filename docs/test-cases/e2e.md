# End-to-End Test Cases

These test cases implement the scenarios defined in `docs/test-scenarios/e2e.md`. Each case describes concrete tester actions and observable expected results, grounded in behavior verified directly on the live application (https://automationexercise.com/).

## 1. Happy Cases

### TC_E2E_001 — Complete a purchase as a new customer

- Type: Happy
- Priority: High
- Scenario: E2E-S01
- Preconditions: Tester is logged out, has access to the Automation Exercise home page, and no account exists for the email used in this test. The cart is empty.
- Test Data:
  - Name: `QA E2E User`
  - Email: a newly generated unique address, e.g. `e2e_journey_<timestamp>@example.com`
  - Password: a newly generated random password
  - Date of birth, First name, Address, Country, State, City, Zipcode, Mobile number: same categories and values as TC_AUTH_001
  - Last name: a newly generated unique value (e.g. `E2E<timestamp>`), so the checkout address can be tied to this account
  - Product: the first product listed on the Products page
  - Name on Card: the account's name
  - Card Number: the test card number from the `TEST_CARD_NUMBER` secret (never stored in the repo; no real payment is processed)
  - CVC: a generated 3-digit number
  - Expiry Month / Year: a generated future date

#### Steps

1. On the home page, select "Signup / Login".
2. Under "New User Signup!", enter the test Name and Email, then submit.
3. On the account information form, fill in the test data (as in TC_AUTH_001) and submit it.
4. On the account confirmation page, select "Continue".
5. Select "Logout".
6. On the login page, enter the account's email and password under "Login to your account" and select "Login".
7. Select "Products", then "View Product" on the first product.
8. On the product detail page, select "Add to cart".
9. In the confirmation overlay, select "View Cart".
10. On the cart page, select "Proceed To Checkout".
11. On the checkout page, select "Place Order".
12. On the payment page, enter the test card details above and select "Pay and Confirm Order".
13. Select "Delete Account" in the navigation bar and, on the confirmation page, select "Continue".

#### Expected Result

1. After step 2, the tester is taken to the account information form (URL changes to the signup page).
2. After step 3, the tester is taken to an account confirmation page showing "ACCOUNT CREATED!".
3. After step 4, the tester is on the home page and the navigation bar displays "Logged in as QA E2E User".
4. After step 5, the tester is redirected to the login page and the navigation bar shows "Signup / Login" instead of "Logout" and "Delete Account".
5. After step 6, the tester is on the home page and the navigation bar displays "Logged in as QA E2E User" along with "Logout" and "Delete Account".
6. After step 8, a confirmation overlay displays "Added!" and "Your product has been added to cart." with "View Cart" and "Continue Shopping" options.
7. After step 9, the tester is on the cart page (`/view_cart`) and the cart lists the one added product.
8. After step 10, the tester is on the checkout page (`/checkout`) showing the delivery and billing addresses of the registered account (with its First name and unique Last name) and an order review with the one product and a total.
9. After step 11, the tester is taken to the payment page (`/payment`).
10. After step 12, the tester is taken to an order confirmation page (URL includes `/payment_done/`) displaying "ORDER PLACED!".
11. After step 13, the page displays "ACCOUNT DELETED!" and, after "Continue", the tester is on the home page with "Signup / Login" shown. The account no longer exists: looking up the email with `GET /api/getUserDetailByEmail` returns HTTP 200 and `responseCode` 404.

---

## 2. Traceability Summary

| Scenario ID | Scenario | Test Case IDs |
|---|---|---|
| E2E-S01 | Complete a purchase as a new customer (register, log in, add to cart, check out, pay) | TC_E2E_001 |
