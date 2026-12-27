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
  assert.ok(builtSize < 1_000_000, 'built script should not embed large fonts');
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
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host')?.shadowRoot;
      const messages = root?.querySelector('#ht-messages');
      return messages?.classList.contains('chromatic-active') &&
        (window.__hermesTui?.state?.chromaticLayer?.glyphs || 0) > 0;
    }, { timeout: 10000 });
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
          width: canvas.width,
          height: canvas.height
        } : null,
        messagesFill: fill('#ht-messages'),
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
    assert.ok(blocks.active, 'the transcript should enter color-block mode');
    assert.ok(blocks.glyphs > 0, 'color blocks should be drawn');
    assert.ok(blocks.katexBoxes > 0, 'each KaTeX block should be drawn as one block grid');
    assert.equal(blocks.katexChildVisibility, 'hidden', 'KaTeX internals should be replaced by the block grid');
    assert.equal(blocks.canvas?.display, 'block');
    assert.equal(blocks.canvas?.zIndex, '2');
    assert.ok(blocks.canvas?.width >= 1440, 'canvas should cover the viewport at DPR');
    assert.equal(blocks.messagesFill, 'rgba(0, 0, 0, 0)', 'transcript text should be replaced by blocks');
    assert.ok(blocks.glyphItems.some((glyph) => glyph.text === '┊'), 'the assistant message glyph should remain a text glyph');
    for (const glyph of blocks.glyphItems) {
      assert.notEqual(glyph.fill, 'rgba(0, 0, 0, 0)', `${glyph.text}: message glyphs should stay readable`);
    }
    for (const [name, fill] of Object.entries({
      tabsFill: blocks.tabsFill,
      panelFill: blocks.panelFill,
      taglineFill: blocks.taglineFill,
      footerFill: blocks.footerFill
    })) {
      assert.notEqual(fill, 'rgba(0, 0, 0, 0)', `${name}: top/bottom chrome should remain visible`);
    }

    await page.locator('#ht-input').fill('/blocks');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return !root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        getComputedStyle(root.querySelector('.ht-chromatic-overlay')).display === 'none';
    });
    const blocksOff = await page.evaluate(() => ({
      blocks: window.__hermesTui.state.blocks,
      active: document.getElementById('hermes-tui-host').shadowRoot.querySelector('#ht-messages').classList.contains('chromatic-active')
    }));
    assert.equal(blocksOff.blocks, false, '/blocks should toggle the persisted mode off');
    assert.equal(blocksOff.active, false);

    await page.locator('#ht-input').fill('/blocks');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const root = document.getElementById('hermes-tui-host').shadowRoot;
      return root.querySelector('#ht-messages').classList.contains('chromatic-active') &&
        (window.__hermesTui?.state?.chromaticLayer?.glyphs || 0) > 0;
    });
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
        const input = root.querySelector('#ht-input');
        const active = root.querySelector('.ht-tab.active');
        const logo = root.querySelector('.ht-logo');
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
