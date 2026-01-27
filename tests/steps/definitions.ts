import { Given, When, Then, Before, After, setDefaultTimeout } from '@cucumber/cucumber';
import { Browser, Page } from 'playwright';
import { launchBrowser } from '../utils/browserSetup.ts';
import { clickWithHealing } from '../utils/helpers.ts';

// Increase default timeout for all steps to 60 seconds
setDefaultTimeout(60000);

let browser: Browser;
let page: Page;

// Launch the browser before each scenario
Before(async function (this: any) {
  const launch = await launchBrowser(false); // set headless true/false as needed
  browser = launch.browser;
  page = launch.page;
});

// Close the browser after each scenario
After(async function (this: any) {
  await browser.close();
});

Given('I navigate to the homepage', async function (this: any) {
  await page.goto('https://practicesoftwaretesting.com/');
});

When('I add the {string} item to the cart', async function (this: any, itemName: string) {
  this.itemName = itemName;

  // Self-healing selectors for the product item
  const productSelectors = [
    `//img[@alt='${itemName}']`,
    `text=${itemName}`,
    `.product-card:has-text("${itemName}")`
  ];

  await clickWithHealing(page, productSelectors);
  await page.waitForTimeout(10000);

  // Self-healing selectors for the "Add to Cart" button
  const addToCartSelectors = [
    'button:has-text("Add to Cart")',
    '#add-to-cart',
    '.btn-add-cart'
  ];
  await clickWithHealing(page, addToCartSelectors);
});

Then('I should see the item in the cart', async function (this: any) {
  const cartIconSelectors = [
    'a[href="/cart"]',
    '//a[@data-test="nav-cart"]',
    'button[aria-label="cart"]',
    '.cart-icon'
  ];
  await clickWithHealing(page, cartIconSelectors);
  const itemInCartSelector = `text=${this.itemName}`;
  await page.waitForSelector(itemInCartSelector, { timeout: 10000 });
});
