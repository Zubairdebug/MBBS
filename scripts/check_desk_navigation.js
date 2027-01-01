// Playwright helper. Use a fresh Chromium page with hasTouch enabled.
// Run with the back/forward cache disabled to exercise a full rebuild on Back.
const assert = require('node:assert/strict');

module.exports = async function checkDeskNavigation(page, deskURL) {
  const input = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => input.send('Input.dispatchTouchEvent', {type, touchPoints});
  const centre = async selector => {
    const {x, y, width, height} = await page.locator(selector).boundingBox();
    return {x:x + width / 2, y:y + height / 2};
  };
  const view = () => page.locator('#desk-tabs [aria-selected="true"]').getAttribute('data-view');
  const swipe = async (point, dx) => {
    await touch('touchStart', point);
    await touch('touchMove', {...point, x:point.x + dx});
    await touch('touchEnd');
  };
  await page.goto(deskURL + '#archive');
  const visits = await page.evaluate(() => history.length);
  const library = await centre('#tab-archive'), links = await centre('#tab-evidence');
  await touch('touchStart', library);
  await touch('touchMove', links);
  assert.equal(await view(), 'evidence', 'dragging across labels follows the finger');
  await touch('touchMove', library);
  await touch('touchEnd');
  assert.equal(await view(), 'archive');
  assert.equal(await page.locator('.dune-gloss:visible').count(), 0);
  await swipe(await centre('#archive-study h3'), 90);
  assert.equal(await view(), 'evidence');
  await swipe(await centre('#ties-where'), 90);
  assert.equal(await view(), 'tray');
  await swipe(await centre('#dune-title'), -90);
  assert.equal(await view(), 'evidence');
  await swipe(await centre('#ties-where'), -90);
  assert.equal(await view(), 'archive');
  assert.equal(await page.evaluate(() => history.length), visits, 'no extra Back steps');
  await input.detach();

  await page.reload();
  assert.equal(await view(), 'archive');
  const chapter = '#phase-2 .subject .ch[data-k="gen_ch01"]';
  await page.locator('#phase-2 > summary').tap();
  await page.locator(chapter + ' > summary').tap();
  await page.locator('#lesson-gen_ch01').selectOption('3');
  await page.locator(chapter + ' .archive-lesson a').tap();
  await page.waitForURL('**/pharma/general_pharmacology.html#m3');
  async function backToChapter() {
    await page.goBack({waitUntil:'commit'});
    await page.locator('#tab-archive[aria-selected="true"]').waitFor();
    await page.locator(chapter + '[open] .archive-lesson a').waitFor({state:'visible'});
    assert.equal(await page.locator('#lesson-gen_ch01').inputValue(), '3');
    await page.waitForFunction(selector => {
      const summary = document.querySelector(selector), rect = summary.getBoundingClientRect();
      return document.activeElement === summary &&
        rect.top >= document.querySelector('#hub-header').getBoundingClientRect().bottom &&
        rect.bottom <= innerHeight;
    }, chapter + ' > summary');
  }
  await backToChapter();
  await page.goForward({waitUntil:'commit'});
  await page.locator('#m3').waitFor({state:'attached'});
  await backToChapter();
  await page.reload();
  assert.equal(await page.locator('.phase[open]').count(), 0, 'fresh visits start closed');
};
