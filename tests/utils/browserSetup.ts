import { chromium, Browser, BrowserContext, Page } from 'playwright';

async function launchBrowser(headless: boolean = false): Promise<{ browser: Browser, context: BrowserContext, page: Page }> {
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext();
  const page = await context.newPage();
  return { browser, context, page };
}

export { launchBrowser };
