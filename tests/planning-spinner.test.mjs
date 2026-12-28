import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('planning spinner follows the active response and reduced motion', { timeout: 30_000 }, async () => {
  const server = createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) throw new Error('invalid path');
      res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html' : 'application/javascript');
      res.end(await readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.messages?.length >= 2);
    const markers = () => page.evaluate(() => [...document.querySelector('#hermes-tui-host').shadowRoot.querySelectorAll('.ht-msg.assistant .ht-glyph')].map((el) => ({
      active: el.classList.contains('ht-planning'),
      text: el.textContent,
      frame: getComputedStyle(el, '::before').content,
      font: getComputedStyle(el, '::before').fontFamily,
      animation: getComputedStyle(el, '::before').animationName
    })));
    const initial = await markers();
    assert.ok(initial.length > 0);
    assert.ok(initial.every((marker) => !marker.active && marker.text === '┊'));

    const input = page.locator('#ht-input');
    await input.fill('An unsent draft\nwith a second line');
    const initialPosition = await page.evaluate(() => {
      const root = document.querySelector('#hermes-tui-host').shadowRoot;
      const input = root.querySelector('#ht-input').getBoundingClientRect();
      const prompt = root.querySelector('.ht-prompt').getBoundingClientRect();
      return { inputX: input.x, inputWidth: input.width, promptX: prompt.x };
    });

    await page.evaluate(() => { window.__HERMES_TUI_PREVIEW__.forceBusy(true); window.__hermesTui.refresh(); });
    const progress = await page.evaluate(() => {
      const root = document.querySelector('#hermes-tui-host').shadowRoot;
      const input = root.querySelector('#ht-input');
      const bar = root.querySelector('.ht-progress');
      const rect = bar.getBoundingClientRect();
      const prompt = root.querySelector('.ht-prompt').getBoundingClientRect();
      const cell = root.querySelector('.ht-progress-cell').getBoundingClientRect();
      return { inputHidden: input.hidden, barHidden: bar.hidden, x: rect.x, y: rect.y,
        barWidth: rect.width, cellWidth: cell.width, promptX: prompt.x, promptY: prompt.y,
        promptHeight: prompt.height, html: bar.innerHTML, text: bar.textContent };
    });
    assert.ok(progress.inputHidden && !progress.barHidden && progress.promptHeight > 0);
    assert.ok(Math.abs(progress.x - initialPosition.inputX) < 1 && Math.abs(progress.y - progress.promptY) < 1);
    assert.ok(Math.abs(progress.promptX - initialPosition.promptX) < 1);
    assert.ok(Math.abs(progress.barWidth - initialPosition.inputWidth) < 1,
      'the progress bar should span the full width of the hidden input');
    assert.match(progress.text, /^━+$/);
    assert.equal(progress.text.length, Math.max(1, Math.floor(progress.barWidth / progress.cellWidth)),
      'the gradient should fill every character cell in the available width');
    assert.ok(progress.text.length > 60, 'the bar should no longer stop at 60 cells');
    await page.waitForFunction((html) => document.querySelector('#hermes-tui-host').shadowRoot.querySelector('.ht-progress').innerHTML !== html, progress.html, { timeout: 3000 });
    const active = await markers();
    assert.equal(active.filter((marker) => marker.active).length, 1);
    assert.ok(active.slice(0, -1).every((marker) => !marker.active && marker.text === '┊'));
    assert.match(active.at(-1).font, /HTPlanning/);
    assert.equal(active.at(-1).animation, 'ht-planning');
    const firstFrame = active.at(-1).frame;
    await page.waitForTimeout(250);
    assert.notEqual((await markers()).at(-1).frame, firstFrame, 'the displayed frame advances');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal((await markers()).at(-1).animation, 'none');
    assert.equal((await markers()).at(-1).frame, '"⠋"');
    await page.waitForTimeout(100);
    const stillFrame = await page.locator('.ht-progress').innerHTML();
    await page.waitForTimeout(180);
    assert.equal(await page.locator('.ht-progress').innerHTML(), stillFrame, 'reduced motion keeps a still gradient');
    await page.setViewportSize({ width: 800, height: 900 });

    await page.evaluate(() => { window.__HERMES_TUI_PREVIEW__.forceBusy(false); window.__hermesTui.refresh(); });
    assert.ok((await markers()).every((marker) => !marker.active && marker.text === '┊'));
    assert.equal(await input.inputValue(), 'An unsent draft\nwith a second line');
    assert.equal(await input.isVisible(), true);
    assert.ok((await input.boundingBox()).height > 25, 'a multiline draft retains its height after resize');
    assert.equal(await page.locator('.ht-progress').isVisible(), false);

    await page.evaluate(() => {
      const messages = document.querySelector('#messages');
      messages.insertAdjacentHTML('beforeend', '<div class="ds-message"><div class="fbb737a4">A new question</div></div>');
      window.__HERMES_TUI_PREVIEW__.forceBusy(true);
      window.__hermesTui.refresh();
    });
    assert.ok((await markers()).every((marker) => !marker.active && marker.text === '┊'), 'the previous answer stays still while waiting for a new response');
    await page.evaluate(() => {
      document.querySelector('#messages').insertAdjacentHTML('beforeend', '<div class="ds-message"><div class="ds-markdown ds-assistant-message-main-content">A new answer</div></div>');
      window.__hermesTui.refresh();
    });
    const next = await markers();
    assert.ok(next.length >= 2);
    assert.ok(next.slice(0, -1).every((marker) => !marker.active && marker.text === '┊'));
    assert.ok(next.at(-1).active, 'only the new answer spins');
    await page.keyboard.press('Control+k');
    const picker = page.locator('.ht-modal-input');
    await picker.fill('/stop');
    await picker.press('Enter');
    await page.waitForFunction(() => !window.__hermesTui.state.busy);
    assert.equal(await input.isVisible(), true, 'the command palette can stop generation while the input is hidden');
    assert.equal(await input.inputValue(), 'An unsent draft\nwith a second line');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
