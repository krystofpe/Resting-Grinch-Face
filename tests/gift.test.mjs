// Level 1, the gift: nested boxes, a knotted ribbon that the grump reties, the reindeer captcha and its fuse.
import assert from 'node:assert/strict';
import { bubble, config, giftToCaptcha, mood, open, phase, runTests, shot, tileKinds } from './helpers/game.mjs';

await runTests({
  'honest play: boxes, knots, then exactly the reindeer': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 1, name: 'Petra', reducedMotion: 'no-preference' });
    const { page } = g;
    const cfg = (await config(page)).gift;
    assert.equal(await phase(page, '.gift'), 'boxes');
    assert.equal(await bubble(page), cfg.quips.intro);
    assert.equal(await page.textContent('.chip-boxes'), 'Boxes opened: 0');
    for (let i = 0; i < cfg.boxes - 1; i++) await page.click('button.box');
    assert.equal(await phase(page, '.gift'), 'knots');
    assert.equal(await page.textContent('.chip-boxes'), `Boxes opened: ${cfg.boxes - 1}`);
    assert.equal(await page.textContent('.chip-knots'), `Knots left: ${cfg.knots}`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot('02-gift-knots.png') });
    const taps = await giftToCaptcha(page);
    assert.ok(taps >= cfg.knots * cfg.tapsPerKnot, `at least ${cfg.knots * cfg.tapsPerKnot} taps (${taps})`);
    assert.ok(taps <= (cfg.knots + cfg.maxReties) * cfg.tapsPerKnot, `the grump reties at most ${cfg.maxReties} times (${taps} taps)`);
    const kinds = await tileKinds(page);
    assert.equal(kinds.length, 9);
    assert.equal(kinds.filter(k => k === 'reindeer').length, cfg.reindeer);
    assert.deepEqual(kinds.filter(k => k !== 'reindeer').sort(), ['gift', 'grump', 'mitten', 'star', 'tree']);
    const deer = await page.locator('button.tile[data-kind="reindeer"]').all();
    await deer[0].click(); await deer[1].click();
    assert.equal(await deer[0].getAttribute('aria-pressed'), 'true');
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot('02-gift.png') });
    await deer[2].click(); await deer[3].click();
    await page.click('button.verify');
    await page.waitForSelector('.interlude');
    assert.equal(await mood(page), 'defeated');
    assert.equal(await bubble(page), cfg.quips.defeated);
    await page.waitForTimeout(400);
    await page.screenshot({ path: shot('02-gift-done.png') });
    g.clean(); await g.close();
  },

  'a wrong captcha is reshuffled and cleared': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 1 });
    const { page } = g;
    const cfg = (await config(page)).gift;
    await giftToCaptcha(page);
    const before = await tileKinds(page);
    const deer = await page.locator('button.tile[data-kind="reindeer"]').all();
    for (const d of deer.slice(0, 3)) await d.click();
    await page.click('button.tile[data-kind="grump"]');
    await page.click('button.verify');
    assert.equal(await phase(page, '.gift'), 'captcha');
    assert.ok(cfg.quips.wrongCaptcha.includes(await bubble(page)));
    assert.notDeepEqual(await tileKinds(page), before, 'tiles are shuffled');
    assert.equal(await page.locator('button.tile[aria-pressed="true"]').count(), 0);
    g.clean(); await g.close();
  },

  'the grump in antlers is not a reindeer, but four reindeer and nothing else pass': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 1, seed: 7 });
    const { page } = g;
    await giftToCaptcha(page);
    for (const d of await page.locator('button.tile[data-kind="reindeer"]').all()) await d.click();
    await page.click('button.tile[data-kind="star"]');
    await page.click('button.verify');
    assert.equal(await phase(page, '.gift'), 'captcha', 'an extra tile fails');
    for (const d of await page.locator('button.tile[data-kind="reindeer"]').all()) await d.click();
    await page.click('button.verify');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'fuse: the captcha gives up after three wrong tries': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 1, seed: 3 });
    const { page } = g;
    const cfg = (await config(page)).gift;
    await giftToCaptcha(page);
    for (let i = 1; i < cfg.captchaGiveUpAfter; i++){
      await page.click('button.verify');
      assert.equal(await phase(page, '.gift'), 'captcha');
    }
    await page.click('button.verify');
    assert.equal(await bubble(page), cfg.quips.captchaGiveUp);
    await page.waitForSelector('.interlude');
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('rgf:save')))).step, 2);
    g.clean(); await g.close();
  },

  'the knots end for every seed': async ({ browser, url }) => {
    for (const seed of [11, 12, 13, 14, 15]){
      const g = await open(browser, url, { step: 1, seed });
      const cfg = (await config(g.page)).gift;
      const taps = await giftToCaptcha(g.page);
      assert.ok(taps <= (cfg.knots + cfg.maxReties) * cfg.tapsPerKnot, `seed ${seed}: ${taps} taps`);
      g.clean(); await g.close();
    }
  },
});
