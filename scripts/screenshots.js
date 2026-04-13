/**
 * Скрипт для снятия скриншотов всех страниц приложения.
 * Требует: npm run dev запущен на localhost:3000
 * Использование: node scripts/screenshots.js
 */

import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, '..', 'screenshots');

const PAGES = [
  { url: 'http://localhost:3000/', name: '01-onboarding' },
  { url: 'http://localhost:3000/home', name: '02-home' },
  { url: 'http://localhost:3000/guarantees', name: '03-guarantees' },
  { url: 'http://localhost:3000/profile', name: '04-profile' },
];

const VIEWPORT = { width: 390, height: 844 };

async function main() {
  if (!existsSync(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });

  try {
    for (const page of PAGES) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        locale: 'ru-RU',
      });
      const tab = await context.newPage();

      await tab.goto(page.url, { waitUntil: 'networkidle', timeout: 15000 });
      await tab.waitForTimeout(800);

      const path = join(OUTPUT_DIR, `${page.name}.png`);
      await tab.screenshot({ path, fullPage: true });
      console.log(`Saved: ${path}`);

      await context.close();
    }
  } finally {
    await browser.close();
  }

  console.log(`\nAll screenshots saved to: ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
