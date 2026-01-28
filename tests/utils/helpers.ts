import { Page, ElementHandle } from 'playwright';
import { findElementUsingML } from './aiLocator.ts';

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

interface FindElementResult {
  element: ElementHandle | { x: number; y: number };
  usedAI: boolean;
}

async function findElement(
  page: Page,
  screenshotPath: string,
  locators: string[],
  elementLabel: string,
): Promise<FindElementResult | null> {
  for (const locator of locators) {
    try {
      const element = await page.$(locator);
      if (element) {
        console.log(`Element found using locator: "${locator}"`);
        return { element, usedAI: false };
      }
    } catch (error) {
      console.log(`Locator failed: "${locator}" -> ${error}`);
    }
  }

  // If all locators fail, attempt AI-based fallback
  console.log(`All standard locators failed for "${elementLabel}". Attempting AI-based locator...`);
  await page.screenshot({ path: screenshotPath });
  const coords = await findElementUsingML(screenshotPath, elementLabel);
  if (coords) {
    console.log(`ML located element at x=${coords.x}, y=${coords.y}`);
    return { element: coords, usedAI: true };
  }

  return null;
}

export { clickWithHealing, findElement };
