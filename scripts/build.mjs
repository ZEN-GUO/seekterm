#!/usr/bin/env node
/**
 * Build the self-contained DeepSeek userscript.
 *
 * The source file intentionally keeps the importable KaTeX payload out of git
 * history noise. This script inlines:
 *   - katex.min.js (runtime)
 *   - katex.min.css (only woff2 fonts, embedded as data: URIs)
 *   - terminal typography WOFF2 faces (Latin, CJK subset and symbols)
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
const CHECK = process.argv.includes('--check');

const FONT_FACES = [
  ['HTMonoLatin', 'jetbrains-mono-nl-regular.woff2', '400'],
  ['HTMonoLatin', 'jetbrains-mono-nl-bold.woff2', '700'],
  ['HTMonoCJK', 'noto-sans-mono-cjk-sc-regular.woff2', '400'],
  ['HTMonoCJK', 'noto-sans-mono-cjk-sc-bold.woff2', '700'],
  ['HTMonoSymbols', 'dejavu-sans-mono-symbols.woff2', '400']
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
const builtScript = withFonts;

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
  console.log(`check: ${path.relative(ROOT, OUTPUT)} is current (KaTeX ${katexPkg.version}, ${FONT_FACES.length} embedded font faces)`);
  process.exit(0);
}

await writeFile(OUTPUT, builtScript, 'utf8');
const bytes = Buffer.byteLength(builtScript, 'utf8');
console.log(
  `built ${path.relative(ROOT, OUTPUT)} · ${bytes.toLocaleString()} bytes · ` +
  `Hermes TUI ${projectPkg.version} · KaTeX ${katexPkg.version} · ${FONT_FACES.length} embedded font faces`
);
