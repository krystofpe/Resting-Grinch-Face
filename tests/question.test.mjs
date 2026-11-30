// Level 2, the question: Yes runs away from the finger until it gets tired (after 8 escapes or 30 s); No stays put.
import assert from 'node:assert/strict';
import { box, bubble, config, open, playQuestion, runTests, screen, shot } from './helpers/game.mjs';

const inside = (b, a) => b.x >= a.x - 1 && b.y >= a.y - 1 && b.x + b.width <= a.x + a.width + 1 && b.y + b.height <= a.y + a.height + 1;

await runTests({
  'Yes jumps away from a tap and counts the miss': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2 });
    const { page } = g;
    const cfg = (await config(page)).question;
    assert.equal(await bubble(page), cfg.quips.intro);
    assert.equal(await page.textContent('.qcard h2'), 'Have you been good this year?');
    assert.equal(await page.textContent('.chip-missed'), 'Missed taps: 0');
    const before = await box(page, 'button.yes');
    await page.tap('button.yes');
    assert.equal(await screen(page), 'question');
    assert.equal(await page.textContent('.chip-missed'), 'Missed taps: 1');
    const after = await box(page, 'button.yes');
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 40, `Yes moved: ${JSON.stringify({ before, after, arena: await box(page, '.arena'), style: await page.getAttribute('button.yes', 'style') })}`);
    assert.ok(inside(after, await box(page, '.arena')), 'Yes stays inside the play area');
    assert.ok(cfg.quips.escape.includes(await bubble(page)));
    g.clean(); await g.close();
  },

  'No stays put and only earns a remark': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2 });
    const { page } = g;
    const cfg = (await config(page)).question;
    // where the layout puts it, whatever the pressed-down look does
    const place = () => page.$eval('button.no', b => [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight]);
    const before = await place();
    for (let i = 0; i < 2; i++){
      await page.tap('button.no');
      assert.ok(cfg.quips.no.includes(await bubble(page)));
    }
    assert.deepEqual(await place(), before);
    assert.equal(await screen(page), 'question');
    assert.equal(await page.textContent('.chip-missed'), 'Missed taps: 0');
    g.clean(); await g.close();
  },

  'fuse: after 8 escapes Yes is tired and can be pressed': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2, reducedMotion: 'no-preference' });
    const { page } = g;
    const cfg = (await config(page)).question;
    for (let i = 1; i <= cfg.escapesBeforeTired; i++){
      await page.tap('button.yes');
      if (i === 3){ await page.waitForTimeout(400); await page.screenshot({ path: shot('03-question.png') }); }
      if (i < cfg.escapesBeforeTired) assert.equal(await page.getAttribute('button.yes', 'data-tired'), '0', `still running after ${i}`);
    }
    assert.equal(await page.getAttribute('button.yes', 'data-tired'), '1');
    assert.equal(await bubble(page), cfg.quips.tired);
    assert.equal(await page.textContent('.chip-missed'), `Missed taps: ${cfg.escapesBeforeTired}`);
    await page.waitForTimeout(400);
    const still = await box(page, 'button.yes');
    await page.screenshot({ path: shot('03-question-tired.png') });
    await page.waitForTimeout(300);
    assert.deepEqual(await box(page, 'button.yes'), still, 'a tired Yes stays where it is');
    await page.tap('button.yes');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'fuse: after 30 seconds Yes is tired even without taps': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2, clock: true });
    const { page } = g;
    const cfg = (await config(page)).question;
    await page.clock.runFor(cfg.tiredAfterMs - 1000);
    assert.equal(await page.getAttribute('button.yes', 'data-tired'), '0');
    await page.clock.runFor(1000);
    assert.equal(await page.getAttribute('button.yes', 'data-tired'), '1');
    assert.equal(await bubble(page), cfg.quips.tired);
    await page.tap('button.yes');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'on a short Safari screen Yes always lands where she can see it': async ({ browser, url }) => {
   for (const seed of [1, 2, 3, 4, 5]){
    const g = await open(browser, url, { step: 2, seed, viewport: { width: 375, height: 553 } });
    const { page } = g;
    const cfg = (await config(page)).question;
    const visible = async () => { const b = await box(page, 'button.yes'); return b.y >= 0 && b.y + b.height <= 553; };
    assert.ok(await visible(), 'Yes starts on screen');
    for (let i = 1; i < cfg.escapesBeforeTired; i++){
      await page.tap('button.yes');
      assert.ok(await visible(), `Yes on screen after escape ${i}: ${JSON.stringify(await box(page, 'button.yes'))}`);
      const y = await box(page, 'button.yes'), n = await box(page, 'button.no');
      const overlap = y.x < n.x + n.width && n.x < y.x + y.width && y.y < n.y + n.height && n.y < y.y + y.height;
      assert.ok(!overlap, `Yes never covers No (escape ${i})`);
    }
    if (seed === 1) await page.screenshot({ path: shot('03-question-553.png') });
    g.clean(); await g.close();
   }
  },

  'the helper plays it through on a small phone': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2, viewport: { width: 320, height: 568 } });
    await playQuestion(g.page);
    g.clean(); await g.close();
  },
});
