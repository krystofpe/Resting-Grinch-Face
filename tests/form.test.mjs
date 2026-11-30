// Level 4, the wish form: 12-character wish, a slider birthday that must be moved, a password with a reindeer;
// the grump accepts anything after 4 failed sends.
import assert from 'node:assert/strict';
import { bubble, config, open, playForm, ruleStates, runTests, screen, shot } from './helpers/game.mjs';

await runTests({
  'password rules update live, the third appears late': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4 });
    const { page } = g;
    await page.fill('#password', 'abc');
    assert.deepEqual(await ruleStates(page), ['0', '0']);
    await page.fill('#password', 'myreindeer');
    assert.deepEqual(await ruleStates(page), ['1', '1', '0']);
    assert.equal(await page.textContent('ul.rules li:nth-child(3)'), (await config(page)).form.passwordRules[2].text);
    await page.fill('#password', 'myreindeer7');
    assert.deepEqual(await ruleStates(page), ['1', '1', '1']);
    await page.fill('#password', 'x');
    assert.deepEqual(await ruleStates(page), ['0', '0', '0'], 'a revealed rule stays');
    g.clean(); await g.close();
  },

  'the birthday slider spans 1900 to today and starts on 14 February 1931': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4 });
    const { page } = g;
    assert.equal(await page.textContent('.dob-value'), '14 February 1931');
    assert.equal(await page.getAttribute('#dob', 'min'), '0');
    const today = Math.floor((Date.now() - Date.UTC(1900, 0, 1)) / 864e5);
    assert.equal(Number(await page.getAttribute('#dob', 'max')), today);
    await page.fill('#dob', '0');
    assert.equal(await page.textContent('.dob-value'), '1 January 1900');
    assert.equal(await page.getAttribute('#dob', 'aria-valuetext'), '1 January 1900');
    await page.click('button.show-password');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('password')).webkitTextSecurity), 'none');
    g.clean(); await g.close();
  },

  'the password field stays hidden but never wakes up a password manager': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4 });
    const { page } = g;
    assert.equal(await page.locator('input[type="password"]').count(), 0);
    assert.equal(await page.getAttribute('#password', 'autocomplete'), 'off');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('password')).webkitTextSecurity), 'disc');
    g.clean(); await g.close();
  },

  'honest play: a short wish, a moved birthday, a festive password': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4, reducedMotion: 'no-preference' });
    const { page } = g;
    const cfg = (await config(page)).form;
    assert.equal(await bubble(page), cfg.quips.intro);
    await page.fill('#wish', 'Snow');
    await page.fill('#dob', '33000');
    await page.fill('#password', 'hohoho123');
    await page.click('button.send');
    assert.equal(await screen(page), 'form');
    assert.equal(await bubble(page), cfg.quips.errors.password);
    assert.equal(await page.getAttribute('#password', 'aria-invalid'), 'true');
    await page.waitForTimeout(300);
    await page.screenshot({ path: shot('05-form.png') });
    await page.fill('#password', 'myreindeer7');
    await page.click('button.send');
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'each broken field gets its own complaint': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4 });
    const { page } = g;
    const { errors } = (await config(page)).form.quips;
    await page.click('button.send');
    assert.equal(await bubble(page), errors.wish);
    assert.equal(await page.getAttribute('#wish', 'aria-invalid'), 'true');
    await page.fill('#wish', 'A pony please');
    await page.click('button.send');
    assert.equal(await bubble(page), errors.wishLong);
    await page.fill('#wish', 'A pony');
    await page.click('button.send');
    assert.equal(await bubble(page), errors.dob);
    assert.equal(await page.getAttribute('#wish', 'aria-invalid'), 'false');
    assert.equal(await screen(page), 'form');
    g.clean(); await g.close();
  },

  'fuse: after 4 failed sends the form is accepted anyway': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4 });
    const { page } = g;
    const cfg = (await config(page)).form;
    for (let i = 1; i < cfg.giveUpAfterSubmits; i++){
      await page.click('button.send');
      assert.equal(await screen(page), 'form');
      assert.ok(!(await page.$('.interlude')), `still the form after ${i}`);
    }
    await page.click('button.send');
    assert.equal(await bubble(page), cfg.quips.giveUp);
    await page.waitForSelector('.interlude');
    g.clean(); await g.close();
  },

  'the helper plays it through on a small phone': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 4, viewport: { width: 320, height: 568 } });
    await playForm(g.page);
    g.clean(); await g.close();
  },
});
