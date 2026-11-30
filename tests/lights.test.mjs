// Level 3, the lights: every fixed bulb puts another one out, until the grump tires (8 fixes or 40 s).
import assert from 'node:assert/strict';
import { bubble, config, litCount, open, playLights, runTests, shot } from './helpers/game.mjs';

const darkIds = page => page.$$eval('button.bulb[data-lit="0"]', els => els.map(e => e.dataset.i));

await runTests({
  'every fixed bulb puts another one out': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3 });
    const { page } = g;
    const cfg = (await config(page)).lights;
    assert.equal(await page.locator('button.bulb').count(), cfg.bulbs);
    assert.equal(await page.textContent('.chip-lit'), `Lit ${cfg.bulbs - cfg.startDark} / ${cfg.bulbs}`);
    const [first] = await darkIds(page);
    await page.click(`button.bulb[data-i="${first}"]`);
    assert.equal(await page.getAttribute(`button.bulb[data-i="${first}"]`, 'data-lit'), '1', 'the tapped bulb lights up');
    assert.equal(await litCount(page), cfg.bulbs - cfg.startDark, 'and another goes out');
    assert.ok(!(await darkIds(page)).includes(first));
    assert.ok(cfg.quips.sabotage.includes(await bubble(page)));
    assert.equal(await page.textContent('.chip-lit'), `Lit ${cfg.bulbs - cfg.startDark} / ${cfg.bulbs}`);
    await page.click('button.bulb[data-lit="1"] >> nth=0');
    assert.equal(await litCount(page), cfg.bulbs - cfg.startDark, 'tapping a lit bulb changes nothing');
    g.clean(); await g.close();
  },

  'fuse: after 8 fixes the grump stops and the tree can be lit': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3, reducedMotion: 'no-preference' });
    const { page } = g;
    const cfg = (await config(page)).lights;
    for (let i = 1; i <= cfg.fixesBeforeTired; i++){
      await page.click('button.bulb[data-lit="0"] >> nth=0');
      if (i === 3){ await page.waitForTimeout(250); await page.screenshot({ path: shot('04-lights.png') }); }
      if (i < cfg.fixesBeforeTired){
        assert.equal(await page.getAttribute('.lights', 'data-tired'), '0', `still sabotaging after ${i}`);
        assert.equal(await litCount(page), cfg.bulbs - cfg.startDark);
      }
    }
    assert.equal(await page.getAttribute('.lights', 'data-tired'), '1');
    assert.equal(await bubble(page), cfg.quips.tired);
    assert.equal(await litCount(page), cfg.bulbs - cfg.startDark + 1);
    while (await page.$('button.bulb[data-lit="0"]')) await page.click('button.bulb[data-lit="0"] >> nth=0');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'fuse: after 40 seconds the grump stops even without taps': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3, clock: true });
    const { page } = g;
    const cfg = (await config(page)).lights;
    await page.clock.runFor(cfg.tiredAfterMs - 1000);
    assert.equal(await page.getAttribute('.lights', 'data-tired'), '0');
    await page.clock.runFor(1000);
    assert.equal(await page.getAttribute('.lights', 'data-tired'), '1');
    assert.equal(await bubble(page), cfg.quips.tired);
    for (let i = 0; i < cfg.startDark; i++) await page.click('button.bulb[data-lit="0"] >> nth=0');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'the helper plays it through on a small phone': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3, viewport: { width: 320, height: 568 }, seed: 9 });
    await playLights(g.page);
    g.clean(); await g.close();
  },
});
