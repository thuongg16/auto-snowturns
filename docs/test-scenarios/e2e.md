# End-to-End Test Scenarios

These scenarios cover complete customer journeys on Automation Exercise, based on direct verification of the live application (`/login`, `/signup`, `/account_created`, `/products`, `/product_details/<id>`, `/view_cart`, `/checkout`, `/payment`). They define **what** should be tested; step-by-step actions and expected results belong to the Test Case phase. Each stage is also covered in detail by its own feature file (`auth.md`, `products.md`, `cart.md`, `checkout.md`); these scenarios check that the stages work together in one session.

## 1. Customer Journeys

### E2E-S01 — Complete a purchase as a new customer (register, log in, add to cart, check out, pay)
Verifies that a visitor can register an account through the UI, log out and log in with it, open a product and add it to the cart, proceed from the cart to checkout, place the order and pay with valid test payment details, and reach the order confirmation, all in one session with an account created by the test itself. The account is deleted at the end.

## 2. Scenario Coverage Summary

| ID | Area | Scenario | Priority |
|----|------|----------|----------|
| E2E-S01 | Customer Journeys | Complete a purchase as a new customer (register, log in, add to cart, check out, pay) | High |
