import { Given, When, Then } from '@cucumber/cucumber';

Given('the user navigates to the login page at {string}', async function (this: any, url: string) {
  await this.page.goto(url);
});

When('the user clicks the login button with text {string}', async function (this: any, buttonText: string) {
  // Assert the button text first
  const button = this.page.locator('#loginBtn');
  await button.waitFor({ state: 'visible' });
  const actualText = await button.textContent().then((text: string) => text?.trim());
  if (actualText !== buttonText) {
    throw new Error(`Expected button text "${buttonText}", but got "${actualText}"`);
  }

  await button.click();
});

When('the user enters email {string} and password {string}', async function (this: any, email: string, password: string) {
  // Enter email
  await this.page.fill('#userEmail', email);

  // Enter password
  await this.page.fill('#userPassword', password);
});

When('the user clicks the submit button', async function (this: any) {
  await this.page.click('#submitBtn');
});

Then('the user should be logged in and see their email {string}', async function (this: any, expectedEmail: string) {
  // Wait for the logged in user element
  await this.page.waitForSelector('#loggedInInfo', { timeout: 10000 });

  const actualEmail = await this.page.textContent('#loggedInInfo');
  if (actualEmail !== expectedEmail) {
    throw new Error(`Expected logged in email "${expectedEmail}", but got "${actualEmail}"`);
  }
});