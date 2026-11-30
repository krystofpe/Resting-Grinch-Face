// Shared Playwright helpers: a phone-sized page at any step of the game, deterministic randomness,
// error and request tracking, screenshots in tests/output/.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { ROOT, serve } from './serve.mjs';

export const OUT = path.join(ROOT, 'tests', 'output');
mkdirSync(OUT, { recursive: true });
export const shot = name => path.join(OUT, name);
export const PHONE = { width: 390, height: 844 };
export const STEPS = ['intro', 'gift', 'question', 'lights', 'form', 'finale', 'end'];

// Runs the named async tests one after another against one browser and one server.
export async function runTests(tests){
  const browser = await chromium.launch();
  const site = await serve();
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)){
    const started = Date.now();
    try {
      await fn({ browser, url: site.url });
      console.log(`  ok    ${name}  (${((Date.now() - started) / 1000).toFixed(1)} s)`);
    } catch (e){
      failed++;
      console.log(`  FAIL  ${name}\n${String(e.stack || e).replace(/^/gm, '        ')}`);
    }
  }
  await browser.close();
  await site.close();
  if (failed) process.exitCode = 1;
}

// Opens the game in a fresh phone context.
// step/name: written to rgf:save once before the first load (not on reloads); save: a raw rgf:save string instead.
// seed: Math.random becomes mulberry32(seed) on every load. clock: a paused fake clock (advance with page.clock.runFor).
// storageThrows: every localStorage call throws, as in some private modes.
export async function open(browser, url, {
  step = 0, name = '', save, seed = 1, clock = false, reducedMotion = 'reduce',
  viewport = PHONE, storageThrows = false, muted = true, desktop = false,
} = {}){
  // desktop: a mouse-and-keyboard browser window instead of a touch phone.
  const context = await browser.newContext({ viewport, hasTouch: !desktop, isMobile: !desktop, deviceScaleFactor: desktop ? 1 : 2, reducedMotion });
  const raw = save ?? (step > 0 || name ? JSON.stringify({ v: 1, name, step, muted }) : null);
  await context.addInitScript(({ raw, seed, storageThrows }) => {
    let a = seed >>> 0;
    Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    if (storageThrows){
      for (const k of ['getItem', 'setItem', 'removeItem']) Storage.prototype[k] = () => { throw new DOMException('blocked', 'SecurityError'); };
      return;
    }
    if (raw !== null && !sessionStorage.getItem('rgf-test-seeded')){
      localStorage.setItem('rgf:save', raw);
      sessionStorage.setItem('rgf-test-seeded', '1');
    }
  }, { raw, seed, storageThrows });
  context.setDefaultTimeout(6000);
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', r => requests.push(r.url()));
  if (clock){
    // A frozen clock: page time moves only when a test calls page.clock.runFor().
    const start = Date.now();
    await page.clock.install({ time: start });
    await page.clock.pauseAt(start + 1000);
  }
  await page.goto(url);
  await page.waitForSelector('#app[data-screen]');
  return {
    page, context, errors, requests,
    // No errors, and nothing loaded from anywhere but the local server.
    clean(){
      assert.deepEqual(errors, [], 'no errors in the page');
      const foreign = requests.filter(u => !u.startsWith(url) && !u.startsWith('data:'));
      assert.deepEqual(foreign, [], 'no requests outside the game');
    },
    close: () => context.close(),
  };
}

export const screen = page => page.locator('#app').getAttribute('data-screen');
export const waitScreen = (page, id) => page.waitForSelector(`#app[data-screen="${id}"]`);
export const bubble = async page => (await page.locator('#app .say').first().textContent()).trim();
export const mood = page => page.locator('#app [data-mood]').first().getAttribute('data-mood');
export const readSave = page => page.evaluate(() => JSON.parse(localStorage.getItem('rgf:save')));
export const config = page => page.evaluate(() => JSON.parse(JSON.stringify(CONFIG)));
// Nothing sticks out sideways: neither the page nor anything clipped inside #app (which hides its overflow).
export const noHScroll = page => page.evaluate(() => { const app = document.getElementById('app'); return document.documentElement.scrollWidth <= window.innerWidth && app.scrollWidth <= app.clientWidth; });

// The level-complete card: waits for it and presses Next.
export async function finishInterlude(page){
  await page.waitForSelector('.interlude button.next');
  const from = await screen(page);
  await page.click('.interlude button.next');
  await page.waitForFunction(from => document.querySelector('#app').dataset.screen !== from, from);
}

export const phase = (page, sel) => page.locator(sel).getAttribute('data-phase');

// Gift: open the boxes, pull the knots until the captcha shows. Returns the number of knot taps.
export async function giftToCaptcha(page){
  while (await phase(page, '.gift') === 'boxes') await page.click('button.box');
  let taps = 0;
  while (await phase(page, '.gift') === 'knots'){ await page.click('button.knot'); taps++; if (taps > 100) throw new Error('the knots never end'); }
  await page.waitForSelector('.captcha button.tile');
  return taps;
}
export const tileKinds = page => page.$$eval('.captcha button.tile', els => els.map(e => e.dataset.kind));
export async function playGift(page){
  await giftToCaptcha(page);
  for (const tile of await page.locator('button.tile[data-kind="reindeer"]').all()) await tile.click();
  await page.click('button.verify');
  await page.waitForSelector('.interlude');
}

// Question: tap Yes until it is tired, then once more.
export const box = (page, sel) => page.locator(sel).boundingBox();
export async function playQuestion(page){
  for (let i = 0; i < 30 && await page.getAttribute('button.yes', 'data-tired') !== '1'; i++) await page.tap('button.yes');
  await page.tap('button.yes');
  await page.waitForSelector('.interlude');
}

// Lights: keep fixing dark bulbs until the level ends.
export const litCount = page => page.locator('button.bulb[data-lit="1"]').count();
export async function playLights(page){
  for (let i = 0; i < 40 && !(await page.$('.interlude')); i++) await page.click('button.bulb[data-lit="0"] >> nth=0');
  await page.waitForSelector('.interlude');
}

// Wish form: fill it in properly and send.
export const ruleStates = page => page.$$eval('ul.rules li', els => els.map(e => e.dataset.ok));
export async function playForm(page){
  await page.fill('#wish', 'Snow');
  await page.fill('#dob', '30000');
  await page.fill('#password', 'myreindeer7');
  await page.click('button.send');
  await page.waitForSelector('.interlude');
}

// Finale: with Playwright's fake clock, keep putting stolen ornaments back until the 30 s are over.
export const onTree = page => page.locator('.slot[data-filled="1"]').count();
export const inSack = page => page.locator('button.ornament.in-sack').count();
export async function returnAll(page){
  // Ornaments pile up in the sack; force taps whichever one is on top, as a finger would.
  for (let i = 0; i < 12 && await inSack(page); i++) await page.click('button.ornament.in-sack >> nth=0', { force: true });
}
export async function playFinale(page, { clock = true } = {}){
  for (let t = 0; t < 40000 && !(await page.$('.interlude')); t += 500){
    if (clock) await page.clock.runFor(500); else await page.waitForTimeout(500);
    if (await page.$('.interlude')) break;
    await returnAll(page);
  }
  await page.waitForSelector('.interlude');
}

export const PLAY = { gift: playGift, question: playQuestion, lights: playLights, form: playForm, finale: playFinale };

// Two quick taps at the centre of an element, as a thumb would double-tap. Waits until the element can be tapped.
export async function doubleTap(page, sel, gapMs = 120){
  await page.locator(sel).click({ trial: true });
  const b = await page.locator(sel).boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(gapMs);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(700);
}
