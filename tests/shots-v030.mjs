/** 412×915 screenshots for 0.3.0. Uses the Vite dev server + #demo seed only (never production). */
import pkg from '/tmp/pw/node_modules/playwright-core/index.js';
const { chromium } = pkg;
import { mkdir } from 'node:fs/promises';

const base = (process.env.BASE_URL || 'http://127.0.0.1:5180').replace(/\/$/, '');
const shots = process.env.SHOTS || '/workspace/grok-bot/family-app/screenshots';
await mkdir(shots, { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function openSeeded(theme) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    colorScheme: theme === 'light' ? 'light' : 'dark',
  });
  const page = await context.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.addInitScript(({ theme }) => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('me', 'Thinus');
    localStorage.setItem('lastMod', 'home');
  }, { theme });
  await page.goto(base + '/#demo', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => /Good (morning|afternoon|evening)/i.test(document.body.innerText), null, { timeout: 15000 });
  // Give seedV2 a moment if the first paint raced it
  await page.waitForTimeout(600);
  if (!/Kids today|My to-dos|Shopping|All clear/i.test(await page.locator('body').innerText())) {
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => /Good (morning|afternoon|evening)/i.test(document.body.innerText), null, { timeout: 10000 });
  }
  return { context, page };
}

async function go(page, hash, wait, { placeholder } = {}) {
  await page.evaluate(h => { location.hash = h; }, hash);
  if (placeholder) {
    await page.locator(`input[placeholder="${placeholder}"]`).waitFor({ timeout: 10000 });
  } else {
    await page.waitForFunction(r => new RegExp(r, 'i').test(document.body.innerText), wait, { timeout: 10000 });
  }
  await page.waitForTimeout(400);
}

async function snap(page, name) {
  const path = `${shots}/v030-${name}.png`;
  await page.screenshot({ path, fullPage: false });
  console.log('wrote', path);
}

{
  const { context, page } = await openSeeded('dark');
  await page.waitForTimeout(400);
  await snap(page, 'home-dark');
  await go(page, '#/plan', 'Week of|Today ·|Plan');
  await snap(page, 'plan');
  await go(page, '#/shopping', '', { placeholder: 'Add an item…' });
  await snap(page, 'shop');
  await go(page, '#/health/entry', 'How did they wake up');
  await snap(page, 'health-entry');
  await go(page, '#/meals/book', 'Recipes', { placeholder: 'Add a meal…' });
  await snap(page, 'recipes');
  await go(page, '#/todos', 'To-dos');
  await snap(page, 'todos');
  await go(page, '#/home', 'Good (morning|afternoon|evening)');
  await page.click('.bnav [data-mod="more"]');
  await page.waitForFunction(() => /Meals & recipes/i.test(document.body.innerText), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  await snap(page, 'more');
  await context.close();
}

{
  const { context, page } = await openSeeded('light');
  await page.waitForTimeout(400);
  await snap(page, 'home-light');
  await context.close();
}

await browser.close();
console.log('SHOTS DONE');
