import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.css': 'text/css; charset=utf-8'
};

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate));
}

function startServer(root) {
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      const filePath = path.resolve(root, pathname.replace(/^\/+/, ''));
      if (!filePath.startsWith(root + path.sep)) {
        res.writeHead(403);
        res.end();
        return;
      }
      const data = await readFile(filePath);
      res.writeHead(200, {
        'content-type': TYPES[path.extname(filePath)] || 'application/octet-stream',
        'cache-control': 'no-store'
      });
      res.end(data);
    } catch (_) {
      res.writeHead(404);
      res.end('not found');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

// A fresh browser context per test run keeps preview localStorage isolated from
// the user's real DeepSeek tabs.
test('preview: KaTeX, uploads, tabs and responsive layout', { timeout: 90_000 }, async () => {
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  const katexPkg = JSON.parse(await readFile(path.join(ROOT, 'node_modules', 'katex', 'package.json'), 'utf8'));
  const builtSize = (await readFile(path.join(ROOT, 'deepseek', 'hermes-tui.user.js'))).length;
  assert.ok(builtSize < 4_000_000, 'built script should remain compact with bundled animation frames');
  const executablePath = chromePath();
  assert.ok(executablePath, 'no Chrome binary found (set CHROME_PATH to run the browser tests)');

  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const tempDir = await mkdtemp(path.join(tmpdir(), 'hermes-tui-test-'));
  const fixturePath = path.join(tempDir, 'upload-fixture.txt');
  await writeFile(fixturePath, 'DeepSeek upload fixture\nline 2\n');

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const original = proto.fillRect;
      proto.fillRect = function (x, y, w, h) {
        if (window.__htRecordFills) {
          const dpr = window.devicePixelRatio || 1;
          (window.__htFillRects ||= []).push([x / dpr, y / dpr, w / dpr, h / dpr, this.globalAlpha]);
        }
        return original.apply(this, arguments);
      };
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(String(error)));
    await page.goto(`${baseUrl}/deepseek/preview.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__hermesTui?.state?.built === true);
    await page.waitForFunction(() => window.__hermesTui?.state?.messages?.length >= 2);

    const intro = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const app = root.querySelector('.ht-app');
      const typographySelectors = [
        '.ht-tagline', '.ht-panel-title', '.ht-tool-row', '.ht-acc-count', '.ht-panel-summary',
        '.ht-body p', '.ht-body h2', '.ht-body h3', '.ht-think-meta', '.ht-think-body',
        '.ht-code-head', '.ht-code pre', '.ht-tab', '.ht-tab-title', '.ht-status',
        '.ht-footer', '#ht-input', '.ht-attachments'
      ];
      const typography = typographySelectors.flatMap((selector) =>
        [...root.querySelectorAll(selector)].slice(0, 2).map((element) => ({
          selector,
          fontSize: getComputedStyle(element).fontSize,
          lineHeight: getComputedStyle(element).lineHeight
        }))
      );
      return {
        version: window.__hermesTui.version,
        katexVersion: window.__hermesTui.katexVersion,
        summary: root.querySelector('#ht-panel-summary')?.innerText || root.querySelector('.ht-panel-summary')?.innerText,
        logoLabel: root.querySelector('.ht-logo')?.getAttribute('aria-label'),
        logoText: root.querySelector('.ht-logo')?.innerText || '',
        tagline: root.querySelector('.ht-tagline')?.innerText,
        panelTitle: root.querySelector('.ht-panel-title')?.innerText,
        sections: [...root.querySelectorAll('details.ht-acc > summary')].map((node) => node.innerText.trim()),
        panelText: root.querySelector('#ht-panel')?.innerText || '',
        overlayText: root.querySelector('.ht-app')?.innerText || '',
        scrollbar: getComputedStyle(root.querySelector('#ht-scroll')).scrollbarWidth,
        font: parseFloat(getComputedStyle(app).fontSize),
        logoFont: getComputedStyle(root.querySelector('.ht-logo')).fontSize,
        lineHeight: parseFloat(getComputedStyle(app).lineHeight),
        fontFamily: getComputedStyle(app).fontFamily,
        typography,
        think: root.querySelectorAll('#ht-messages .ht-think').length,
        katex: root.querySelectorAll('#ht-messages .katex').length,
        displayMath: root.querySelectorAll('#ht-messages .ht-math-display').length,
        katexErrors: root.querySelectorAll('#ht-messages .katex-error').length,
        mathFallback: root.querySelectorAll('#ht-messages .ht-math-fallback').length,
        rawMathToken: (root.querySelector('#ht-messages')?.innerText || '').includes('⟦math:'),
        tables: root.querySelectorAll('#ht-messages .ht-table').length,
        tableRows: root.querySelectorAll('#ht-messages .ht-table tr').length,
        listItems: root.querySelectorAll('#ht-messages .ht-list-item').length,
        blockquotes: root.querySelectorAll('#ht-messages blockquote').length,
        codeBlocks: root.querySelectorAll('#ht-messages .ht-code').length,
        messagesText: root.querySelector('#ht-messages')?.innerText || ''
      };
    });
    assert.equal(intro.version, pkg.version);
    assert.equal(intro.katexVersion, katexPkg.version);
    assert.match(intro.summary || '', /9 bindings · 5 faculties/);
    assert.equal(intro.logoLabel, 'D33P/S33K');
    assert.match(intro.tagline, /d33p_s33k/);
    assert.match(intro.tagline, /probability_surface/);
    assert.match(intro.tagline, /latent_abyss/);
    assert.match(intro.panelTitle, /DeepSeek Web/);
    assert.ok(intro.sections.some((title) => title.includes('DeepSeek Web Substrate')));
    assert.ok(intro.sections.some((title) => title.includes('DeepSeek Faculty Matrix')));
    assert.ok(intro.sections.some((title) => title.includes('Overlay Concordat')));
    assert.ok(!intro.overlayText.includes('Hermes'), 'the overlay should not retain Hermes branding');
    assert.ok(!intro.overlayText.includes('Nous Research'), 'the overlay should not retain Nous branding');
    for (const stale of ['Hermes Agent', 'Nous Research', 'Available Tools', 'Available Skills', 'System Prompt', 'Smart Search', 'DeepSeek Web Surface', 'DeepSeek Capabilities', 'Overlay Contract']) {
      assert.ok(!intro.panelText.includes(stale), `stale UI label: ${stale}`);
    }
    assert.ok(!/[\u4e00-\u9fff]/.test(intro.tagline + intro.panelText + intro.logoText), 'top TUI labels should be English');
    assert.equal(intro.scrollbar, 'none', 'transcript scrollbar should be hidden');
    assert.equal(intro.font, 12, 'terminal text should use one fixed 12px cell');
    assert.equal(intro.logoFont, '12px', 'ASCII art should use the same cell size at desktop');
    assert.ok(Math.abs(intro.lineHeight - 16.8) < 0.01, 'terminal rows should share a 1.4 line height');
    assert.match(intro.fontFamily, /Menlo/);
    assert.match(intro.fontFamily, /Consolas/);
    assert.match(intro.fontFamily, /NSimSun/);
    assert.match(intro.fontFamily, /PingFang SC/);
    assert.match(intro.fontFamily, /HTMonoSymbols/);
    assert.ok(!intro.fontFamily.includes('JetBrains Mono'), 'large Latin fonts should not be embedded');
    assert.ok(!intro.fontFamily.includes('HTMonoLatin'), 'large Latin font face should not be embedded');
    assert.ok(!intro.fontFamily.includes('HTMonoCJK'), 'large CJK font face should not be embedded');
    assert.ok(intro.typography.length >= 8);
    for (const sample of intro.typography) {
      assert.equal(sample.fontSize, '12px', `${sample.selector}: non-terminal font size`);
      assert.equal(sample.lineHeight, '16.8px', `${sample.selector}: non-terminal line height`);
    }
    const embeddedFonts = await page.evaluate(async () => {
      const probes = [['400 12px "HTMonoSymbols"', '\u2800\u2801\u2803']];
      await Promise.all(probes.map(([spec, text]) => document.fonts.load(spec, text)));
      const names = [...new Set(
        [...document.fonts]
          .map((face) => face.family.replace(/["']/g, ''))
          .filter((name) => name.startsWith('HTMono'))
      )].sort();
      return {
        hasStyle: Boolean(document.getElementById('hermes-tui-font-faces')),
        names,
        checks: Object.fromEntries(probes.map(([spec]) => [spec, document.fonts.check(spec)]))
      };
    });
    assert.ok(embeddedFonts.hasStyle, 'embedded font @font-face style should be injected');
    assert.deepEqual(embeddedFonts.names, ['HTMonoSymbols'], 'only the small symbol fallback should be embedded');
    for (const [spec, loaded] of Object.entries(embeddedFonts.checks)) {
      assert.ok(loaded, `embedded font not loaded: ${spec}`);
    }
    const theme = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const style = (selector, property) => getComputedStyle(root.querySelector(selector))[property];
      return {
        background: style('.ht-app', 'backgroundColor'),
        codeSurface: style('.ht-code', 'backgroundColor'),
        panelTitle: style('.ht-panel-title', 'color'),
        activeTab: style('.ht-tab.active', 'color'),
        activeTabBackground: style('.ht-tab.active', 'backgroundColor'),
        logo: [...root.querySelectorAll('.ht-logo span')].map((el) => getComputedStyle(el).color)
      };
    });
    assert.equal(theme.background, 'rgb(0, 0, 0)', 'background should use #000000');
    assert.equal(theme.codeSurface, 'rgb(9, 12, 22)', 'code surfaces should use #090C16');
    assert.equal(theme.panelTitle, 'rgb(77, 107, 254)', 'primary text should use DeepSeek Blue');
    assert.equal(theme.activeTab, 'rgb(165, 181, 255)', 'active tabs should use the light blue label');
    assert.equal(theme.activeTabBackground, 'rgb(41, 63, 166)', 'active tabs should use the deep blue row');
    assert.equal(theme.logo.length, 6);
    assert.equal(theme.logo[0], 'rgb(77, 107, 254)', 'logo gradient should start at DeepSeek Blue');
    assert.equal(theme.logo[theme.logo.length - 1], 'rgb(165, 181, 255)', 'logo gradient should end at #A5B5FF');
    assert.ok(!theme.logo.includes('rgb(255, 215, 0)'), 'logo gradient should no longer contain gold');
    const rest = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const canvas = root.querySelector('.ht-chromatic-overlay');
      const body = root.querySelector('#ht-messages .ht-msg.assistant .ht-body');
      return {
        blocks: window.__hermesTui.state.blocks,
        enabled: window.__hermesTui.state.chromaticLayer?.enabled,
        messagesActive: root.querySelector('#ht-messages').classList.contains('chromatic-active'),
        scrollAnchor: getComputedStyle(root.querySelector('#ht-scroll')).overflowAnchor,
        canvasDisplay: canvas ? getComputedStyle(canvas).display : null,
        bodyFill: body ? getComputedStyle(body).webkitTextFillColor : null,
        palette: window.__hermesTui.state.chromaticPalette
      };
    });
    assert.equal(rest.blocks, true);
    assert.equal(rest.enabled, true);
    assert.equal(rest.messagesActive, false, 'the transcript must stay text at rest');
    assert.equal(rest.scrollAnchor, 'none', 'the transcript should opt out of browser scroll anchoring');
    assert.equal(rest.canvasDisplay, 'none', 'the block canvas should stay hidden at rest');
    assert.notEqual(rest.bodyFill, 'rgba(0, 0, 0, 0)', 'completed answers must stay readable');
    assert.equal(rest.palette, 'cmyk');
    const rates = await page.evaluate(() => window.__hermesTui.state.chromaticLayer.rates);
    assert.ok(rates.live > 48, 'the live answer should reveal faster than the old 48 glyphs/second ceiling');
    assert.ok(rates.live * 4 <= rates.context, 'the new answer should reveal much more slowly than prior context');
    assert.ok(rates.context < rates.restore, 'context blocks should reveal slightly slower than they clear');
    assert.ok(rates.context / rates.restore > 0.7, 'context reveal and text restore should stay close in speed');

    const pinned = await page.evaluate(async () => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const scroller = root.querySelector('#ht-scroll');
      const positions = () => ['#ht-tabs', '#ht-chrome', '.ht-banner', '#ht-panel'].map((selector) => {
        const rect = root.querySelector(selector).getBoundingClientRect();
        return [rect.top, rect.left];
      });
      scroller.scrollTop = 0;
      const before = positions();
      scroller.scrollTop = Math.min(240, scroller.scrollHeight - scroller.clientHeight);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const after = positions();
      return { scrollTop: scroller.scrollTop, before, after };
    });
    assert.ok(pinned.scrollTop > 0, 'the transcript should be scrollable for the sticky chrome check');
    for (let i = 0; i < pinned.before.length; i++) {
      assert.ok(Math.abs(pinned.before[i][0] - pinned.after[i][0]) <= 1, `chrome ${i} should stay pinned while scrolling`);
      assert.ok(Math.abs(pinned.before[i][1] - pinned.after[i][1]) <= 1, `chrome ${i} should not drift horizontally`);
    }
    await page.evaluate(() => { document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop = 0; });

    await page.locator('#ht-input').fill('/blocks');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__hermesTui.state.blocks === false);
    assert.equal(await page.evaluate(() => window.__hermesTui.state.chromaticLayer.enabled), false);
    await page.locator('#ht-input').fill('/blocks');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__hermesTui.state.blocks === true && window.__hermesTui.state.chromaticLayer.enabled === true);

    await page.evaluate(() => {
      const api = window.__hermesTui;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const scroll = root.querySelector('#ht-scroll');
      api.state.follow = false;
      scroll.scrollTop = Math.min(180, scroll.scrollHeight - scroll.clientHeight);
    });
    await page.waitForTimeout(120);
    const beforeHold = await page.evaluate(() => document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop);
    await page.locator('#ht-input').fill('/blocks-all');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return window.__hermesTui.state.chromaticLayer?.holdAll === true &&
        root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        (window.__hermesTui.state.chromaticLayer?.glyphs || 0) > 0;
    });
    const afterHold = await page.evaluate(() => document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop);
    assert.equal(afterHold, beforeHold, '/blocks-all should not move the transcript scroll position');
    await page.waitForFunction(() => (window.__hermesTui.state.chromaticLayer?.katexBoxes || 0) > 0);
    await page.evaluate(() => { document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop = 0; });
    await page.waitForTimeout(120);
    const blocks = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const canvas = root.querySelector('.ht-chromatic-overlay');
      const canvasStyle = canvas && getComputedStyle(canvas);
      const fill = (selector) => getComputedStyle(root.querySelector(selector)).webkitTextFillColor;
      return {
        active: root.querySelector('#ht-messages').classList.contains('chromatic-active'),
        glyphs: window.__hermesTui.state.chromaticLayer.glyphs,
        katexBoxes: window.__hermesTui.state.chromaticLayer.katexBoxes,
        canvas: canvas ? {
          display: canvasStyle.display,
          zIndex: canvasStyle.zIndex,
          opacity: canvasStyle.opacity,
          width: canvas.width,
          height: canvas.height
        } : null,
        canvasOpacityChain: (() => {
          const chain = [];
          let node = canvas;
          while (node) {
            chain.push(getComputedStyle(node).opacity);
            node = node.parentElement || (node.getRootNode() && node.getRootNode().host) || null;
          }
          return chain;
        })(),
        messagesFill: fill('#ht-messages'),
        userSelect: getComputedStyle(root.querySelector('#ht-messages')).userSelect,
        glyphItems: [...root.querySelectorAll('.ht-glyph')].map((el) => ({
          text: el.innerText.trim(),
          fill: getComputedStyle(el).webkitTextFillColor
        })),
        katexChildVisibility: (() => {
          const child = root.querySelector('.katex .katex-html');
          return child ? getComputedStyle(child).visibility : null;
        })(),
        tabsFill: fill('.ht-tab.active'),
        panelFill: fill('.ht-panel-title'),
        taglineFill: fill('.ht-tagline'),
        footerFill: fill('#ht-status')
      };
    });
    assert.ok(blocks.active, 'the all-blocks demo should activate the transcript');
    assert.ok(blocks.glyphs > 0, 'color blocks should be drawn');
    assert.ok(blocks.katexBoxes > 0, 'each visible KaTeX block should be drawn as one block grid');
    assert.equal(blocks.katexChildVisibility, 'hidden', 'KaTeX internals should be replaced by the block grid');
    assert.equal(blocks.canvas?.display, 'block');
    assert.equal(blocks.canvas?.zIndex, '2');
    assert.equal(blocks.canvas?.opacity, '1');
    assert.ok(blocks.canvasOpacityChain.every((value) => Number(value) === 1), 'no ancestor opacity should multiply the canvas alpha');
    assert.ok(blocks.canvas?.width >= 1440, 'canvas should cover the viewport at DPR');
    assert.equal(blocks.messagesFill, 'rgba(0, 0, 0, 0)', 'transcript text should be replaced by blocks');
    assert.equal(blocks.userSelect, 'none', 'the blockified transcript should not expose selectable text');
    assert.ok(blocks.glyphItems.some((glyph) => glyph.text === '┊'), 'the assistant message glyph should remain a text glyph');
    for (const glyph of blocks.glyphItems) assert.notEqual(glyph.fill, 'rgba(0, 0, 0, 0)', `${glyph.text}: message glyphs should stay readable`);
    for (const [name, fill] of Object.entries({
      tabsFill: blocks.tabsFill,
      panelFill: blocks.panelFill,
      taglineFill: blocks.taglineFill,
      footerFill: blocks.footerFill
    })) assert.notEqual(fill, 'rgba(0, 0, 0, 0)', `${name}: top/bottom chrome should remain visible`);

    const fillData = await page.evaluate(async () => {
      window.__htFillRects = [];
      window.__htRecordFills = true;
      window.__hermesTui.state.chromaticLayer.refresh();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.__htRecordFills = false;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const view = root.querySelector('#ht-scroll').getBoundingClientRect();
      const inline = [...root.querySelectorAll('#ht-messages .katex')]
        .filter((el) => !el.closest('.katex-display'))
        .map((el) => el.getBoundingClientRect())
        .find((rect) => rect.width > 0 && rect.top >= view.top && rect.bottom <= view.bottom);
      return {
        fills: window.__htFillRects,
        inlineFormula: inline ? [inline.left, inline.top, inline.right, inline.bottom] : null
      };
    });
    const { fills, inlineFormula } = fillData;
    assert.ok(fills.length > 100, 'the all-block demo should draw a full field of blocks');
    assert.ok(fills.every(([, , , h]) => Math.abs(h - 12) <= 0.05), 'all blocks and bars should use the font-size height');
    assert.ok(fills.some(([, , w, h]) => Math.abs(w - 12) <= 0.05 && Math.abs(h - 12) <= 0.05), 'wide glyphs should be full squares');
    assert.ok(fills.some(([, , w, h]) => w > 5 && w < 8 && Math.abs(h - 12) <= 0.05), 'narrow glyphs should be letter-width bars');
    const squareFills = fills.filter(([, , w, h]) => Math.abs(w - 12) <= 0.05 && Math.abs(h - 12) <= 0.05);
    assert.ok(
      squareFills.some(([x, y]) => squareFills.some(([x2, y2]) => Math.abs(y - y2) <= 0.05 && Math.abs(x2 - x - 12) <= 0.05)),
      'display math should use adjacent 12px blocks'
    );
    assert.ok(inlineFormula, 'an inline formula should be visible for the block geometry check');
    const seenFills = new Set();
    const uniqueFills = fills.filter(([x, y, w, h]) => {
      const key = [x, y, w, h].map((value) => value.toFixed(2)).join(',');
      if (seenFills.has(key)) return false;
      seenFills.add(key);
      return true;
    });
    const inlineFills = uniqueFills.filter(([x, y, w, h]) => {
      const cx = x + w / 2, cy = y + h / 2;
      return cx >= inlineFormula[0] && cx <= inlineFormula[2] && cy >= inlineFormula[1] && cy <= inlineFormula[3];
    });
    assert.ok(inlineFills.length >= 2, 'inline KaTeX should cover its width with a row of blocks');
    inlineFills.sort((a, b) => a[0] - b[0]);
    assert.ok(inlineFills.every(([, y, w, h]) => Math.abs(y - inlineFills[0][1]) <= 1 && w > 0 && w <= 12 && h === 12),
      'inline formula blocks should have a common baseline and line height');
    assert.ok(Math.abs(inlineFills[0][0] - inlineFormula[0]) <= 1 &&
      Math.abs(inlineFills.at(-1)[0] + inlineFills.at(-1)[2] - inlineFormula[2]) <= 1,
      'inline formula blocks should cover the whole formula width');
    for (let i = 1; i < inlineFills.length; i++) {
      assert.ok(Math.abs(inlineFills[i][0] - inlineFills[i - 1][0] - inlineFills[i - 1][2]) <= .05,
        'inline formula blocks should meet without gaps');
    }

    const alphaValues = [...new Set(fills.map(([, , , , alpha]) => Number(alpha).toFixed(4)))]
      .map(Number)
      .sort((a, b) => a - b);
    assert.deepEqual(
      alphaValues,
      [0.25, 0.45, 0.65, 0.85, 1],
      'the canvas should apply each configured opacity once without extra alpha multiplication'
    );

    const histogram = await page.evaluate(() => window.__hermesTui.getChromaticHistogram());
    assert.deepEqual(histogram.config.opacityLevels, [0.25, 0.45, 0.65, 0.85, 1]);
    assert.deepEqual(histogram.config.opacityWeights, [0.10, 0.15, 0.25, 0.30, 0.20]);
    assert.equal(histogram.config.opacityContrast, 1);
    assert.equal(histogram.config.visualEntropy, 1);
    assert.equal(histogram.active, true);
    const layerTotals = await page.evaluate(() => ({
      total: window.__hermesTui.state.chromaticLayer.total,
      glyphs: window.__hermesTui.state.chromaticLayer.glyphs
    }));
    assert.equal(histogram.generated.total, layerTotals.total);
    assert.equal(histogram.visible.total, layerTotals.glyphs);
    for (const section of [histogram.generated, histogram.visible]) {
      assert.equal(section.levels.length, 5);
      assert.equal(
        section.levels.reduce((sum, level) => sum + level.count, 0),
        section.total,
        `${section === histogram.generated ? 'generated' : 'visible'}: histogram counts should sum to the total`
      );
      for (const level of section.levels) {
        assert.ok(
          Math.abs(level.ratio - level.weight) < 0.03,
          `opacity ${level.opacity}: actual ${level.ratio} should match weight ${level.weight}`
        );
      }
    }

    await page.locator('#ht-input').fill('/blocks-stats');
    await page.keyboard.press('Enter');
    const statsDialog = page.getByRole('dialog', { name: 'Chromatic Opacity Histogram' });
    await statsDialog.waitFor();
    const statsText = await statsDialog.locator('.ht-help').innerText();
    assert.match(statsText, /Generated blocks: \d+/);
    assert.match(statsText, /Visible blocks: \d+/);
    assert.match(statsText, /0\.25\s+10\.0%/);
    assert.match(statsText, /1\.00\s+20\.0%/);
    await page.keyboard.press('Escape');

    const independent = await page.evaluate(() => {
      const api = window.__hermesTui;
      const initial = api.getChromaticHistogram();
      const counts = initial.generated.levels.map((level) => level.count);
      api.setChromaticRenderConfig({ visualEntropy: 0 });
      const entropy = api.getChromaticHistogram();
      api.setChromaticRenderConfig({ visualEntropy: 1, opacityContrast: 0.5 });
      const contrast = api.getChromaticHistogram();
      api.setChromaticRenderConfig({ opacityWeights: [1, 0, 0, 0, 0] });
      const weighted = api.getChromaticHistogram();
      api.setChromaticRenderConfig({ opacityLevels: null, opacityWeights: null, opacityContrast: 1, visualEntropy: 1 });
      return {
        counts,
        entropyCounts: entropy.generated.levels.map((level) => level.count),
        contrastCounts: contrast.generated.levels.map((level) => level.count),
        contrastLevels: contrast.effectiveOpacityLevels,
        weightedCounts: weighted.generated.levels.map((level) => level.count),
        weightedTotal: weighted.generated.total,
        restored: api.getChromaticRenderConfig()
      };
    });
    assert.deepEqual(independent.entropyCounts, independent.counts, 'visual entropy should not change opacity selection');
    assert.deepEqual(independent.contrastCounts, independent.counts, 'opacity contrast should not change level selection counts');
    assert.notDeepEqual(independent.contrastLevels, [0.25, 0.45, 0.65, 0.85, 1], 'opacity contrast should change the rendered ramp');
    assert.equal(independent.weightedCounts[0], independent.weightedTotal);
    assert.deepEqual(independent.weightedCounts.slice(1), [0, 0, 0, 0], 'opacity weights should drive level selection');
    assert.deepEqual(independent.restored.opacityLevels, [0.25, 0.45, 0.65, 0.85, 1]);
    assert.deepEqual(independent.restored.opacityWeights, [0.10, 0.15, 0.25, 0.30, 0.20]);
    assert.equal(independent.restored.opacityContrast, 1);
    assert.equal(independent.restored.visualEntropy, 1);
    await page.waitForTimeout(120);

    const blocksBeforeCollapse = await page.evaluate(() => window.__hermesTui.state.chromaticLayer.total);
    await page.locator('#hermes-tui-host').evaluate((host) => host.shadowRoot.querySelector('.ht-think > summary').click());
    await page.waitForFunction((before) => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const think = root.querySelector('.ht-think');
      return think && !think.open && window.__hermesTui.state.chromaticLayer.total < before;
    }, blocksBeforeCollapse, { timeout: 5000 });
    const collapsed = await page.evaluate(() => ({
      total: window.__hermesTui.state.chromaticLayer.total,
      open: document.getElementById('hermes-tui-host').shadowRoot.querySelector('.ht-think').open
    }));
    assert.equal(collapsed.open, false);
    assert.ok(collapsed.total < blocksBeforeCollapse, 'collapsed reasoning blocks should leave the block queue');
    await page.locator('#hermes-tui-host').evaluate((host) => host.shadowRoot.querySelector('.ht-think > summary').click());
    await page.waitForFunction((before) => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const think = root.querySelector('.ht-think');
      return think && think.open && window.__hermesTui.state.chromaticLayer.total >= before;
    }, blocksBeforeCollapse, { timeout: 5000 });

    const paletteDefault = await page.evaluate(() => ({
      state: window.__hermesTui.state.chromaticPalette,
      layer: window.__hermesTui.state.chromaticLayer?.paletteId
    }));
    assert.equal(paletteDefault.state, 'cmyk', 'CMYK should be the default Chromatic palette');
    assert.equal(paletteDefault.layer, 'cmyk');
    await page.locator('#ht-input').fill('/blocks-palette');
    await page.keyboard.press('Enter');
    const paletteDialog = page.getByRole('dialog', { name: 'Chromatic Palette' });
    await paletteDialog.waitFor();
    assert.equal(await paletteDialog.locator('.ht-row').count(), 16, 'the picker should list all 16 templates');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('hermes-tui-host').shadowRoot.querySelector('.ht-overlay'));
    await page.locator('#ht-input').fill('/blocks-palette-abyss');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__hermesTui.state.chromaticPalette === 'abyss');
    const abyss = await page.evaluate(() => ({
      state: window.__hermesTui.state.chromaticPalette,
      layer: window.__hermesTui.state.chromaticLayer?.paletteId,
      stored: localStorage.getItem('hermesTui.chromaticPalette.v1')
    }));
    assert.equal(abyss.state, 'abyss');
    assert.equal(abyss.layer, 'abyss');
    assert.equal(abyss.stored, 'abyss');
    await page.locator('#ht-input').fill('/palette-cmyk');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__hermesTui.state.chromaticPalette === 'cmyk');

    await page.locator('#ht-input').fill('/blocks-all');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return window.__hermesTui.state.chromaticLayer?.holdAll === false &&
        !root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display === 'none';
    });

    await page.evaluate(() => window.__hermesTui.setBlockRate(320));
    await page.locator('#ht-input').fill('/blocks-play');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const prompt = layer.targets.find((target) => target.prompt);
      return layer.replaying === true && layer.streaming === true && layer.phase === 'reveal' &&
        prompt && prompt.revealed > 0 && prompt.revealed < prompt.total;
    }, { timeout: 8000 });
    await page.evaluate(() => {
      const api = window.__hermesTui;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const live = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')].pop();
      const scroll = root.querySelector('#ht-scroll');
      api.state.follow = false;
      scroll.scrollTop += live.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    });
    await page.waitForTimeout(60);
    const replay = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const messages = root.querySelector('#ht-messages');
      const bodies = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')];
      const live = bodies[bodies.length - 1];
      const prompt = [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop();
      const canvas = root.querySelector('.ht-chromatic-overlay');
      return {
        busy: window.__hermesTui.state.busy,
        replaying: window.__hermesTui.state.chromaticLayer.replaying,
        streaming: window.__hermesTui.state.chromaticLayer.streaming,
        holdAll: window.__hermesTui.state.chromaticLayer.holdAll,
        total: window.__hermesTui.state.chromaticLayer.total,
        revealed: window.__hermesTui.state.chromaticLayer.revealed,
        targets: window.__hermesTui.state.chromaticLayer.targets,
        formulaOrders: window.__hermesTui.state.chromaticLayer.formulaOrders,
        rootActive: messages.classList.contains('chromatic-active'),
        promptActive: prompt.classList.contains('chromatic-active'),
        liveActive: live.classList.contains('chromatic-active'),
        liveClipped: live.classList.contains('chromatic-clipped'),
        promptClip: prompt.style.clipPath,
        liveClip: live.style.clipPath,
        canvas: getComputedStyle(canvas).display,
        promptFill: getComputedStyle(prompt).webkitTextFillColor,
        liveFill: getComputedStyle(live).webkitTextFillColor
      };
    });
    assert.equal(replay.busy, false, 'debug replay should not pretend a response is generating');
    assert.equal(replay.replaying, true);
    assert.equal(replay.streaming, true);
    assert.equal(replay.holdAll, false);
    assert.equal(replay.rootActive, false, 'debug replay should leave the transcript container as text wiring');
    assert.equal(replay.promptActive, false, 'the prompt should stay visible until its characters convert');
    assert.equal(replay.liveActive, true, 'the live answer text should be hidden behind its direct block cover');
    assert.ok(replay.promptClip, 'converted prompt characters should be clipped while their blocks cover them');
    assert.equal(replay.liveClip, '', 'direct live blocks should not use the context text clip');
    assert.equal(replay.liveClipped, false, 'the live body should keep its full text layout while converting');
    assert.equal(replay.canvas, 'block');
    assert.notEqual(replay.promptFill, 'rgba(0, 0, 0, 0)');
    assert.equal(replay.liveFill, 'rgba(0, 0, 0, 0)');
    assert.ok(replay.targets.some((target) => target.kind === 'context'), 'the prompt should be a context target');
    assert.ok(replay.targets.some((target) => target.kind === 'live'), 'the latest answer should be the live target');
    const multiRowFormulas = replay.formulaOrders.filter((group) => group.rows > 1 && group.cols > 1);
    assert.ok(multiRowFormulas.length >= 1, 'the bilingual fixture should expose a multi-row display formula grid');
    for (const group of multiRowFormulas) {
      assert.deepEqual(group.reveal[0], [0, 0], 'diagonal formula conversion should start at the top-left cell');
      assert.deepEqual(group.reveal[group.reveal.length - 1], [group.rows - 1, group.cols - 1],
        'diagonal formula conversion should end at the bottom-right cell');
      for (let i = 1; i < group.reveal.length; i++) {
        const before = group.reveal[i - 1], current = group.reveal[i];
        assert.ok(current[0] + current[1] >= before[0] + before[1],
          'multiline display formula blocks should appear diagonal by diagonal from top-left to bottom-right');
      }
      assert.deepEqual(group.restore[0], [group.rows - 1, group.cols - 1],
        'multiline display formula restoration should start at the bottom-right cell');
      for (let i = 1; i < group.restore.length; i++) {
        const before = group.restore[i - 1], current = group.restore[i];
        assert.ok(current[0] + current[1] <= before[0] + before[1],
          'multiline display formula blocks should disappear diagonal by diagonal from bottom-right to top-left');
      }
    }
    const singleRowDisplay = replay.formulaOrders.filter((group) => group.rows === 1);
    for (const group of singleRowDisplay) {
      for (let i = 1; i < group.reveal.length; i++) {
        assert.ok(group.reveal[i][1] > group.reveal[i - 1][1],
          'single-row display formulas should reveal left to right like ordinary text');
      }
      assert.deepEqual(group.restore, group.reveal, 'single-row display formulas should restore in the same direction');
    }
    await page.evaluate(() => window.__hermesTui.state.chromaticLayer.setChromaticRates({ live: 2000, context: 2000, restore: 120 }));
    await page.waitForFunction(() => window.__hermesTui.state.chromaticLayer.phase === 'restore', { timeout: 20000 });
    const replayRestore = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const prompt = [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop();
      const live = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')].pop();
      const layer = window.__hermesTui.state.chromaticLayer;
      return {
        phase: layer.phase,
        promptActive: prompt.classList.contains('chromatic-active'),
        liveActive: live.classList.contains('chromatic-active'),
        promptClip: prompt.style.clipPath,
        liveClip: live.style.clipPath,
        promptFill: getComputedStyle(prompt).webkitTextFillColor,
        liveFill: getComputedStyle(live).webkitTextFillColor,
        targets: layer.targets
      };
    });
    assert.equal(replayRestore.phase, 'restore');
    assert.equal(replayRestore.promptActive, false, 'text clipping should replace the transparent prompt');
    assert.equal(replayRestore.liveActive, false, 'text clipping should replace the transparent answer');
    assert.ok(replayRestore.promptClip && replayRestore.liveClip, 'prompt and answer should restore text at the same time');
    assert.notEqual(replayRestore.promptFill, 'rgba(0, 0, 0, 0)');
    assert.notEqual(replayRestore.liveFill, 'rgba(0, 0, 0, 0)');
    assert.ok(replayRestore.targets.filter((target) => target.kind !== 'context' || target.total > 0).every((target) => target.restored <= target.total));
    await page.evaluate((saved) => window.__hermesTui.state.chromaticLayer.setChromaticRates(saved), rates);
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const layer = window.__hermesTui.state.chromaticLayer;
      const live = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')].pop();
      const prompt = [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop();
      return layer.replaying === false &&
        layer.streaming === false &&
        !root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        !live.classList.contains('chromatic-active') &&
        !live.classList.contains('chromatic-clipped') &&
        live.style.maxHeight === '' &&
        !prompt.classList.contains('chromatic-active') &&
        prompt.style.clipPath === '' &&
        live.style.clipPath === '' &&
        getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display === 'none';
    }, { timeout: 15000 });

    await page.evaluate(() => window.__HERMES_TUI_PREVIEW__.forceBusy(true));
    await page.waitForFunction(() => window.__hermesTui.state.busy && window.__hermesTui.state.chromaticLayer.streaming);
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const prompt = layer.targets.find((target) => target.prompt);
      return prompt && prompt.revealed > 0 && prompt.revealed < prompt.total;
    }, { timeout: 3000 });
    assert.ok(await page.evaluate(() => window.__hermesTui.state.chromaticLayer.promptMinMs >= 300),
      'short prompt targets should reserve a visible conversion window');
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const live = layer.targets.find((target) => target.kind === 'live');
      return layer.phase === 'reveal' && live && live.tail > 0;
    }, { timeout: 8000 });
    await page.evaluate(() => {
      const api = window.__hermesTui;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const live = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')].pop();
      const scroll = root.querySelector('#ht-scroll');
      api.state.follow = false;
      scroll.scrollTop += live.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    });
    await page.waitForTimeout(60);
    const streaming = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const messages = root.querySelector('#ht-messages');
      const bodies = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')];
      const live = bodies[bodies.length - 1];
      const prompt = [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop();
      const canvas = root.querySelector('.ht-chromatic-overlay');
      const glyph = root.querySelector('.ht-msg.assistant .ht-glyph');
      return {
        busy: window.__hermesTui.state.busy,
        streaming: window.__hermesTui.state.chromaticLayer.streaming,
        total: window.__hermesTui.state.chromaticLayer.total,
        revealed: window.__hermesTui.state.chromaticLayer.revealed,
        targets: window.__hermesTui.state.chromaticLayer.targets,
        promptActive: prompt.classList.contains('chromatic-active'),
        promptClip: prompt.style.clipPath,
        promptFill: getComputedStyle(prompt).webkitTextFillColor,
        liveActive: live.classList.contains('chromatic-active'),
        liveClip: live.style.clipPath,
        liveClipped: live.classList.contains('chromatic-clipped'),
        liveMaxHeight: live.style.maxHeight,
        rootActive: messages.classList.contains('chromatic-active'),
        canvas: getComputedStyle(canvas).display,
        liveFill: getComputedStyle(live).webkitTextFillColor,
        liveUserSelect: getComputedStyle(live).userSelect,
        glyphFill: glyph ? getComputedStyle(glyph).webkitTextFillColor : null
      };
    });
    assert.ok(streaming.busy && streaming.streaming, 'the live answer should enter block streaming');
    assert.ok(streaming.total > 0, 'the live answer should have block items');
    assert.equal(streaming.rootActive, false, 'the transcript container should stay unfiltered');
    assert.equal(streaming.promptActive, false, 'the input prompt should stay text until its characters convert');
    assert.ok(streaming.promptClip, 'the converted prompt prefix should be clipped away');
    assert.notEqual(streaming.promptFill, 'rgba(0, 0, 0, 0)');
    assert.ok(streaming.targets.some((target) => target.kind === 'context'), 'completed context should be included in the block phase');
    assert.ok(streaming.targets.some((target) => target.kind === 'live' && target.tail > 0), 'the in-progress tail line should have direct blocks');
    assert.equal(streaming.liveActive, true, 'the live answer text should be fully hidden behind direct blocks');
    assert.equal(streaming.liveClip, '', 'direct live blocks should not use the context text clip');
    assert.equal(streaming.liveClipped, false, 'the live answer should not be height-clipped to its block frontier');
    assert.equal(streaming.liveMaxHeight, '');
    assert.equal(streaming.canvas, 'block');
    assert.equal(streaming.liveFill, 'rgba(0, 0, 0, 0)');
    assert.equal(streaming.liveUserSelect, 'none', 'generated live text should stay hidden while blocks cover it');
    assert.notEqual(streaming.glyphFill, 'rgba(0, 0, 0, 0)');
    await page.evaluate(() => window.__HERMES_TUI_PREVIEW__.forceBusy(false));
    await page.waitForFunction(() => window.__hermesTui.state.busy === false);
    await page.waitForTimeout(80);
    const draining = await page.evaluate(() => ({
      streaming: window.__hermesTui.state.chromaticLayer.streaming,
      total: window.__hermesTui.state.chromaticLayer.total,
      revealed: window.__hermesTui.state.chromaticLayer.revealed,
      canvas: getComputedStyle(document.getElementById('hermes-tui-host').shadowRoot.querySelector('.ht-chromatic-overlay')).display
    }));
    assert.equal(draining.streaming, true, 'the block phase should stay active while the final text settles');
    assert.equal(draining.canvas, 'block');
    await page.evaluate(() => window.__hermesTui.setBlockRate(2000));
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const live = root.querySelector('.ht-msg.assistant .ht-body');
      return !window.__hermesTui.state.chromaticLayer.streaming &&
        !root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        !live.classList.contains('chromatic-clipped') &&
        live.style.maxHeight === '' &&
        getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display === 'none';
    }, { timeout: 15000 });
    const restored = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const live = root.querySelector('.ht-msg.assistant .ht-body');
      return {
        blocks: window.__hermesTui.state.blocks,
        fill: getComputedStyle(live).webkitTextFillColor,
        userSelect: getComputedStyle(live).userSelect,
        maxHeight: live.style.maxHeight,
        holdAll: window.__hermesTui.state.chromaticLayer.holdAll
      };
    });
    assert.equal(restored.blocks, true);
    assert.equal(restored.holdAll, false);
    assert.equal(restored.maxHeight, '');
    assert.notEqual(restored.fill, 'rgba(0, 0, 0, 0)');
    assert.notEqual(restored.userSelect, 'none');
    await page.evaluate(() => window.__hermesTui.setBlockRate(48));
    assert.equal(intro.think, 1, 'the mock reasoning block should render');
    assert.ok(intro.katex >= 2, 'inline and display KaTeX should both render');
    assert.ok(intro.displayMath >= 1, 'display math wrapper should render');
    assert.match(intro.messagesText, /这是一段完整的中文说明/, 'the example should contain a Chinese paragraph');
    assert.match(intro.messagesText, /This is a complete English paragraph/, 'the example should contain an English paragraph');
    assert.match(intro.messagesText, /中英交杂段落/, 'the example should contain mixed Chinese/English prose');
    assert.ok(intro.katex >= 6, 'the bilingual example should exercise inline and display KaTeX');
    assert.ok(intro.displayMath >= 4, 'the bilingual example should include integral, aligned, cases and matrix math');
    assert.equal(intro.katexErrors, 0);
    assert.equal(intro.mathFallback, 0);
    assert.equal(intro.rawMathToken, false);
    assert.equal(intro.tables, 1);
    assert.equal(intro.tableRows, 3);
    assert.ok(intro.listItems >= 7);
    assert.ok(intro.blockquotes >= 1);
    assert.ok(intro.codeBlocks >= 1);
    assert.deepEqual(pageErrors, []);

    // Native-looking hidden file input: picking a file must surface the TUI
    // attachment mirror and sending without text must use the native button.
    await page.locator('input[type="file"]').setInputFiles(fixturePath);
    await page.waitForFunction(() => window.__hermesTui.state.attachments.length === 1);
    const attachment = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return {
        text: root.querySelector('#ht-attachments').innerText,
        hidden: root.querySelector('#ht-attachments').hidden
      };
    });
    assert.equal(attachment.hidden, false);
    assert.match(attachment.text, /upload-fixture\.txt/);
    await page.locator('#ht-input').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__hermesTui.state.attachments.length === 0);
    await page.waitForFunction(() => (
      window.__hermesTui.state.messages.some((message) =>
        message.role === 'user' && message.content.includes('upload-fixture.txt')
      )
    ));

    // Resize the real viewport across portrait, square, laptop, short-landscape
    // and 4K aspect ratios. Layout must avoid horizontal overflow, keep the
    // composer/status mounted, respect the centered max-width shell and font
    // scale, and keep the visible status line intact.
    for (const [width, height] of [
      [1440, 2560],
      [2560, 1440],
      [3840, 2160],
      [1080, 1920],
      [1024, 1366],
      [1662, 1335],
      [1920, 1080],
      [1366, 768],
      [1440, 1000],
      [1200, 1200],
      [1024, 768],
      [768, 1024],
      [844, 390],
      [1280, 600],
      [600, 900],
      [480, 800],
      [390, 844],
      [320, 568]
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(180);
      const metrics = await page.evaluate(() => {
        const root = document.getElementById('hermes-tui-host').shadowRoot;
        const app = root.querySelector('.ht-app');
        const shell = root.querySelector('.ht-shell');
        const scroll = root.querySelector('#ht-scroll');
        const messages = root.querySelector('#ht-messages');
        const status = root.querySelector('#ht-status');
        const panel = root.querySelector('#ht-panel');
        const footer = root.querySelector('.ht-footer');
        const tabs = root.querySelector('#ht-tabs');
        const input = root.querySelector('#ht-input:not([hidden]), .ht-progress:not([hidden])');
        const active = root.querySelector('.ht-tab.active');
        const logo = root.querySelector('.ht-logo');
        const hero = root.querySelector('.ht-hero');
        const info = root.querySelector('.ht-info');
        const whaleArt = root.querySelector('.ht-whale-art');
        const codePre = root.querySelector('.ht-code pre');
        const shellRect = shell.getBoundingClientRect();
        const footerRect = footer.getBoundingClientRect();
        const tabsRect = tabs.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        return {
          app: [app.scrollWidth, app.clientWidth],
          shell: [Math.round(shellRect.left), Math.round(shellRect.right), Math.round(shellRect.width)],
          font: parseFloat(getComputedStyle(app).fontSize),
          logo: [logo.scrollWidth, logo.clientWidth, getComputedStyle(logo).display],
          panelDisplay: getComputedStyle(panel).display,
          heroDisplay: getComputedStyle(hero).display,
          whaleWidth: whaleArt ? Math.round(whaleArt.getBoundingClientRect().width) : 0,
          heroRight: Math.round(hero.getBoundingClientRect().right),
          infoLeft: Math.round(info.getBoundingClientRect().left),
          infoNoWrap: [...info.querySelectorAll('details.ht-acc > summary, .ht-tool-row:not(.wrap), .ht-panel-title, .ht-panel-summary')]
            .every((el) => getComputedStyle(el).whiteSpace === 'nowrap'),
          codeScrollbar: codePre ? getComputedStyle(codePre).scrollbarWidth : null,
          codeWhiteSpace: codePre ? getComputedStyle(codePre).whiteSpace : null,
          codeOverflow: codePre ? [codePre.scrollWidth, codePre.clientWidth] : null,
          scroll: [scroll.scrollWidth, scroll.clientWidth],
          messages: [messages.scrollWidth, messages.clientWidth],
          status: [status.scrollWidth, status.clientWidth],
          panel: [panel.scrollWidth, panel.clientWidth],
          activeTab: [Math.round(activeRect.left), Math.round(activeRect.right)],
          tabs: [Math.round(tabsRect.left), Math.round(tabsRect.right)],
          footerBottom: Math.round(footerRect.bottom),
          footerTop: Math.round(footerRect.top),
          tabsBottom: Math.round(tabsRect.bottom),
          inputBox: [input.getBoundingClientRect().width, input.getBoundingClientRect().height],
          viewport: [innerWidth, innerHeight]
        };
      });
      assert.ok(metrics.app[0] <= metrics.app[1] + 1, `${width}: app horizontal overflow`);
      const expectedShell = Math.min(width, 1440);
      assert.ok(metrics.shell[2] <= expectedShell + 1, `${width}: shell wider than the max column`);
      if (width > 1440) {
        assert.ok(Math.abs((metrics.shell[0] + metrics.shell[1]) / 2 - width / 2) <= 2, `${width}: shell is not centered`);
      }
      assert.equal(metrics.font, 12, `${width}x${height}: the terminal cell must stay 12px`);
      if (metrics.logo[2] !== 'none') assert.ok(metrics.logo[0] <= metrics.logo[1] + 1, `${width}: logo overflow`);
      if (height <= 600) {
        assert.equal(metrics.panelDisplay, 'none', `${width}x${height}: low-height layout should drop the panel`);
      } else if (height >= 768) {
        assert.notEqual(metrics.panelDisplay, 'none', `${width}x${height}: roomy layout should keep the panel`);
        assert.notEqual(metrics.heroDisplay, 'none', `${width}x${height}: the whale should stay visible in roomy layouts`);
        assert.ok(metrics.whaleWidth > 0, `${width}x${height}: the whale render area should not collapse`);
        assert.ok(metrics.heroRight <= metrics.infoLeft + 1, `${width}x${height}: the whale should stay left of the info panel`);
      }
      assert.ok(metrics.infoNoWrap, `${width}x${height}: info rows should stay on one line`);
      assert.equal(metrics.codeScrollbar, 'none', `${width}x${height}: code blocks should not show a horizontal scrollbar`);
      if (width <= 920) {
        assert.equal(metrics.codeWhiteSpace, 'pre-wrap', `${width}x${height}: narrow code blocks should wrap`);
        assert.ok(metrics.codeOverflow[0] <= metrics.codeOverflow[1] + 1, `${width}x${height}: wrapped code should not overflow`);
      }
      assert.ok(metrics.scroll[0] <= metrics.scroll[1] + 1, `${width}: scroll horizontal overflow`);
      assert.ok(metrics.messages[0] <= metrics.messages[1] + 1, `${width}: message overflow`);
      assert.ok(metrics.status[0] <= metrics.status[1] + 1, `${width}: status clipping`);
      assert.ok(metrics.panel[0] <= metrics.panel[1] + 1, `${width}: panel overflow`);
      assert.ok(metrics.activeTab[0] >= metrics.tabs[0] - 1 && metrics.activeTab[1] <= metrics.tabs[1] + 1, `${width}: active tab clipped`);
      assert.ok(metrics.footerBottom <= metrics.viewport[1] + 1, `${width}: footer below viewport`);
      assert.ok(metrics.footerTop >= metrics.tabsBottom - 1, `${width}: footer overlaps tabs`);
      assert.ok(metrics.inputBox[0] > 0 && metrics.inputBox[1] > 0, `${width}: composer hidden`);
    }

    // Palette geometry at a phone-sized viewport.
    await page.setViewportSize({ width: 320, height: 568 });
    await page.locator('#ht-input').focus();
    await page.keyboard.press('Control+k');
    await page.waitForFunction(() => Boolean(document.getElementById('hermes-tui-host').shadowRoot.querySelector('.ht-modal')));
    const modal = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const element = root.querySelector('.ht-modal');
      const rect = element.getBoundingClientRect();
      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        viewport: innerWidth,
        scroll: [element.scrollWidth, element.clientWidth]
      };
    });
    assert.ok(modal.left >= 0 && modal.right <= modal.viewport + 1);
    assert.ok(modal.scroll[0] <= modal.scroll[1] + 1);
    await page.keyboard.press('Escape');

    // Seeded multi-tab strip: the active tab must stay visible even when the
    // terminal is narrow and the tab strip has to scroll horizontally.
    await page.evaluate(() => {
      const href = location.href;
      const seed = [
        { id: 'release', title: 'Release checklist', href: `${location.origin}${location.pathname}#release` },
        { id: 'terminal', title: 'Terminal notes', href: `${location.origin}${location.pathname}#terminal` },
        { id: 'theme', title: 'Theme study', href: `${location.origin}${location.pathname}#theme` },
        { id: 'older', title: 'Older notes', href: `${location.origin}${location.pathname}#older` },
        { id: 'demo', title: 'Web harness notes', href }
      ];
      localStorage.setItem('hermesTui.deepseek.tabs.v1', JSON.stringify(seed));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__hermesTui?.state?.built === true);
    const tabState = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const bar = root.querySelector('#ht-tabs');
      const active = root.querySelector('.ht-tab.active');
      const barRect = bar.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      return {
        count: window.__hermesTui.state.tabs.length,
        scroll: [bar.scrollWidth, bar.clientWidth],
        active: [Math.round(activeRect.left), Math.round(activeRect.right)],
        bar: [Math.round(barRect.left), Math.round(barRect.right)]
      };
    });
    assert.equal(tabState.count, 5);
    assert.ok(tabState.scroll[0] > tabState.scroll[1], 'seeded tabs should overflow horizontally');
    assert.ok(tabState.active[0] >= tabState.bar[0] - 1 && tabState.active[1] <= tabState.bar[1] + 1);
  } finally {
    await browser.close();
    await rm(tempDir, { recursive: true, force: true });
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Chromatic blockifies prompt/context and freezes every shown live block', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.goto(`${baseUrl}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.built && window.__hermesTui.state.messages.length >= 2);
    await page.evaluate(() => {
      const pairs = [...document.querySelectorAll('#messages .ds-message')].slice(0, 2);
      const container = document.querySelector('#messages');
      const fragment = document.createDocumentFragment();
      for (const message of pairs) fragment.appendChild(message.cloneNode(true));
      container.prepend(fragment);
    });
    await page.waitForFunction(() => window.__hermesTui.state.messages.length >= 4, { timeout: 10000 });
    await page.evaluate(() => window.__hermesTui.state.chromaticLayer.setChromaticRates({ live: 4000, context: 4000, restore: 4000 }));
    await page.evaluate(() => window.__HERMES_TUI_PREVIEW__.forceBusy(true));
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const context = layer.targets.filter((target) => target.kind === 'context');
      return window.__hermesTui.state.busy && layer.phase === 'reveal' &&
        context.length >= 3 && context.every((target) => target.revealed > 0) &&
        layer.targets.some((target) => target.kind === 'live' && target.lines > 0);
    }, { timeout: 15000 });
    const before = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const liveBodies = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')];
      const live = liveBodies[liveBodies.length - 1];
      live.dataset.stability = 'live-answer';
      const layer = window.__hermesTui.state.chromaticLayer;
      return {
        lineCount: layer.targets.find((target) => target.kind === 'live').lines,
        items: layer.debugItems.map((item) => ({ text: item.text, seed: item.seed, seq: item.seq, rect: item.rect })),
        context: layer.targets.filter((target) => target.kind === 'context').map((target) => ({
          active: target.active,
          clipPath: target.clipPath,
          total: target.total,
          lines: target.lines
        })),
        oldAssistantClip: liveBodies.slice(0, -1).some((body) => body.style.clipPath),
        oldAssistantActive: liveBodies.slice(0, -1).some((body) => body.classList.contains('chromatic-active')),
        promptClip: [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop().style.clipPath,
        promptActive: [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop().classList.contains('chromatic-active')
      };
    });
    assert.ok(before.items.length > 0, 'the live answer should have frozen block lines before it grows');
    assert.ok(before.lineCount > 0);
    assert.ok(before.context.length >= 3, 'the prompt and the older context answer should be context targets');
    assert.ok(before.context.every((target) => target.clipPath && target.lines > 0), 'every context target should be converting text to blocks');
    assert.equal(before.oldAssistantActive, false, 'old assistant text should stay visible while converting');
    assert.equal(before.oldAssistantClip, true, 'already-output assistant answers should convert characters to blocks');
    assert.equal(before.promptActive, false, 'the input prompt should stay visible while converting');
    assert.ok(before.promptClip, 'the input prompt should convert characters to blocks');
    await page.evaluate(() => {
      const markdown = [...document.querySelectorAll('#messages .ds-message')].pop().querySelector('.ds-markdown');
      const paragraph = document.createElement('p');
      paragraph.textContent = 'Streamed stability segment. Appending new native output must not move, recolor or resize any block that has already appeared. 新的流式输出不应改变已经出现的色块。'.repeat(2);
      markdown.appendChild(paragraph);
    });
    await page.waitForFunction((previousLines) => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const live = layer.targets.find((target) => target.kind === 'live');
      return layer.phase === 'reveal' && live && live.lines > previousLines;
    }, before.lineCount, { timeout: 15000 });
    const after = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const liveBodies = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')];
      const live = liveBodies[liveBodies.length - 1];
      return {
        marker: live.dataset.stability || '',
        items: window.__hermesTui.state.chromaticLayer.debugItems.map((item) => ({ text: item.text, seed: item.seed, seq: item.seq, rect: item.rect })),
        liveActive: live.classList.contains('chromatic-active'),
        liveClip: live.style.clipPath,
        promptActive: [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop().classList.contains('chromatic-active'),
        promptClip: [...root.querySelectorAll('.ht-msg.user > .ht-body')].pop().style.clipPath
      };
    });
    assert.equal(after.marker, 'live-answer', 'streamed text updates must preserve the live block target element');
    assert.ok(after.items.length > before.items.length, 'new live lines should join the frozen block queue');
    assert.equal(after.liveActive, true, 'the live target text should stay hidden while new blocks join');
    assert.equal(after.liveClip, '', 'direct live blocks should not use a text clip');
    assert.equal(after.promptActive, false);
    assert.ok(after.promptClip);
    for (let i = 0; i < before.items.length; i++) {
      const previous = before.items[i];
      const current = after.items[i];
      assert.equal(current.text, previous.text, `glyph ${i} should keep its text`);
      assert.equal(current.seq, previous.seq, `glyph ${i} should keep its stable style sequence`);
      assert.equal(current.seed, previous.seed, `glyph ${i} should keep its colour seed`);
      assert.deepEqual(current.rect, previous.rect, `glyph ${i} should keep its frozen geometry`);
    }
    const trailing = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const live = [...root.querySelectorAll('.ht-msg.assistant > .ht-body')].pop();
      const target = window.__hermesTui.state.chromaticLayer.targets.find((item) => item.kind === 'live');
      return {
        finalized: target.finalized,
        active: live.classList.contains('chromatic-active'),
        clip: live.style.clipPath,
        fill: getComputedStyle(live).webkitTextFillColor,
        tail: target.tail,
        canvas: getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display,
        text: live.textContent
      };
    });
    assert.equal(trailing.finalized, false, 'the live target should still be growing while busy');
    assert.equal(trailing.active, true, 'the live target text should stay hidden while the tail grows');
    assert.equal(trailing.clip, '', 'direct live blocks should not use a clip');
    assert.equal(trailing.fill, 'rgba(0, 0, 0, 0)');
    assert.ok(trailing.tail > 0, 'the current streaming line should be covered by the direct block tail');
    assert.equal(trailing.canvas, 'block');
    assert.ok(trailing.text.length > 0);
    await page.evaluate(() => window.__HERMES_TUI_PREVIEW__.forceBusy(false));
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Chromatic tab switch starts from full blocks and restores original text', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.goto(`${baseUrl}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.built === true && window.__hermesTui.state.messages.length >= 2);
    await page.evaluate(() => {
      const api = window.__hermesTui;
      api.state.chromaticLayer.setChromaticRates({ restore: 1 });
      api.state.follow = false;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      root.querySelector('#ht-scroll').scrollTop = 0;
      window.__HERMES_TUI_PREVIEW__.sessionId = 'switch-target';
      api.state.tabSwitchRequested = true;
      api.refresh();
    });
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      return layer.streaming && layer.phase === 'restore';
    }, { timeout: 4000 });
    const before = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const layer = window.__hermesTui.state.chromaticLayer;
      return {
        targets: layer.targets,
        scrollTop: root.querySelector('#ht-scroll').scrollTop,
        active: root.querySelectorAll('.chromatic-active').length
      };
    });
    assert.ok(before.targets.length >= 2, 'the switched conversation should be a set of restore targets');
    assert.ok(before.targets.every((target) => target.revealed === target.total && target.restored === 0),
      'a tab switch should start with every target fully converted to blocks');
    assert.ok(before.targets.every((target) => target.clipPath), 'the text should be clipped while blocks are held');
    assert.equal(before.active, 0, 'tab transition should not rely on global text transparency');
    await page.waitForTimeout(80);
    const held = await page.evaluate(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return {
        scrollTop: root.querySelector('#ht-scroll').scrollTop,
        canvas: getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display,
        glyphs: window.__hermesTui.state.chromaticLayer.glyphs
      };
    });
    assert.equal(held.scrollTop, before.scrollTop, 'the tab-switch block effect should not move the transcript');
    assert.equal(held.canvas, 'block');
    assert.ok(held.glyphs > 0, 'the fully converted state should draw blocks before restoring');
    await page.evaluate(() => window.__hermesTui.state.chromaticLayer.setChromaticRates({ restore: 4000 }));
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return !layer.streaming &&
        root.querySelectorAll('.chromatic-active').length === 0 &&
        [...root.querySelectorAll('.ht-body')].every((el) => !el.style.clipPath) &&
        getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display === 'none';
    }, { timeout: 10000 });
    await page.evaluate(() => window.__hermesTui.setBlockHold(true));
    await page.waitForFunction(() => {
      const layer = window.__hermesTui.state.chromaticLayer;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const scroll = root.querySelector('#ht-scroll');
      return layer.holdAll && layer.glyphs > 0 && scroll.scrollHeight > scroll.clientHeight;
    });
    const holdScroll = await page.evaluate(async () => {
      const api = window.__hermesTui;
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const scroll = root.querySelector('#ht-scroll');
      scroll.scrollTop = 0;
      api.state.follow = true;
      const message = document.querySelector('#messages .ds-message');
      const body = message.querySelector('.fbb737a4') || message.querySelector('.ds-markdown');
      body.textContent += ' scroll anchor probe';
      api.refresh();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return {
        top: scroll.scrollTop,
        max: scroll.scrollHeight - scroll.clientHeight,
        follow: api.state.follow,
        holdAll: api.state.chromaticLayer.holdAll
      };
    });
    assert.ok(holdScroll.max > 0, 'the preview fixture should be scrollable for the hold-scroll check');
    assert.equal(holdScroll.holdAll, true);
    assert.equal(holdScroll.top, 0, 'debug hold mode should not follow new content to the bottom');
    await page.evaluate(() => window.__hermesTui.setBlockHold(false));
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('mixed prose, inline code and KaTeX share aligned seamless rows', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const scale of [1, 1.25, 2]) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: scale });
      await page.addInitScript(() => {
        const original = CanvasRenderingContext2D.prototype.fillRect;
        CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
          if (window.__recordChromatic) (window.__chromaticRects ||= []).push([x, y, width, height]);
          return original.apply(this, arguments);
        };
      });
      await page.goto(`${baseUrl}/deepseek/preview.html`);
      await page.waitForFunction(() => window.__hermesTui?.state?.built);
      await page.evaluate(() => {
        window.__hermesTui.setChromaticPalette('phosphor');
        window.__hermesTui.setChromaticRenderConfig({ opacityLevels: [1], opacityWeights: [1], visualEntropy: 0 });
        window.__hermesTui.setBlockHold(true);
      });
      await page.waitForFunction(() => window.__hermesTui.state.chromaticLayer?.holdAll);
      const sample = await page.evaluate(async () => {
        const root = document.getElementById('hermes-tui-host').shadowRoot;
        const paragraph = [...root.querySelectorAll('.ht-body p')].find(el => el.textContent.includes('preserve reading order'));
        paragraph.scrollIntoView({ block: 'center' });
        window.__chromaticRects = [];
        window.__recordChromatic = true;
        window.__hermesTui.state.chromaticLayer.refresh();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        window.__recordChromatic = false;
        const dpr = devicePixelRatio, box = paragraph.getBoundingClientRect();
        const candidates = window.__chromaticRects.filter(([x, y]) => y / dpr > box.top - 4 &&
          y / dpr < box.bottom + 4 && x / dpr >= box.left - 1 && x / dpr < box.right + 1);
        const fills = Array.from(new Map(candidates.map(rect => [rect.join(','), rect])).values());
        const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) if (node.nodeValue.includes('preserve reading order')) break;
        const start = node.nodeValue.indexOf('preserve');
        const range = document.createRange();
        range.setStart(node, start); range.setEnd(node, start + 'preserve'.length);
        const word = range.getBoundingClientRect();
        const line = fills.find(([x, y]) => x / dpr >= word.left - 1 && x / dpr < word.right &&
          y / dpr >= word.top - 2 && y / dpr < word.bottom);
        const canvas = root.querySelector('.ht-chromatic-overlay');
        const pixels = (left, right, y) => {
          const x = Math.round(left * dpr), end = Math.round(right * dpr);
          const data = canvas.getContext('2d').getImageData(x, y, end - x, 1).data;
          return Array.from({ length: end - x }, (_, index) => data[index * 4 + 3]);
        };
        const formulas = [...paragraph.querySelectorAll('.katex')].flatMap(el => [...el.getClientRects()].map(rect => {
          const cells = fills.filter(([x, y, width, height]) => x / dpr >= rect.left - 1 / dpr &&
            (x + width) / dpr <= rect.right + 1 / dpr && (y + height / 2) / dpr >= rect.top - 2 &&
            (y + height / 2) / dpr <= rect.bottom + 2).sort((a, b) => a[0] - b[0]);
          return { left: rect.left, right: rect.right, cells,
            alpha: cells.length ? pixels(rect.left, rect.right, cells[0][1] + Math.floor(cells[0][3] / 2)) : [] };
        }));
        return { dpr, fills, formulas, wordAlpha: pixels(word.left, word.right, line[1] + Math.floor(line[3] / 2)),
          inlineCodeBackground: getComputedStyle(paragraph.querySelector('code')).backgroundColor,
          text: paragraph.textContent };
      });
      assert.equal(sample.dpr, scale);
      assert.equal(new Set(sample.fills.map(rect => rect[1])).size, 2, `DPR ${scale}: mixed paragraph blocks should form exactly two aligned rows`);
      assert.ok(sample.fills.every(rect => rect.every(Number.isInteger)), `DPR ${scale}: cell edges should land on device pixels`);
      for (let i = 1; i < sample.fills.length; i++) {
        const before = sample.fills[i - 1], current = sample.fills[i];
        assert.ok(current[1] > before[1] || (current[1] === before[1] && current[0] >= before[0]),
          `DPR ${scale}: blocks should be revealed in visual reading order`);
      }
      assert.ok(sample.wordAlpha.length > 0 && sample.wordAlpha.every(alpha => alpha === 255),
        `DPR ${scale}: adjacent same-color letters should have no transparent seams`);
      assert.equal(sample.inlineCodeBackground, 'rgba(0, 0, 0, 0)', 'inline-code background should not outline active blocks');
      assert.equal(sample.formulas.length, 2);
      for (const formula of sample.formulas) {
        assert.ok(formula.cells.length >= 2, 'inline formulas should cover their width with multiple blocks');
        assert.ok(formula.alpha.length > 0 && formula.alpha.every(alpha => alpha === 255),
          `DPR ${scale}: inline formula should have no holes or seams`);
        for (let i = 1; i < formula.cells.length; i++) {
          assert.equal(formula.cells[i][0], formula.cells[i - 1][0] + formula.cells[i - 1][2],
            'neighboring formula blocks should share an edge');
          assert.equal(formula.cells[i][1], formula.cells[0][1], 'formula blocks should share a baseline');
        }
      }
      const display = await page.evaluate(async () => {
        const root = document.getElementById('hermes-tui-host').shadowRoot;
        const math = [...root.querySelectorAll('.ht-math-display .katex')].at(-1);
        math.scrollIntoView({ block: 'center' });
        window.__chromaticRects = [];
        window.__recordChromatic = true;
        window.__hermesTui.state.chromaticLayer.refresh();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        window.__recordChromatic = false;
        const dpr = devicePixelRatio;
        const pieces = [...math.querySelector('.katex-html').children].map(el => el.getBoundingClientRect()).filter(rect => rect.width && rect.height);
        const left = Math.min(...pieces.map(rect => rect.left)), right = Math.max(...pieces.map(rect => rect.right));
        const top = Math.min(...pieces.map(rect => rect.top)), bottom = Math.max(...pieces.map(rect => rect.bottom));
        const cells = Array.from(new Map(window.__chromaticRects.map(rect => [rect.join(','), rect])).values())
          .filter(([x, y, w, h]) => x / dpr >= left - 1 / dpr && (x + w) / dpr <= right + 1 / dpr &&
            y / dpr >= top - 1 / dpr && (y + h) / dpr <= bottom + 1 / dpr);
        if (!cells.length) return { cells, alpha: [] };
        const x = Math.min(...cells.map(cell => cell[0])), y = Math.min(...cells.map(cell => cell[1]));
        const endX = Math.max(...cells.map(cell => cell[0] + cell[2])), endY = Math.max(...cells.map(cell => cell[1] + cell[3]));
        const pixels = root.querySelector('.ht-chromatic-overlay').getContext('2d').getImageData(x, y, endX - x, endY - y).data;
        return { cells, x, y, width: endX - x, height: endY - y,
          alpha: Array.from({ length: pixels.length / 4 }, (_, index) => pixels[index * 4 + 3]) };
      });
      assert.ok(new Set(display.cells.map(cell => cell[0])).size > 1 &&
        new Set(display.cells.map(cell => cell[1])).size > 1, 'display math fixture should produce a multi-row grid');
      const row = display.cells.filter(cell => cell[1] === display.y).sort((a, b) => a[0] - b[0]);
      const column = display.cells.filter(cell => cell[0] === display.x).sort((a, b) => a[1] - b[1]);
      assert.equal(row[1][0], row[0][0] + row[0][2], `DPR ${scale}: display blocks should meet horizontally`);
      assert.equal(column[1][1], column[0][1] + column[0][3], `DPR ${scale}: display blocks should meet vertically`);
      const alphaAt = (x, y) => display.alpha[y * display.width + x];
      const inset = Math.ceil(2 * scale);
      for (let y = inset; y < display.height - inset; y++) {
        for (let x = inset; x < display.width - inset; x++) {
          assert.equal(alphaAt(x, y), 255, `DPR ${scale}: display grid interior should have no seams`);
        }
      }
      for (const [x, y] of [[0, 0], [display.width - 1, 0], [0, display.height - 1], [display.width - 1, display.height - 1]]) {
        assert.ok(alphaAt(x, y) < 255, `DPR ${scale}: the outer grid corner should be rounded`);
      }
      assert.equal(alphaAt(row[1][0] - display.x, 0), 255,
        `DPR ${scale}: individual block corners should remain square`);
      await page.evaluate(() => window.__hermesTui.setBlockHold(false));
      await page.waitForFunction(() => !document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-messages').classList.contains('chromatic-active'));
      const restored = await page.evaluate(() => {
        const root = document.getElementById('hermes-tui-host').shadowRoot;
        const paragraph = [...root.querySelectorAll('.ht-body p')].find(el => el.textContent.includes('preserve reading order'));
        return { text: paragraph.textContent, background: getComputedStyle(paragraph.querySelector('code')).backgroundColor };
      });
      assert.equal(restored.text, sample.text, 'block rendering must not alter the underlying text');
      assert.equal(restored.background, 'rgb(9, 12, 22)', 'inline-code background should return with the text');
      if (scale === 2) {
        await page.evaluate(() => {
          window.__hermesTui.setBlockRate(2000);
          window.__HERMES_TUI_PREVIEW__.forceBusy(true);
        });
        await page.waitForFunction(() => {
          const layer = window.__hermesTui.state.chromaticLayer;
          return window.__hermesTui.state.busy && layer.streaming && layer.total > 0 && layer.revealed >= layer.total;
        }, null, { timeout: 15000 });
        const streamingRows = await page.evaluate(async () => {
          const root = document.getElementById('hermes-tui-host').shadowRoot;
          const paragraph = [...root.querySelectorAll('.ht-body p')].find(el => el.textContent.includes('preserve reading order'));
          window.__hermesTui.state.follow = false;
          paragraph.scrollIntoView({ block: 'center' });
          window.__chromaticRects = [];
          window.__recordChromatic = true;
          window.__hermesTui.state.chromaticLayer.refresh();
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          window.__recordChromatic = false;
          const rect = paragraph.getBoundingClientRect(), dpr = devicePixelRatio;
          return [...new Set(window.__chromaticRects.filter(([x, y]) => y / dpr > rect.top - 4 &&
            y / dpr < rect.bottom + 4 && x / dpr >= rect.left - 1 && x / dpr < rect.right + 1).map(cell => cell[1]))];
        });
        assert.equal(streamingRows.length, 2, 'the live answer should use the same aligned rows as the full preview');
        await page.evaluate(() => window.__HERMES_TUI_PREVIEW__.forceBusy(false));
      }
      await page.close();
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('a wrapped inline KaTeX formula covers each visual fragment', { timeout: 30_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
        if (window.__recordWrapped) (window.__wrappedRects ||= []).push([x, y, width, height]);
        return original.apply(this, arguments);
      };
    });
    await page.goto(`${baseUrl}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.built);
    await page.evaluate(() => {
      const native = document.querySelector('.ds-assistant-message-main-content');
      const paragraph = document.createElement('p');
      paragraph.append('Wrapped inline formula fixture: ');
      const math = document.createElement('span');
      math.className = 'katex';
      const mathml = document.createElement('span');
      mathml.className = 'katex-mathml';
      const annotation = document.createElement('annotation');
      annotation.setAttribute('encoding', 'application/x-tex');
      annotation.textContent = 'a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p+q+r+s+t';
      mathml.append(annotation);
      math.append(mathml);
      paragraph.append(math, ' end marker.');
      native.append(paragraph);
      window.__hermesTui.refresh(true);
      window.__hermesTui.setChromaticPalette('phosphor');
      window.__hermesTui.setChromaticRenderConfig({ opacityLevels: [1], opacityWeights: [1], visualEntropy: 0 });
      window.__hermesTui.setBlockHold(true);
    });
    const fragments = await page.evaluate(async () => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      const paragraph = [...root.querySelectorAll('.ht-body p')].find(el => el.textContent.includes('Wrapped inline formula fixture'));
      paragraph.scrollIntoView({ block: 'center' });
      window.__wrappedRects = [];
      window.__recordWrapped = true;
      window.__hermesTui.state.chromaticLayer.refresh();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.__recordWrapped = false;
      const dpr = devicePixelRatio;
      const canvas = root.querySelector('.ht-chromatic-overlay');
      const fills = Array.from(new Map(window.__wrappedRects.map(rect => [rect.join(','), rect])).values());
      return [...paragraph.querySelector('.katex').getClientRects()].filter(rect => rect.width > 0).map(rect => {
        const cells = fills.filter(([x, y, width, height]) => x / dpr >= rect.left - 1 / dpr &&
          (x + width) / dpr <= rect.right + 1 / dpr && (y + height / 2) / dpr >= rect.top - 2 &&
          (y + height / 2) / dpr <= rect.bottom + 2).sort((a, b) => a[0] - b[0]);
        const start = Math.round(rect.left * dpr), end = Math.round(rect.right * dpr);
        const y = cells.length ? cells[0][1] + Math.floor(cells[0][3] / 2) : 0;
        const data = canvas.getContext('2d').getImageData(start, y, end - start, 1).data;
        return { cells, alpha: Array.from({ length: end - start }, (_, index) => data[index * 4 + 3]) };
      });
    });
    assert.ok(fragments.length >= 2, 'fixture should wrap the same inline formula across lines');
    for (const fragment of fragments) {
      assert.ok(fragment.cells.length && fragment.alpha.length, 'each visible formula fragment should have blocks');
      assert.ok(fragment.alpha.every(alpha => alpha === 255), 'each formula fragment should be covered without seams');
      assert.ok(fragment.cells.every(cell => cell[1] === fragment.cells[0][1]), 'each fragment should align to one row');
    }
    assert.ok(fragments[1].cells[0][1] > fragments[0].cells[0][1], 'wrapped fragments should remain in reading order');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('whale animation assets have complete, unclipped frames', async () => {
  const data = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets/whale/frames.json'), 'utf8'));
  assert.equal(data.frames.length, 72);
  for (const frame of data.frames) {
    assert.deepEqual(Object.keys(frame).sort(), ['ansi', 'color', 'rgb']);
    for (const style of ['ansi', 'color']) {
      const rows = frame[style].split('\n');
      assert.equal(rows.length, style === 'color' ? 42 : 30);
      assert.ok(rows.every(row => row.length === (style === 'color' ? 60 : 42)));
      assert.ok(rows.some(row => row.trim()), `${style}: empty frame`);
      assert.ok(rows.every(row => row[0] === ' ' && row.at(-1) === ' '), `${style}: clipped horizontally`);
      assert.equal(rows[0].trim() + rows.at(-1).trim(), '', `${style}: clipped vertically`);
      const emptyRows = style === 'color' ? 5 : 4;
      assert.ok([...rows.slice(0, emptyRows), ...rows.slice(-emptyRows)].every(row => !row.trim()), `${style}: display crop or padding contains artwork`);
    }
  }
});

test('embedded art keeps a shared crop for every angle and bob height', async () => {
  const script = await readFile(path.join(ROOT, 'deepseek/hermes-tui.user.js'), 'utf8');
  const payload = name => {
    const prefix = `  const ${name} = `;
    const line = script.split('\n').find(item => item.startsWith(prefix));
    assert.ok(line?.endsWith(';'), `${name} payload missing`);
    return JSON.parse(line.slice(prefix.length, -1));
  };
  const embedded = { whale: payload('WHALE_FRAMES'), logo: payload('EXTRA_ART_FRAMES').logo };
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const restore = (base, [bitmap, changes]) => {
    let result = '', index = 0, change = 0;
    for (const entry of bitmap) {
      const bits = alphabet.indexOf(entry);
      for (let bit = 0; bit < 6 && index < base.length; bit++, index++) result += bits & (1 << bit) ? changes[change++] : base[index];
    }
    assert.equal(change, changes.length, 'all replacements should be used');
    return result;
  };
  for (const [name, file, bobFile] of [['whale', 'whale/frames.json', 'whale/bob-frames.json'],
    ['logo', 'art/logo-frames.json', 'art/logo-bob-frames.json']]) {
    const original = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets', file), 'utf8'));
    const bob = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets', bobFile), 'utf8'));
    assert.deepEqual(bob.levels, [-.65, -.325, .325, .65]);
    assert.equal(bob.frames.length, 72);
    assert.equal(embedded[name].frames.length, 72);
    assert.equal(embedded[name].bobFrames.length, 72);
    for (const style of ['ansi', 'color']) {
      const cols = style === 'color' ? original.colorCols : original.cols;
      const rows = style === 'color' ? original.colorRows : original.rows;
      const bounds = frames => {
        let left = cols, right = -1, top = rows, bottom = -1;
        for (const frame of frames) frame[style].split('\n').forEach((row, y) => {
          for (let x = 0; x < row.length; x++) if (row[x] !== ' ') {
            left = Math.min(left, x); right = Math.max(right, x);
            top = Math.min(top, y); bottom = Math.max(bottom, y);
          }
        });
        return { trimX: Math.min(left, cols - 1 - right), trimY: Math.min(top, rows - 1 - bottom) };
      };
      const baseline = bounds(original.frames), union = bounds([...original.frames, ...bob.frames.flat()]);
      const trimX = Math.min(baseline.trimX, union.trimX);
      const trimY = Math.min(Math.max(0, baseline.trimY - 1), union.trimY);
      const slice = (text, stride) => text.split('\n').slice(trimY, rows - trimY)
        .map(row => row.slice(trimX * stride, (cols - trimX) * stride)).join('\n');
      for (let index = 0; index < 72; index++) {
        const base = embedded[name].frames[index];
        const entries = [[original.frames[index], base],
          ...bob.frames[index].map((frame, height) => [frame, Object.fromEntries(['ansi', 'color', 'rgb'].map(key =>
            [key, restore(base[key], embedded[name].bobFrames[index][height][key])]))])];
        assert.equal(entries.length, 5);
        for (const [src, packed] of entries) {
          assert.equal(packed[style], slice(src[style], 1), `${name} ${style} frame ${index}: crop changed`);
          if (style === 'color') assert.equal(packed.rgb, slice(src.rgb, 2), `${name} frame ${index}: colors do not match glyphs`);
        }
        const resting = embedded[name].frames[index][style].split('\n');
        assert.equal(resting[0].trim() + resting.at(-1).trim(), '', `${name} ${style}: resting frame needs one blank row per edge`);
      }
    }
  }
});

test('art stays centered with equal padding while changing styles and angles', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const width of [1440, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(`${baseUrl}/deepseek/preview.html`);
      await page.waitForFunction(() => window.__hermesTui?.state?.built);
      await page.evaluate(() => document.fonts.ready);
      const samples = await page.evaluate(() => {
        const state = window.__hermesTui.state;
        const root = document.getElementById('hermes-tui-host').shadowRoot;
        const input = root.querySelector('#ht-input');
        const pre = root.querySelector('#ht-whale-art');
        const results = [];
        for (const command of ['/art-whale-ansi', '/art-whale-color', '/art-logo-ansi', '/art-logo-color']) {
          for (const angle of [0, 1, 9, 18, 27, 36, 45, 54, 63, 71]) {
            state.whaleFrame = angle;
            state.suggestions = [];
            input.value = command;
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
            const frame = pre.parentElement.getBoundingClientRect();
            const picture = pre.getBoundingClientRect();
            const label = pre.closest('.ht-hero').querySelector('.ht-hero-model').getBoundingClientRect();
            const css = getComputedStyle(pre);
            results.push({ command, angle, actual: Number(pre.dataset.frame),
              preWidth: picture.width, preHeight: picture.height,
              centerX: (picture.left + picture.right - frame.left - frame.right) / 2,
              centerY: (picture.top + picture.bottom - frame.top - frame.bottom) / 2,
              frameX: (frame.left + frame.right) / 2, frameY: (frame.top + frame.bottom) / 2,
              labelTop: label.top, left: picture.left - frame.left, right: frame.right - picture.right,
              top: picture.top - frame.top, bottom: frame.bottom - picture.bottom,
              line: parseFloat(css.lineHeight), padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(parseFloat) });
          }
        }
        return results;
      });
      const first = samples[0];
      const firstByCommand = new Map();
      for (const sample of samples) {
        const label = `${width}px ${sample.command} frame ${sample.angle}`;
        const anchor = firstByCommand.get(sample.command);
        if (!anchor) firstByCommand.set(sample.command, sample);
        assert.equal(sample.actual, sample.angle, `${label}: wrong frame`);
        assert.ok(Math.abs(sample.centerX) < .5 && Math.abs(sample.centerY) < .5, `${label}: not centered`);
        assert.ok(Math.abs(sample.frameX - first.frameX) < .5 && Math.abs(sample.frameY - first.frameY) < .5, `${label}: shared center moved`);
        if (anchor) {
          assert.ok(Math.abs(sample.preWidth - anchor.preWidth) < .5, `${label}: frame width changed during rotation`);
          assert.ok(Math.abs(sample.preHeight - anchor.preHeight) < .5, `${label}: frame height changed during rotation`);
        }
        if (width > 920) assert.ok(Math.abs(sample.labelTop - first.labelTop) < .5, `${label}: label moved`);
        assert.ok([sample.left, sample.right, sample.top, sample.bottom].every(value => value >= -1), `${label}: image clipped`);
        assert.ok(sample.padding[0] === 0 && sample.padding[2] === 0 && [sample.padding[1], sample.padding[3]].every(value => Math.abs(value - sample.line) < .05), `${label}: incorrect fixed-frame padding`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('command names, descriptions and legacy aliases stay in sync', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 720 } });
    await page.goto(`${baseUrl}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.built);
    const input = page.locator('#ht-input');
    const issue = async (command) => { await input.fill(command); await input.press('Enter'); };
    await page.keyboard.press('Control+k');
    const picker = page.getByRole('dialog', { name: 'Commands' });
    await picker.waitFor();
    const entries = await picker.locator('.ht-row').evaluateAll(rows => rows.map(row => ({
      name: row.querySelector('.label').textContent,
      description: row.querySelector('.meta').textContent,
      clipped: row.querySelector('.label').scrollWidth > row.querySelector('.label').clientWidth + 1
    })));
    for (const name of ['/chats', '/clear-files', '/art-whale-ansi', '/art-logo-color', '/mode', '/blocks-all', '/blocks-play', '/blocks-palette', '/blocks-stats', '/refresh', '/native', '/help']) {
      assert.ok(entries.some(entry => entry.name === name), `${name} missing from command picker`);
    }
    for (const name of ['/sessions', '/detach', '/model', '/quit', '/palette-cmyk', '/blocks-palette-cmyk']) {
      assert.ok(!entries.some(entry => entry.name === name), `${name} should not clutter the command picker`);
    }
    assert.ok(entries.every(entry => entry.description && !entry.clipped), 'commands and their descriptions must fit the desktop picker');
    assert.match(entries.find(entry => entry.name === '/native').description, /Hide the overlay/);
    await page.keyboard.press('Escape');
    await issue('/help');
    const help = page.getByRole('dialog', { name: 'Help' });
    await help.waitFor();
    const helpText = await help.locator('.ht-help').innerText();
    for (const entry of entries) {
      assert.ok(helpText.includes(entry.name) && helpText.includes(entry.description), `${entry.name}: help differs from picker`);
    }
    assert.match(helpText, /\/blocks-palette-<id>/);
    assert.ok(!helpText.includes('/quit'), 'aliases should not duplicate the help list');
    const scroll = await help.locator('.ht-help').evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return { top: el.scrollTop, height: el.clientHeight, content: el.scrollHeight };
    });
    assert.ok(scroll.content > scroll.height && scroll.top > 0, 'long help must be scrollable');
    await page.keyboard.press('Escape');
    await input.fill('/blocks-palette-');
    const suggestions = page.locator('#ht-suggest');
    await suggestions.waitFor();
    assert.match(await suggestions.innerText(), /\/blocks-palette-/);
    assert.ok(!await suggestions.innerText().then(text => text.includes('/palette-')));
    await issue('/blocks-palette-abyss');
    await page.waitForFunction(() => window.__hermesTui.state.chromaticPalette === 'abyss');
    await issue('/palette-cmyk');
    await page.waitForFunction(() => window.__hermesTui.state.chromaticPalette === 'cmyk');
    for (const command of ['/mode', '/model']) {
      await issue(command);
      await page.getByRole('dialog', { name: 'Mode' }).waitFor();
      await page.keyboard.press('Escape');
    }
    for (const command of ['/chats', '/sessions']) {
      await issue(command);
      await page.getByRole('dialog', { name: 'Chats' }).waitFor();
      await page.keyboard.press('Escape');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('Control+k');
    const mobile = page.getByRole('dialog', { name: 'Commands' });
    await mobile.waitFor();
    const mobileClipped = await mobile.locator('.ht-row .label, .ht-row .meta').evaluateAll(labels => labels.some(label => label.scrollWidth > label.clientWidth + 1));
    assert.equal(mobileClipped, false, 'command names and descriptions must fit the mobile picker');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('whale and logo art: four commands, picker, persistence, animation and reduced motion', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', request => { if (!request.url().startsWith(baseUrl)) external.push(request.url()); });
  try {
    await page.goto(`${baseUrl}/deepseek/preview.html`);
    await page.waitForFunction(() => window.__hermesTui?.state?.built);
    await page.evaluate(() => { document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop = 0; });
    await page.evaluate(() => document.fonts.ready);
    const art = page.locator('#ht-whale-art');
    const input = page.locator('#ht-input');
    assert.equal(await art.getAttribute('data-style'), 'ansi');
    assert.match(await art.textContent(), /[░▒▓█]/);
    const initial = await art.getAttribute('data-frame');
    await page.waitForTimeout(400);
    assert.equal(await art.getAttribute('data-frame'), initial, 'reduced motion should keep the first frame');
    assert.equal(initial, '0');
    const outputs = {};
    const measureArtLayout = () => art.evaluate(el => {
      const frame = el.parentElement.getBoundingClientRect();
      const picture = el.getBoundingClientRect();
      const labelEl = el.closest('.ht-hero').querySelector('.ht-hero-model');
      const label = labelEl.getBoundingClientRect();
      const info = el.closest('.ht-panel').querySelector('.ht-info').getBoundingClientRect();
      return {
        labelOffset: label.top - frame.top,
        frameHeight: frame.height,
        width: picture.width,
        height: picture.height,
        left: picture.left - frame.left,
        right: frame.right - picture.right,
        top: picture.top - frame.top,
        bottom: frame.bottom - picture.bottom,
        padding: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(key => parseFloat(getComputedStyle(el)[key])),
        lineHeight: parseFloat(getComputedStyle(el).lineHeight),
        labelClipped: labelEl.scrollWidth > labelEl.clientWidth + 1,
        labelOverlap: label.right - info.left
      };
    });
    const baselineLayout = await measureArtLayout();
    assert.ok(Math.abs(baselineLayout.frameHeight - 228.64) <= 1, 'the art frame should leave room for glyph edges');
    assert.equal(baselineLayout.labelClipped, false, 'the narrower art column should keep the chat label readable');
    assert.ok(baselineLayout.labelOverlap <= 1, 'the chat label should not overlap the info panel');
    for (const style of ['color', 'ansi']) {
      await input.fill('/art-whale-' + style);
      await input.press('Enter');
      await page.waitForFunction(s => document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art').dataset.style === s, style);
      await page.evaluate(() => document.fonts.ready);
      outputs[style] = await art.textContent();
      const info = await art.evaluate(el => ({ client: el.clientWidth, scroll: el.scrollWidth, spans: el.querySelectorAll('span').length }));
      assert.ok(info.scroll <= info.client + 1, `${style} art must fit the hero column`);
      const layout = await measureArtLayout();
      assert.ok(Math.abs(layout.labelOffset - baselineLayout.labelOffset) <= 0.5, `${style}: model label moved`);
      assert.ok(Math.abs(layout.frameHeight - baselineLayout.frameHeight) <= 0.5, `${style}: frame height changed`);
      assert.ok(Math.abs(layout.left - layout.right) <= 1 && Math.abs(layout.top - layout.bottom) <= 1, `${style}: art is not centered`);
      assert.ok(layout.padding[0] === 0 && layout.padding[2] === 0 && [layout.padding[1], layout.padding[3]].every(p => Math.abs(p - layout.lineHeight) < .05), `${style}: horizontal padding must equal one line`);
      for (const side of ['left', 'right', 'top', 'bottom']) assert.ok(layout[side] >= -1, `${style}: picture clipped on ${side}`);
      if (style === 'color') assert.ok(info.spans > 10, 'color art uses colored character runs');
      else assert.equal(info.spans, 0, `${style} must follow the current theme color`);
    }
    assert.match(outputs.color, /[░▒▓█]/);

    const newArt = {};
    for (const style of ['logo-ansi', 'logo-color']) {
      await input.fill('/art-' + style);
      await input.press('Enter');
      await page.waitForFunction(s => document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art').dataset.style === s, style);
      newArt[style] = await art.textContent();
      assert.match(newArt[style], /[░▒▓█]/, `${style} should contain block characters`);
      const spanCount = await art.locator('span').count();
      assert.ok(style.endsWith('color') ? spanCount > 1 : spanCount === 0, `${style}: incorrect color rendering`);
      const layout = await measureArtLayout();
      assert.ok(Math.abs(layout.labelOffset - baselineLayout.labelOffset) <= .5, `${style}: model label moved`);
      assert.ok(Math.abs(layout.left - layout.right) <= 1 && Math.abs(layout.top - layout.bottom) <= 1, `${style}: art is not centered`);
      assert.ok(layout.padding[0] === 0 && layout.padding[2] === 0 && [layout.padding[1], layout.padding[3]].every(p => Math.abs(p - layout.lineHeight) < .05), `${style}: horizontal padding must equal one line`);
      for (const side of ['left', 'right', 'top', 'bottom']) assert.ok(layout[side] >= -1, `${style}: picture clipped on ${side}`);
    }
    assert.notEqual(newArt['logo-ansi'], outputs.ansi);
    await page.reload();
    await page.waitForFunction(() => window.__hermesTui?.state?.built);
    assert.equal(await art.getAttribute('data-style'), 'logo-color', 'new art selection should survive reload');

    await input.fill('/art-color');
    await input.press('Enter');
    await page.reload();
    await page.waitForFunction(() => window.__hermesTui?.state?.built);
    assert.equal(await art.getAttribute('data-style'), 'color', 'style should survive reload');
    await input.fill('/art');
    await input.press('Enter');
    const picker = page.getByRole('dialog', { name: 'Artwork' });
    await picker.waitFor();
    for (const label of ['Whale · ANSI Block Art', 'Whale · Color', 'DeepSeek Logo · ANSI Block Art', 'DeepSeek Logo · Color']) assert.ok(await picker.getByText(label, { exact: true }).count());
    for (const label of ['Inverted ASCII Art', 'Braille Art', 'Fish Cake · Color', 'Fish Cake · ANSI Block Art']) assert.equal(await picker.getByText(label, { exact: true }).count(), 0);
    await picker.getByText('DeepSeek Logo · ANSI Block Art', { exact: true }).click();
    await page.waitForFunction(() => window.__hermesTui.state.whaleStyle === 'logo-ansi');
    for (const removedStyle of ['braille', 'inverted', 'fishcake-color']) {
      await page.evaluate(style => localStorage.setItem('hermesTui.deepseek.whaleStyle.v1', style), removedStyle);
      await page.reload();
      await page.waitForFunction(() => window.__hermesTui?.state?.built);
      assert.equal(await art.getAttribute('data-style'), 'ansi', `${removedStyle}: removed stored style must fall back to ANSI`);
    }

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => { document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-scroll').scrollTop = 0; });
    await page.waitForFunction(() => Number(document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art').dataset.frame) > 0, null, { timeout: 5000 });
    for (const style of ['logo-color', 'ansi']) {
      await input.fill('/art-' + style);
      await input.press('Enter');
      await page.waitForFunction(s => document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art').dataset.style === s, style);
      const before = await art.getAttribute('data-frame');
      await page.waitForFunction(old => document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art').dataset.frame !== old, before, {timeout:5000});
    }
    await page.evaluate(() => window.__hermesTui.setEnabled(false));
    const hiddenFrame = await art.getAttribute('data-frame');
    await page.waitForTimeout(400);
    assert.equal(await art.getAttribute('data-frame'), hiddenFrame, 'animation should pause while native UI is shown');
    await page.evaluate(() => window.__hermesTui.setEnabled(true));
    assert.deepEqual(external, [], 'art should not require external requests');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('3D height frames animate all artwork inside a stable layout', { timeout: 60_000 }, async () => {
  const { server, baseUrl } = await startServer(ROOT);
  const browser = await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
  try {
    await page.goto(`${baseUrl}/deepseek/preview.html?demo=whale-bounce`);
    await page.waitForFunction(() => window.__hermesTui?.state?.busy && window.__hermesTui.state.whaleStyle === 'color');
    await page.evaluate(() => document.fonts.ready);
    const input = page.locator('#ht-input');
    for (const width of [1440, 800, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const [style, command] of [['color', '/art-whale-color'], ['ansi', '/art-whale-ansi'],
        ['logo-color', '/art-logo-color'], ['logo-ansi', '/art-logo-ansi']]) {
        await page.keyboard.press('Control+k');
        const picker = page.locator('.ht-modal-input');
        await picker.fill(command);
        await picker.press('Enter');
        const samples = await page.evaluate(() => {
          const root = document.getElementById('hermes-tui-host').shadowRoot;
          const api = window.__hermesTui, state = api.state;
          const art = root.querySelector('#ht-whale-art'), frame = root.querySelector('.ht-whale-frame');
          const info = root.querySelector('.ht-info'), label = root.querySelector('.ht-hero-model');
          const rect = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
          const results = [];
          for (const angle of [0, 18, 36, 54, 71]) for (const [level, elapsed] of [[0,350], [1,1400/12], [2,0], [3,1400*7/12], [4,1050]]) {
            const now = performance.now();
            state.whaleEpoch = now - angle * 12000 / 72;
            state.whaleBobEpoch = now - elapsed;
            api.tickWhale();
            const content = [];
            const walker = document.createTreeWalker(art, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
              let offset = 0;
              for (const line of node.data.split('\n')) {
                const start = line.search(/\S/);
                if (start >= 0) {
                  const range = document.createRange();
                  range.setStart(node, offset + start);
                  range.setEnd(node, offset + line.trimEnd().length);
                  content.push(...range.getClientRects());
                }
                offset += line.length + 1;
              }
            }
            results.push({ angle, level, actualAngle: Number(art.dataset.frame), actualLevel: Number(art.dataset.height),
              art: rect(art), frame: rect(frame), info: rect(info), label: rect(label), text: art.textContent,
              transform: getComputedStyle(art).transform,
              contentTop: Math.min(...content.map(item => item.top)), contentBottom: Math.max(...content.map(item => item.bottom)) });
          }
          return results;
        });
        for (const sample of samples) {
          const description = `${width}px ${style} angle ${sample.angle} height ${sample.level}`;
          assert.equal(sample.actualAngle, sample.angle, `${description}: wrong rotation frame`);
          assert.equal(sample.actualLevel, sample.level, `${description}: wrong height frame`);
          assert.equal(sample.transform, 'none', `${description}: the character container must remain fixed`);
          for (const part of ['art', 'frame', 'info', 'label']) assert.deepEqual(sample[part], samples[0][part], `${description}: ${part} moved`);
          assert.ok(sample.contentTop >= sample.frame[1] - 1 && sample.contentBottom <= sample.frame[1] + sample.frame[3] + 1,
            `${description}: artwork should stay within its frame`);
        }
        assert.ok(new Set(samples.filter(sample => sample.angle === 0).map(sample => sample.text)).size >= 3,
          `${width}px ${style}: different heights should change the characters`);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const reduced = await page.evaluate(() => { window.__hermesTui.tickWhale(); const pre = document.querySelector('#hermes-tui-host').shadowRoot.querySelector('#ht-whale-art'); return [pre.dataset.frame, pre.dataset.height]; });
        assert.deepEqual(reduced, ['0', '2'], `${style}: reduced motion should show the centered first frame`);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
    }
    await page.evaluate(() => { window.__HERMES_TUI_PREVIEW__.forceBusy(false); window.__hermesTui.refresh(); window.__hermesTui.tickWhale(); });
    for (const command of ['/art-whale-color', '/art-whale-ansi', '/art-logo-color', '/art-logo-ansi']) {
      await input.fill(command); await input.press('Enter');
      assert.equal(await page.locator('#ht-whale-art').getAttribute('data-height'), '2', `${command}: height should reset when generation ends`);
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
