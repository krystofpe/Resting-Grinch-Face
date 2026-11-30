// The whole game from the intro to the end card, the level-complete cards, the sound switch, resuming,
// long and missing names, a short phone, and nothing loaded from outside.
import assert from 'node:assert/strict';
import { PLAY, STEPS, bubble, config, doubleTap, finishInterlude, giftToCaptcha, mood, noHScroll, open, playFinale, playGift, playLights, readSave, runTests, screen, shot, waitScreen } from './helpers/game.mjs';

await runTests({
  'a full playthrough from Start to the Christmas card': async ({ browser, url }) => {
    const g = await open(browser, url, { clock: true, reducedMotion: 'no-preference' });
    const { page } = g;
    const cfg = await config(page);
    await page.fill('#name', 'Petra');
    await page.click('button.start');
    for (const [i, id] of STEPS.slice(1, 6).entries()){
      await waitScreen(page, id);
      assert.equal(await page.textContent('.progress-pill'), `${i + 2}/7`);
      await page.waitForTimeout(450);
      await page.screenshot({ path: shot(`flow-${i + 2}-${id}.png`) });
      await PLAY[id](page);
      assert.equal(await mood(page), 'defeated');
      assert.equal(await bubble(page), cfg[id].quips.defeated);
      assert.equal(await page.textContent('.interlude h2'), cfg[id].doneTitle);
      assert.equal((await readSave(page)).step, i + 2, 'the finished level is saved');
      if (id === 'gift'){ await page.waitForTimeout(450); await page.screenshot({ path: shot('flow-interlude.png') }); }
      await finishInterlude(page);
    }
    await waitScreen(page, 'end');
    assert.equal(await page.textContent('.progress-pill'), '7/7');
    assert.equal(await mood(page), 'santa');
    assert.equal(await bubble(page), cfg.end.quip);
    assert.equal(await page.textContent('.wish-card h2'), 'Merry Christmas, Petra');
    assert.equal(await page.textContent('.wish-text'), cfg.wish.text);
    assert.equal(await page.textContent('.signature'), cfg.wish.signature);
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot('07-end.png') });
    g.clean(); await g.close();
  },

  'the end stays the end after a reload, and Play again starts over only on Start': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 6, name: 'Petra' });
    const { page } = g;
    await page.reload();
    await waitScreen(page, 'end');
    await page.click('button.again');
    await waitScreen(page, 'intro');
    assert.equal(await page.inputValue('#name'), 'Petra', 'the name is remembered');
    assert.equal((await readSave(page)).step, 6, 'an accidental Play again loses nothing yet');
    await page.reload();
    await waitScreen(page, 'end');
    await page.click('button.again');
    await page.click('button.start');
    await waitScreen(page, 'gift');
    assert.equal((await readSave(page)).step, 1);
    g.clean(); await g.close();
  },

  'a quick double tap never reaches the next screen': async ({ browser, url }) => {
    const gift = await open(browser, url, { step: 1 });
    await giftToCaptcha(gift.page);
    for (const d of await gift.page.locator('button.tile[data-kind="reindeer"]').all()) await d.click();
    await doubleTap(gift.page, 'button.verify');
    assert.equal(await screen(gift.page), 'gift', 'Verify twice stays on the gift card');
    assert.ok(await gift.page.$('.interlude'));
    gift.clean(); await gift.close();

    const form = await open(browser, url, { step: 4 });
    await form.page.fill('#wish', 'Snow');
    await form.page.fill('#dob', '30000');
    await form.page.fill('#password', 'myreindeer7');
    await doubleTap(form.page, 'button.send');
    assert.equal(await screen(form.page), 'form', 'Send twice stays on the form card');
    assert.ok(await form.page.$('.interlude'));
    form.clean(); await form.close();

    const lights = await open(browser, url, { step: 3 });
    const cfg = await config(lights.page);
    await playLights(lights.page);
    await doubleTap(lights.page, '.interlude button.next');
    assert.equal(await screen(lights.page), 'form');
    assert.equal(await bubble(lights.page), cfg.form.quips.intro, 'the second tap did not send the empty form');
    lights.clean(); await lights.close();

    const finale = await open(browser, url, { step: 5, clock: true, name: 'Petra' });
    await playFinale(finale.page);
    await doubleTap(finale.page, '.interlude button.next');
    assert.equal(await screen(finale.page), 'end', 'the second tap did not hit Play again');
    assert.equal((await readSave(finale.page)).step, 6);
    finale.clean(); await finale.close();
  },

  'the sideways-overflow check catches a card that is too wide': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 6, name: 'Petra', viewport: { width: 320, height: 640 } });
    assert.ok(await noHScroll(g.page));
    await g.page.evaluate(() => { document.querySelector('.wish-card').style.width = '600px'; });
    assert.equal(await noHScroll(g.page), false);
    g.clean(); await g.close();
  },

  'no name means a card for a friend': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 6, name: '' });
    assert.equal(await g.page.textContent('.wish-card h2'), 'Merry Christmas, friend');
    g.clean(); await g.close();
  },

  'a very long name wraps instead of pushing the card sideways': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 6, name: 'Maximilianaaaaaaaaaaaaaa', viewport: { width: 320, height: 640 } });
    assert.ok(await noHScroll(g.page));
    await g.page.screenshot({ path: shot('07-end-long-name-320.png'), fullPage: true });
    g.clean(); await g.close();
  },

  'a double tap on Next moves exactly one level': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 1 });
    const { page } = g;
    await playGift(page);
    await page.dblclick('.interlude button.next');
    await waitScreen(page, 'question');
    await page.waitForTimeout(300);
    assert.equal(await screen(page), 'question');
    assert.equal((await readSave(page)).step, 2);
    g.clean(); await g.close();
  },

  'every screen fits a 375 × 667 phone and a 375 × 553 Safari window': async ({ browser, url }) => {
    const main = { intro: 'button.start', gift: 'button.box', question: 'button.yes', lights: 'button.bulb >> nth=9',
      form: 'button.send', finale: '.finale-scene', end: 'button.again' };
    for (const height of [667, 553]) for (const [step, id] of STEPS.entries()){
      const g = await open(browser, url, { step, name: 'Petra', viewport: { width: 375, height } });
      const { page } = g;
      await page.locator(main[id]).scrollIntoViewIfNeeded();
      const b = await page.locator(main[id]).boundingBox();
      assert.ok(b && b.y >= -1 && b.y + Math.min(b.height, 60) <= height + 1, `${id} at ${height}: main control reachable`);
      assert.ok(await noHScroll(page), `${id} at ${height}: no sideways scroll`);
      await page.screenshot({ path: shot(`small-${height}-${step + 1}-${id}.png`) });
      g.clean(); await g.close();
    }
  },

  'sound is off until switched on, and the choice is remembered': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 2 });
    const { page } = g;
    assert.equal(await page.getAttribute('button.sound', 'aria-pressed'), 'false');
    await page.click('button.sound');
    assert.equal(await page.getAttribute('button.sound', 'aria-pressed'), 'true');
    assert.equal((await readSave(page)).muted, false);
    await page.tap('button.yes');
    await page.reload();
    await waitScreen(page, 'question');
    assert.equal(await page.getAttribute('button.sound', 'aria-pressed'), 'true');
    g.clean(); await g.close();
  },

  'the grump mutters when nothing happens': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3, clock: true });
    const { page } = g;
    const cfg = await config(page);
    await page.clock.runFor(cfg.idleMs + 100);
    assert.ok(cfg.lights.quips.idle.includes(await bubble(page)));
    g.clean(); await g.close();
  },
});
