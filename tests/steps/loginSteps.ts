import { Given, When, Then } from '@cucumber/cucumber';
import { clickWithHealing } from '../utils/helpers.ts';

Given('the user navigates to the login page at {string}', async function (this: any, url: string) {
  await this.page.goto(url);
});

When('the user clicks the login button with text {string}', async function (this: any, buttonText: string) {
  // Assert the button text first
  const button = this.page.locator('#login');
  await button.waitFor({ state: 'visible' });
  const actualText = await button.textContent().then((text: string) => text?.trim());
  if (actualText !== buttonText) {
    throw new Error(`Expected button text "${buttonText}", but got "${actualText}"`);
  }

  // Self-healing selectors for the login button
  const loginButtonSelectors = [
    `button:has-text("${buttonText}")`,
    `#loginBtn`,
    `text=${buttonText}`
  ];

  await clickWithHealing(this.page, loginButtonSelectors);
});

When('the user enters email {string} and password {string}', async function (this: any, email: string, password: string) {
  // Enter email
  const emailInputSelectors = [
    '#email',
    'input[type="email"]',
    'input[name="email"]'
  ];
  const emailInput = this.page.locator(emailInputSelectors[0]).or(this.page.locator(emailInputSelectors[1])).or(this.page.locator(emailInputSelectors[2])).first();
  await emailInput.fill(email);

  // Enter password
  const passwordInputSelectors = [
    '#password',
    'input[type="password"]',
    'input[name="password"]'
  ];
  await clickWithHealing(this.page, passwordInputSelectors);
  const passwordInput = this.page.locator(passwordInputSelectors[0]).or(this.page.locator(passwordInputSelectors[1])).or(this.page.locator(passwordInputSelectors[2])).first();
  await passwordInput.fill(password);
});

When('the user clicks the submit button', async function (this: any) {
  // Self-healing selectors for the submit button
  const submitButtonSelectors = [
    '#submitBtn',
    'button[type="submit"]',
    'button:has-text("Submit")'
  ];

  await clickWithHealing(this.page, submitButtonSelectors);
});

Then('the user should be logged in and see their email {string}', async function (this: any, expectedEmail: string) {
  // Wait for the logged in user element
  const loggedInUserSelectors = [
    '#loggedInUser',
    '.user-info',
    `text=${expectedEmail}`
  ];

  const loggedInUser = this.page.locator(loggedInUserSelectors[0]).or(this.page.locator(loggedInUserSelectors[1])).or(this.page.locator(loggedInUserSelectors[2])).first();
  await loggedInUser.waitFor({ timeout: 10000 });

  const actualEmail = await loggedInUser.textContent();
  if (actualEmail !== expectedEmail) {
    throw new Error(`Expected logged in email "${expectedEmail}", but got "${actualEmail}"`);
  }
});