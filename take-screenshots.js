// Screenshot capture script for Iron Vanguard

import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));

async function takeScreenshots() {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
  });

  // Listen for console messages
  page.on('console', msg => console.log('Browser:', msg.text()));
  page.on('pageerror', err => console.error('Page error:', err));

  await page.goto('http://localhost:8765');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // Ensure canvas is focused
  await page.click('#game');

  // Shot 1: Start screen - mission brief
  await page.screenshot({ path: resolve(root, '../screenshots/1-start.png'), fullPage: false });
  console.log('Captured 1-start.png');

  // Play a bit - make some moves
  await page.waitForTimeout(500);

  // Shot 2: Mid-game - show movement and attack ranges
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(root, '../screenshots/2-play.png'), fullPage: false });
  console.log('Captured 2-play.png');

  // Continue playing
  await page.keyboard.press('Space'); // End turn
  await page.waitForTimeout(1000);

  // Shot 3: Combat - show attack
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(root, '../screenshots/3-end.png'), fullPage: false });
  console.log('Captured 3-end.png');

  await browser.close();
  console.log('All screenshots captured!');
}

takeScreenshots().catch(console.error);