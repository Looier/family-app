/** Smoke: every main screen renders at 412×915 without page errors. */
import pkg from '/tmp/pw/node_modules/playwright-core/index.js';
const { chromium } = pkg;

const base = (process.env.BASE_URL || 'http://127.0.0.1:5180').replace(/\/$/, '');
function assert(cond, msg) { if (!cond) throw new Error('CHECK FAIL: ' + msg); }

const screens = [
  ['#/home', /Good (morning|afternoon|evening)|All clear|Today|Kids today/i],
  ['#/plan', /Plan|Week of|Today/i],
  ['#/calendar', /Calendar|Today|Nothing on this day|Nothing planned/i],
  ['#/shopping', /Shop|Add an item/i],
  ['#/health/entry', /Logging for|How did they wake up/i],
  ['#/health/week', /Weekly log|Week/i],
  ['#/health/month', /Month log|Month/i],
  ['#/meals/week', /Meals|Week of|Supper/i],
  ['#/meals/book', /Recipes|Add a meal/i],
  ['#/todos', /To-dos|Quick add to-do/i],
  ['#/notes', /Notes|Add a note|No notes yet/i],
  ['#/wishes', /Wishlists|Add a wish/i],
  ['#/settings', /Settings|Appearance|Who am I/i],
];

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => { errors.push(e.message); console.log('PAGEERROR', e.message); });
page.on('console', msg => { if (msg.type() === 'error') { errors.push(msg.text()); console.log('CONSOLEERROR', msg.text()); } });

await page.goto(base + '/#/home', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.setItem('me', 'Thinus'));

for (const [hash, re] of screens) {
  const before = errors.length;
  await page.goto(base + '/' + hash, { waitUntil: 'networkidle' });
  await page.waitForFunction(r => new RegExp(r, 'i').test(document.body.innerText), re.source, { timeout: 8000 });
  // Open the More sheet once, from settings (a More-tab module)
  if (hash === '#/settings') {
    await page.click('[data-mod="more"]');
    await page.waitForFunction(() => /Meals & recipes/i.test(document.body.innerText), null, { timeout: 5000 });
    await page.locator('.moresheet [data-closemore]').click();
    await page.waitForFunction(() => !document.querySelector('.moresheet'), null, { timeout: 5000 });
  }
  assert(errors.length === before, `${hash} console/page errors: ` + errors.slice(before).join(' | '));
  console.log('ok', hash);
}

if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
console.log('SCREEN SMOKE PASSED on', base);
await browser.close();
