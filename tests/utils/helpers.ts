import { Page } from 'playwright';

async function clickWithHealing(page: Page, selectors: string[]): Promise<void> {
  for (const selector of selectors) {
    try {
      console.log(`Trying selector: ${selector}`);
      await page.waitForSelector(selector, { timeout: 2000 }); // reduced to 2000ms per selector
      await page.click(selector);
      console.log(`Clicked using selector: ${selector}`);
      return;
    } catch (err) {
      console.log(`Selector "${selector}" not found. Trying next alternative...`);
    }
  }
  throw new Error(`None of the selectors matched: ${selectors.join(", ")}`);
}

export { clickWithHealing };
