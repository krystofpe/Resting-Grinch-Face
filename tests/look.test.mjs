// The look: the phone frame on wide screens, falling snow, the gift tag with her name, confetti, reduced motion.
import assert from 'node:assert/strict';
import { box, config, open, playForm, playLights, runTests, shot, waitScreen } from './helpers/game.mjs';

const DESKTOP = { width: 1280, height: 800 };
const within = (inner, outer, slack = 1) => inner.x >= outer.x - slack && inner.y >= outer.y - slack
  && inner.x + inner.width <= outer.x + outer.width + slack && inner.y + inner.height <= outer.y + outer.height + slack;
const pageScrolls = page => page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight || document.documentElement.scrollWidth > window.innerWidth);

await runTests({
  'on a desktop the game sits in a phone frame and the page does not scroll': async ({ browser, url }) => {
    const g = await open(browser, url, { desktop: true, viewport: DESKTOP, reducedMotion: 'no-preference' });
    const { page } = g;
    const phone = await box(page, '.phone'), app = await box(page, '#app');
    assert.equal(Math.round(app.width), 390, 'the screen is phone-wide');
    assert.ok(app.height <= 844 && app.height >= 600, `screen height ${app.height}`);
    assert.ok(within(app, phone), 'the screen is inside the frame');
    assert.ok(phone.width - app.width >= 16 && phone.width - app.width <= 40, 'a bezel on both sides');
    assert.ok(within(phone, { x: 0, y: 0, ...DESKTOP }), 'the whole phone is on screen');
    assert.equal(await pageScrolls(page), false);
    assert.equal(await page.textContent('.desk-note'), (await config(page)).deskNote);
    assert.ok(await page.locator('.desk-note').isVisible());
    await page.waitForTimeout(700);
    await page.screenshot({ path: shot('desktop-intro.png') });
    await page.fill('#name', 'Petra');
    await page.click('button.start');
    await waitScreen(page, 'gift');
    await page.waitForTimeout(700);
    await page.screenshot({ path: shot('desktop-gift.png') });
    g.clean(); await g.close();
  },

  'a screen taller than the frame scrolls inside the phone, not the page': async ({ browser, url }) => {
    const g = await open(browser, url, { desktop: true, viewport: { width: 1000, height: 620 }, step: 4 });
    const { page } = g;
    assert.ok(await page.evaluate(() => { const a = document.getElementById('app'); return a.scrollHeight > a.clientHeight; }), 'the form is taller than the screen');
    await page.locator('button.send').scrollIntoViewIfNeeded();
    assert.ok(within(await box(page, 'button.send'), await box(page, '#app')), 'Send can be scrolled into the screen');
    assert.equal(await pageScrolls(page), false);
    await playForm(page);
    assert.equal(await page.evaluate(() => document.getElementById('app').scrollTop), 0, 'a new card starts at the top');
    await page.locator('.interlude button.next').scrollIntoViewIfNeeded();
    assert.ok(within(await box(page, '.interlude button.next'), await box(page, '#app')));
    g.clean(); await g.close();
  },

  'Yes stays inside the phone screen on a desktop': async ({ browser, url }) => {
    const g = await open(browser, url, { desktop: true, viewport: { width: 1280, height: 640 }, step: 2 });
    const { page } = g;
    const cfg = (await config(page)).question;
    await page.waitForFunction(() => getComputedStyle(document.getElementById('app')).pointerEvents !== 'none');
    const missed = async () => Number((await page.textContent('.chip-missed')).replace(/\D/g, ''));
    for (let i = 1; i <= 5 && await page.getAttribute('button.yes', 'data-tired') === '0'; i++){
      const b = await box(page, 'button.yes'), was = await missed();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);   // it runs from the approaching mouse, or from the press
      assert.ok(await missed() > was, `chase ${i} counted`);
      assert.ok(within(await box(page, 'button.yes'), await box(page, '#app'), 12), `Yes inside the screen after chase ${i}`);
      await page.mouse.move(5, 5);
      await page.waitForTimeout(300);
    }
    assert.ok(await missed() >= 3);
    g.clean(); await g.close();
  },

  'on a phone there is no frame and no desktop note': async ({ browser, url }) => {
    const g = await open(browser, url);
    const { page } = g;
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.phone')).display), 'contents');
    assert.equal(await page.locator('.desk-note').isVisible(), false);
    const app = await box(page, '#app');
    assert.equal(Math.round(app.width), 390);
    assert.equal(Math.round(app.x), 0);
    g.clean(); await g.close();
  },

  'the gift tag carries her name, or "you" when it would not fit': async ({ browser, url }) => {
    for (const [name, text] of [['Petra', 'For Petra'], ['', 'For you'], ['Maximilianaaaaaaaaaaaaaa', 'For you']]){
      const g = await open(browser, url, { step: 1, name });
      assert.equal(await g.page.textContent('.gift-tag-text'), text);
      g.clean(); await g.close();
    }
  },

  'finishing a level throws confetti, unless motion is reduced': async ({ browser, url }) => {
    const moving = await open(browser, url, { step: 3, reducedMotion: 'no-preference' });
    await playLights(moving.page);
    assert.ok(await moving.page.locator('.confetti i').count() >= 12);
    await moving.page.waitForTimeout(500);
    await moving.page.screenshot({ path: shot('look-confetti.png') });
    moving.clean(); await moving.close();
    const still = await open(browser, url, { step: 3 });
    await playLights(still.page);
    assert.equal(await still.page.locator('.confetti i').count(), 0);
    still.clean(); await still.close();
  },

  'snow falls on the dark screens, confetti on the last one, and both hold still with reduced motion': async ({ browser, url }) => {
    const anim = page => page.evaluate(() => getComputedStyle(document.querySelector('.snow .flake')).animationName);
    const moving = await open(browser, url, { step: 2, reducedMotion: 'no-preference' });
    assert.ok(await moving.page.locator('.snow .flake').count() >= 12);
    assert.notEqual(await anim(moving.page), 'none');
    moving.clean(); await moving.close();
    const still = await open(browser, url, { step: 2 });
    assert.ok(await still.page.locator('.snow .flake').count() >= 12);
    assert.equal(await anim(still.page), 'none');
    assert.ok(within(await box(still.page, '.snow .flake >> nth=0'), await box(still.page, '#app'), 8), 'still flakes stay on screen');
    still.clean(); await still.close();
    const end = await open(browser, url, { step: 6, name: 'Petra', reducedMotion: 'no-preference' });
    assert.ok(await end.page.locator('.snow.party .flake').count() >= 12);
    end.clean(); await end.close();
  },
});
