#!/usr/bin/env node
/**
 * Build the self-contained DeepSeek userscript.
 *
 * The source file intentionally keeps the importable KaTeX payload out of git
 * history noise. This script inlines:
 *   - katex.min.js (runtime)
 *   - katex.min.css (only woff2 fonts, embedded as data: URIs)
 *   - tiny DejaVu symbol and whale-art font subsets
 *   - pre-rendered rotating whale character frames
 * into the deliverable userscript.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'deepseek', 'src', 'hermes-tui.user.js');
const OUTPUT = path.join(ROOT, 'deepseek', 'hermes-tui.user.js');
const KATEX_DIST = path.join(ROOT, 'node_modules', 'katex', 'dist');
const FONT_DIR = path.join(ROOT, 'deepseek', 'assets', 'fonts');
const WHALE_FRAMES_PATH = path.join(ROOT, 'deepseek', 'assets', 'whale', 'frames.json');
const CHECK = process.argv.includes('--check');

const FONT_FACES = [
  ['HTMonoSymbols', 'dejavu-sans-mono-symbols.woff2', '400'],
  ['HTPlanning', 'dejavu-sans-planning.woff2', '400'],
  ['HTWhaleMono', 'dejavu-mono-whale.woff2', '400']
];

function fail(message) {
  console.error(`build: ${message}`);
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

const katexPkg = JSON.parse(await readFile(path.join(ROOT, 'node_modules', 'katex', 'package.json'), 'utf8'));
const projectPkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
const source = await readFile(SOURCE, 'utf8');

const headerVersion = source.match(/^\/\/ @version\s+(\S+)/m)?.[1];
const codeVersion = source.match(/const VERSION = '([^']+)'/)?.[1];
assert(headerVersion, 'source userscript has no @version header');
assert(codeVersion, 'source userscript has no VERSION constant');
assert(headerVersion === projectPkg.version, `@version ${headerVersion} != package.json ${projectPkg.version}`);
assert(codeVersion === projectPkg.version, `VERSION ${codeVersion} != package.json ${projectPkg.version}`);
assert(source.includes('@match        https://chat.deepseek.com/*'), 'source userscript is missing DeepSeek @match');
assert(source.includes('/* __HERMES_KATEX_RUNTIME__ */'), 'source userscript is missing the KaTeX runtime marker');
assert(source.includes('/* __HERMES_FONT_CSS__ */ \'\''), 'source userscript is missing the embedded font marker');

async function inlineKatexCss(css, fontsDir) {
  const faces = [...css.matchAll(/@font-face\s*\{([^{}]+)\}/g)];
  assert(faces.length > 0, 'katex.min.css has no @font-face rules');

  const fontCss = [];
  for (const [, block] of faces) {
    const family = block.match(/font-family\s*:\s*([^;]+)/)?.[1]?.trim();
    const style = block.match(/font-style\s*:\s*([^;]+)/)?.[1]?.trim() || 'normal';
    const weight = block.match(/font-weight\s*:\s*([^;]+)/)?.[1]?.trim() || '400';
    const woff2 = block.match(/url\(\s*["']?fonts\/([^"')]+\.woff2)["']?\s*\)/)?.[1];
    if (!family || !woff2) {
      fail('could not parse a KaTeX @font-face rule');
    }
    const file = path.join(fontsDir, woff2);
    assert(existsSync(file), `missing KaTeX font: ${woff2}`);
    const data = await readFile(path.join(fontsDir, woff2));
    fontCss.push(
      `@font-face{font-family:${family};font-style:${style};font-weight:${weight};` +
      `src:url(data:font/woff2;base64,${data.toString('base64')}) format("woff2");}`
    );
  }

  const rest = css.replace(/@font-face\s*\{[^{}]+\}/g, '');
  assert(!/url\(\s*["']?fonts\//.test(rest), 'katex.min.css still references a relative font path after inlining');
  return `${fontCss.join('\n')}\n${rest}`;
}

const katexCssRaw = await readFile(path.join(KATEX_DIST, 'katex.min.css'), 'utf8');
const katexCss = await inlineKatexCss(katexCssRaw, path.join(KATEX_DIST, 'fonts'));
assert(!katexCss.includes('url(fonts/'), 'KaTeX CSS still contains relative font URLs');

let katexJs = await readFile(path.join(KATEX_DIST, 'katex.min.js'), 'utf8');
katexJs = katexJs
  .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
  .trimEnd();

const katexBlock = [
  `/*! KaTeX ${katexPkg.version} — MIT licensed; see THIRD_PARTY_NOTICES.md */`,
  'const __HERMES_KATEX_RUNTIME__ = {};',
  `const __HERMES_KATEX_VERSION__ = ${JSON.stringify(katexPkg.version)};`,
  `const __HERMES_KATEX_CSS__ = ${JSON.stringify(katexCss)};`,
  '// Wrap the UMD build with a private runtime object so the page global',
  '// `window.katex` is neither required nor polluted.',
  '(function (self) {',
  katexJs,
  '})(__HERMES_KATEX_RUNTIME__);'
].join('\n');

// Use a replacer function: KaTeX's minified source contains `$&`-style
// replacement literals that String.replace would otherwise interpret.
const build = source.replace('/* __HERMES_KATEX_RUNTIME__ */', () => katexBlock);
assert(build !== source, 'KaTeX runtime replacement did not change the source');

async function inlineTerminalFonts() {
  const fontCss = [];
  for (const [family, file, weight] of FONT_FACES) {
    const fontPath = path.join(FONT_DIR, file);
    assert(existsSync(fontPath), `missing terminal font: ${file}`);
    const data = await readFile(fontPath);
    fontCss.push(
      `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};` +
      `font-display:swap;src:url(data:font/woff2;base64,${data.toString('base64')}) format("woff2");}`
    );
  }
  return fontCss.join('\n');
}

const fontCss = await inlineTerminalFonts();
const withFonts = build.replace('/* __HERMES_FONT_CSS__ */ \'\'', () => JSON.stringify(fontCss));
assert(withFonts !== build, 'terminal font CSS replacement did not change the source');
assert(!withFonts.includes('__HERMES_FONT_CSS__'), 'embedded font marker remains in the build');
const whale = JSON.parse(await readFile(WHALE_FRAMES_PATH, 'utf8'));
assert(whale.version === 1 && whale.frames.length === 72 && whale.cols === 42 && whale.rows === 30 && whale.colorCols === 60 && whale.colorRows === 42, 'invalid whale animation data');
for (const frame of whale.frames) {
  for (const name of ['ansi', 'color', 'rgb']) {
    const isColor = name === 'color' || name === 'rgb';
    const width = isColor ? whale.colorCols * (name === 'rgb' ? 2 : 1) : whale.cols;
    const rows = isColor ? whale.colorRows : whale.rows;
    assert(typeof frame[name] === 'string' && frame[name].split('\n').length === rows && frame[name].split('\n').every(row => row.length === width), `invalid whale frame ${name}`);
    if (name !== 'rgb') {
      // Ensure the original renders leave room around the model at every angle.
      const emptyRows = name === 'color' ? 5 : 4;
      const lines = frame[name].split('\n');
      assert([...lines.slice(0, emptyRows), ...lines.slice(-emptyRows)].every(row => !row.trim()), `whale frame ${name} would be clipped by the display crop`);
    }
  }
}
// Keep the source grids intact, but use one symmetric crop window for every
// angle. Cropping each frame to its own content bounding box makes the
// artwork jump horizontally as it rotates; sharing the crop keeps the source
// frame center fixed while still removing empty outer edges. Color codes use
// two characters per glyph and are cropped along the same window as glyphs.
function contentBounds(text) {
  const rows = text.split('\n');
  let left = rows[0].length, right = -1, top = rows.length, bottom = -1;
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (rows[y][x] === ' ') continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = y;
    }
  }
  assert(right >= left && bottom >= top, 'art animation has an empty frame');
  return { left, right, top, bottom };
}
function sharedCrop(frames, style, cols, rows) {
  let left = cols, right = -1, top = rows, bottom = -1;
  for (const frame of frames) {
    const area = contentBounds(frame[style]);
    left = Math.min(left, area.left); right = Math.max(right, area.right);
    top = Math.min(top, area.top); bottom = Math.max(bottom, area.bottom);
  }
  const trimX = Math.min(left, cols - 1 - right);
  const trimY = Math.min(top, rows - 1 - bottom);
  return { left: trimX, right: cols - 1 - trimX, top: trimY, bottom: rows - 1 - trimY };
}
function compactArt(art, bob) {
  assert(bob.version === 1 && JSON.stringify(bob.levels) === JSON.stringify([-.65, -.325, .325, .65]) &&
    bob.frames.length === art.frames.length, 'invalid bob animation metadata');
  for (const variants of bob.frames) {
    assert(variants.length === bob.levels.length, 'incomplete bob height variants');
    for (const frame of variants) for (const name of ['ansi', 'color', 'rgb']) {
      const isColor = name !== 'ansi';
      const width = isColor ? art.colorCols * (name === 'rgb' ? 2 : 1) : art.cols;
      const rows = isColor ? art.colorRows : art.rows;
      const lines = typeof frame[name] === 'string' ? frame[name].split('\n') : [];
      assert(lines.length === rows && lines.every(row => row.length === width), `invalid bob frame ${name}`);
    }
  }
  const all = [...art.frames, ...bob.frames.flat()];
  const plan = (style, cols, rows) => {
    const baseline = sharedCrop(art.frames, style, cols, rows);
    const union = sharedCrop(all, style, cols, rows);
    const trimX = Math.min(baseline.left, union.left);
    // Keep one empty row on either side at rest, and room for all heights.
    const trimY = Math.min(Math.max(0, baseline.top - 1), union.top);
    return { left: trimX, right: cols - 1 - trimX, top: trimY, bottom: rows - 1 - trimY };
  };
  const plans = {
    ansi: plan('ansi', art.cols, art.rows),
    color: plan('color', art.colorCols, art.colorRows)
  };
  const slice = (text, area, stride = 1) => text.split('\n').slice(area.top, area.bottom + 1)
    .map(row => row.slice(area.left * stride, (area.right + 1) * stride)).join('\n');
  const compactFrame = (frame) => ({
      ansi: slice(frame.ansi, plans.ansi),
      color: slice(frame.color, plans.color),
      rgb: slice(frame.rgb, plans.color, 2)
  });
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  // A bitmap marks characters changed from the corresponding resting frame;
  // the second string stores only the replacements. All art glyphs are BMP.
  const delta = (base, next) => {
    assert(base.length === next.length, 'bob frame dimensions changed');
    let bitmap = '', changes = '';
    for (let start = 0; start < base.length; start += 6) {
      let bits = 0;
      for (let bit = 0; bit < 6 && start + bit < base.length; bit++) {
        const index = start + bit;
        if (base[index] !== next[index]) { bits |= 1 << bit; changes += next[index]; }
      }
      bitmap += alphabet[bits];
    }
    return [bitmap, changes];
  };
  const frames = art.frames.map(compactFrame);
  return {
    ...art,
    frames,
    bobFrames: bob.frames.map((variants, index) => variants.map(frame => {
      const next = compactFrame(frame), base = frames[index];
      return Object.fromEntries(['ansi', 'color', 'rgb'].map(key => [key, delta(base[key], next[key])]));
    }))
  };
}
const whaleBob = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets/whale/bob-frames.json'), 'utf8'));
const withWhale = withFonts.replace('/* __HERMES_WHALE_FRAMES__ */ null', () => JSON.stringify(compactArt(whale, whaleBob)));
assert(withWhale !== withFonts, 'whale frame data marker missing');
const extraArt = {};
for (const subject of ['logo']) {
  const art = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets/art', `${subject}-frames.json`), 'utf8'));
  assert(art.version === 1 && art.frames.length === 72 && art.cols === 42 && art.rows === 30 && art.colorCols === 60 && art.colorRows === 42, `invalid ${subject} animation data`);
  for (const frame of art.frames) {
    for (const name of ['ansi', 'color', 'rgb']) {
      const isColor = name !== 'ansi';
      const width = isColor ? art.colorCols * (name === 'rgb' ? 2 : 1) : art.cols;
      const rows = isColor ? art.colorRows : art.rows;
      const lines = typeof frame[name] === 'string' ? frame[name].split('\n') : [];
      assert(lines.length === rows && lines.every(row => row.length === width), `invalid ${subject} frame ${name}`);
      if (name !== 'rgb') {
        const emptyRows = isColor ? 5 : 4;
        assert([...lines.slice(0, emptyRows), ...lines.slice(-emptyRows)].every(row => !row.trim()), `${subject} frame ${name} would be clipped`);
      }
    }
  }
  const bob = JSON.parse(await readFile(path.join(ROOT, 'deepseek/assets/art', `${subject}-bob-frames.json`), 'utf8'));
  extraArt[subject] = compactArt(art, bob);
}
const withArt = withWhale.replace('/* __HERMES_EXTRA_ART_FRAMES__ */ null', () => JSON.stringify(extraArt));
assert(withArt !== withWhale, 'extra art frame data marker missing');
const ventusLicense = await readFile(path.join(ROOT, 'scripts/art-models/VENTUS-LICENSE.txt'), 'utf8');
const builtScript = withArt + '\n/*\n' +
  'DeepSeek whale animation adapted from meto-ventus/dsh-ventus-whale:\n' +
  'https://github.com/meto-ventus/dsh-ventus-whale\n' + ventusLicense.trim() + '\n*/\n';
const fontFaceLabel = `${FONT_FACES.length} embedded font face${FONT_FACES.length === 1 ? '' : 's'}`;

// KaTeX's UMD loader attaches itself to `self.katex`.
assert(/e\.katex=t\(\)/.test(katexJs), 'unexpected KaTeX UMD loader shape');

if (CHECK) {
  let current = '';
  try {
    current = await readFile(OUTPUT, 'utf8');
  } catch (_) {}
  if (current !== builtScript) {
    fail(`build output is stale: ${path.relative(ROOT, OUTPUT)} — run \`npm run build\``);
  }
  console.log(`check: ${path.relative(ROOT, OUTPUT)} is current (KaTeX ${katexPkg.version}, ${fontFaceLabel})`);
  process.exit(0);
}

await writeFile(OUTPUT, builtScript, 'utf8');
const bytes = Buffer.byteLength(builtScript, 'utf8');
console.log(
  `built ${path.relative(ROOT, OUTPUT)} · ${bytes.toLocaleString()} bytes · ` +
  `Hermes TUI ${projectPkg.version} · KaTeX ${katexPkg.version} · ${fontFaceLabel}`
);
