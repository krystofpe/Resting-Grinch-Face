// The intro screen, the player's name, saving and resuming, broken saves, small phones.
import assert from 'node:assert/strict';
import { bubble, config, noHScroll, open, readSave, runTests, screen, shot, waitScreen } from './helpers/game.mjs';

await runTests({
  'the intro cancels Christmas and never names the grump': async ({ browser, url }) => {
    const g = await open(browser, url, { reducedMotion: 'no-preference' });
    const { page } = g;
    assert.equal(await screen(page), 'intro');
    const title = await page.locator('h1').textContent();
    assert.match(title, /Resting/);
    assert.match(title, /Grinch\s*Face/);
    assert.match(await bubble(page), /Christmas is cancelled this year\. I checked\. Please do not press Start\./);
    assert.equal(await page.locator('#name').getAttribute('placeholder'), 'your name');
    assert.ok(!(await page.locator('#app').textContent()).toUpperCase().includes('GRUMP'), 'no name for the grump');
    assert.match(await page.locator('.progress-pill').textContent(), /1\/7/);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: shot('01-intro.png') });
    g.clean(); await g.close();
  },

  'a typed name is saved and Start opens the gift': async ({ browser, url }) => {
    const g = await open(browser, url);
    await g.page.fill('#name', '  Petra ');
    await g.page.click('button.start');
    await waitScreen(g.page, 'gift');
    assert.deepEqual(await readSave(g.page), { v: 1, name: 'Petra', step: 1, muted: true });
    g.clean(); await g.close();
  },

  'Enter in the name field starts too': async ({ browser, url }) => {
    const g = await open(browser, url);
    await g.page.fill('#name', 'Petra');
    await g.page.press('#name', 'Enter');
    await waitScreen(g.page, 'gift');
    g.clean(); await g.close();
  },

  'an empty name gets one complaint, then is let through': async ({ browser, url }) => {
    const g = await open(browser, url);
    const { page } = g;
    const cfg = await config(page);
    await page.click('button.start');
    assert.equal(await screen(page), 'intro');
    assert.equal(await bubble(page), cfg.intro.noName);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'name');
    await page.click('button.start');
    await waitScreen(page, 'gift');
    assert.equal((await readSave(page)).name, '');
    g.clean(); await g.close();
  },

  'a double tap on Start moves exactly one step': async ({ browser, url }) => {
    const g = await open(browser, url);
    await g.page.fill('#name', 'Petra');
    await g.page.dblclick('button.start');
    await waitScreen(g.page, 'gift');
    await g.page.waitForTimeout(300);
    assert.equal((await readSave(g.page)).step, 1);
    assert.equal(await screen(g.page), 'gift');
    g.clean(); await g.close();
  },

  'a reload resumes at the saved level and keeps the name': async ({ browser, url }) => {
    const g = await open(browser, url, { step: 3, name: 'Petra' });
    assert.equal(await screen(g.page), 'lights');
    await g.page.reload();
    await waitScreen(g.page, 'lights');
    g.clean(); await g.close();
    const back = await open(browser, url, { step: 0, name: 'Petra' });
    assert.equal(await back.page.inputValue('#name'), 'Petra');
    back.clean(); await back.close();
  },

  'broken or foreign saves start at the intro': async ({ browser, url }) => {
    for (const save of ['{oops', '{"v":1,"step":99,"name":"A"}', '{"v":2,"step":3,"name":"A"}', '{"v":1,"step":2,"name":5}', 'null', '[]']){
      const g = await open(browser, url, { save });
      assert.equal(await screen(g.page), 'intro', `save ${save}`);
      g.clean(); await g.close();
    }
  },

  'without localStorage the game still plays': async ({ browser, url }) => {
    const g = await open(browser, url, { storageThrows: true });
    assert.equal(await screen(g.page), 'intro');
    await g.page.fill('#name', 'Petra');
    await g.page.click('button.start');
    await waitScreen(g.page, 'gift');
    g.clean(); await g.close();
  },

  'a 320 px phone has no sideways scroll': async ({ browser, url }) => {
    const g = await open(browser, url, { viewport: { width: 320, height: 640 } });
    assert.ok(await noHScroll(g.page));
    await g.page.screenshot({ path: shot('01-intro-320.png'), fullPage: true });
    g.clean(); await g.close();
  },
});
