import { Before, After } from '@cucumber/cucumber';
import { Browser, Page } from 'playwright';
import { launchBrowser } from '../utils/browserSetup.ts';

export let browser: Browser;
export let page: Page;

// Launch the browser before each scenario
Before(async function (this: any) {
  const launch = await launchBrowser(false); // set headless true/false as needed
  browser = launch.browser;
  page = launch.page;
  this.page = page; // Make page available in step definitions
});

// Close the browser after each scenario
After(async function (this: any) {
  await browser.close();
});