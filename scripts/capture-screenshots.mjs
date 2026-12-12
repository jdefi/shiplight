import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUTPUT_DIR = '/media/joop/J/gh-pro/Netlify Unwrapped/netlify-unwrapped-docs/screenshots';
const APP_URL = 'http://localhost:3000';

const pages = [
  { path: '', file: 'shiplight-landing-full.png', description: 'Landing page with nav/footer' },
  { path: 'how-it-works', file: 'shiplight-how-it-works.png', description: 'How it works page' },
  { path: 'privacy', file: 'shiplight-privacy.png', description: 'Privacy page' },
  { path: 'credits', file: 'shiplight-credits.png', description: 'Credits page' },
];

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log('Starting screenshot capture...');
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  
  // Wait for server to be ready
  console.log('Waiting for server...');
  for (let i = 0; i < 30; i++) {
    try {
      const page = await context.newPage();
      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      await page.close();
      console.log('Server is ready!');
      break;
    } catch (e) {
      if (i === 29) throw new Error('Server not responding');
      await wait(1000);
    }
  }
  
  let captured = 0;
  for (const { path: pagePath, file } of pages) {
    try {
      const page = await context.newPage();
      await page.goto(`${APP_URL}/${pagePath}`, { waitUntil: 'networkidle' });
      await page.screenshot({ path: path.join(OUTPUT_DIR, file), fullPage: true });
      console.log(`Captured ${file}`);
      captured++;
      await page.close();
    } catch (e) {
      console.error(`Error capturing ${pagePath}:`, e.message);
    }
  }
  
  await browser.close();
  console.log(`\nCaptured ${captured}/${pages.length} screenshots`);
}

main().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});