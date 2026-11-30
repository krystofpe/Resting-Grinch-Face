// Level 5, the finale: for 30 s he steals ornaments into his sack; she taps or drags them back.
// At least 5 of 10 on the tree at the end wins; a loss means a slower retry; the third loss counts as a win.
import assert from 'node:assert/strict';
import { box, bubble, config, inSack, onTree, open, playFinale, returnAll, runTests, shot } from './helpers/game.mjs';

await runTests({
  'he steals one ornament every 1.6 s into his sack': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    const cfg = (await config(page)).finale;
    assert.equal(await bubble(page), cfg.quips.intro);
    assert.equal(await page.textContent('.time-left'), '0:30');
    assert.equal(await page.textContent('.chip-tree'), 'On the tree 10 / 10');
    await page.clock.runFor(cfg.stealEveryMs - 100);
    assert.equal(await onTree(page), 10);
    await page.clock.runFor(200);
    assert.equal(await onTree(page), 9);
    assert.equal(await inSack(page), 1);
    assert.equal(await page.textContent('.chip-tree'), 'On the tree 9 / 10');
    assert.ok(cfg.quips.steal.includes(await bubble(page)));
    g.clean(); await g.close();
  },

  'a tap on an ornament in the sack puts it back': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    await page.clock.runFor(1700);
    await page.click('button.ornament.in-sack');
    assert.equal(await onTree(page), 10);
    assert.equal(await inSack(page), 0);
    g.clean(); await g.close();
  },

  'an ornament dragged onto an empty spot stays there': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    await page.clock.runFor(1700);
    await page.locator('button.ornament.in-sack').click({ trial: true });
    const empty = page.locator('.slot[data-filled="0"]');
    const slotIndex = await empty.getAttribute('data-i');
    const from = await box(page, 'button.ornament.in-sack');
    const to = await empty.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2 - 30, to.y + to.height / 2 - 40, { steps: 5 });
    await page.mouse.move(to.x + to.width / 2 + 4, to.y + to.height / 2 + 3, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.getAttribute(`.slot[data-i="${slotIndex}"]`, 'data-filled'), '1');
    assert.equal(await onTree(page), 10);
    g.clean(); await g.close();
  },

  'an ornament dropped far from the tree goes back into the sack': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    await page.clock.runFor(1700);
    await page.locator('button.ornament.in-sack').click({ trial: true });
    const from = await box(page, 'button.ornament.in-sack');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y - 150, { steps: 6 });
    await page.mouse.up();
    assert.equal(await onTree(page), 9);
    assert.equal(await inSack(page), 1);
    g.clean(); await g.close();
  },

  'keeping the tree full for 30 s wins': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true, reducedMotion: 'no-preference' });
    const { page } = g;
    await page.clock.runFor(5000);
    await page.waitForTimeout(600);
    await page.screenshot({ path: shot('06-finale.png') });
    await playFinale(page);
    assert.equal(await page.getAttribute('.finale', 'data-state'), 'won');
    g.clean(); await g.close();
  },

  'a loss means a slower retry, and the third loss counts as a win': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    const cfg = (await config(page)).finale;
    await page.clock.runFor(cfg.durationMs);
    assert.equal(await page.getAttribute('.finale', 'data-state'), 'lost');
    assert.equal(await bubble(page), cfg.quips.lost);
    await page.screenshot({ path: shot('06-finale-lost.png') });
    await page.click('button.retry');
    assert.equal(await page.getAttribute('.finale', 'data-state'), 'playing');
    assert.equal(await onTree(page), 10);
    assert.equal(await page.textContent('.time-left'), '0:30');
    const slower = cfg.stealEveryMs * (1 + cfg.slowdownPerLoss);
    await page.clock.runFor(slower - 150);
    assert.equal(await onTree(page), 10, `no theft before ${slower} ms`);
    await page.clock.runFor(200);
    assert.equal(await onTree(page), 9);
    await page.clock.runFor(cfg.durationMs);
    assert.equal(await page.getAttribute('.finale', 'data-state'), 'lost');
    await page.click('button.retry');
    await page.clock.runFor(cfg.durationMs + 100);   // the timer ticks every 50 ms from the moment of the tap
    assert.equal(await bubble(page), cfg.quips.giveUp);
    await page.clock.runFor(3000);
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'a phone waking up after a long sleep does not lose the round': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    await page.clock.fastForward(20000);   // timers fire once, late, without a visibilitychange first
    assert.match(await page.textContent('.time-left'), /^0:(30|29)$/);
    assert.equal(await onTree(page), 10);
    assert.equal(await page.getAttribute('.finale', 'data-state'), 'playing');
    g.clean(); await g.close();
  },

  'the clock and the thief stop while the game is in the background': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true });
    const { page } = g;
    await page.clock.runFor(2000);
    const time = await page.textContent('.time-left'), count = await onTree(page);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.runFor(5000);
    assert.equal(await page.textContent('.time-left'), time);
    assert.equal(await onTree(page), count);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.runFor(3000);
    assert.notEqual(await page.textContent('.time-left'), time, 'and carry on afterwards');
    g.clean(); await g.close();
  },

  'it plays on a small phone': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 5, clock: true, viewport: { width: 320, height: 568 } });
    await returnAll(g.page);
    await playFinale(g.page);
    g.clean(); await g.close();
  },
});
