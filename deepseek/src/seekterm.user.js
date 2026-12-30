// ==UserScript==
// @name         SeekTerm for DeepSeek
// @namespace    local.seekterm.deepseek
// @version      0.14.0
// @description  Terminal-style overlay for chat.deepseek.com with Chromatic block streaming, KaTeX and native controls
// @homepageURL  https://github.com/ZEN-GUO/seekterm
// @supportURL   https://github.com/ZEN-GUO/seekterm/issues
// Fonts: OS-native mono stack (Menlo/SF Mono/Consolas + NSimSun/PingFang SC fallback);
// tiny DejaVu symbol and whale subsets are embedded (Bitstream Vera).
// @match        https://chat.deepseek.com/*
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

// Inlined by scripts/build.mjs. Do not install this source file directly.
/* __HERMES_KATEX_RUNTIME__ */

(function () {
  'use strict';

  if (window.top !== window) return;
  if (document.getElementById('hermes-tui-host')) return;

  // ── Hermes Agent TUI reference constants ─────────────────────────────
  const HOST_ID = 'hermes-tui-host';
  const STORE_ENABLED = 'hermesTui.enabled.v1';
  const STORE_BLOCKS = 'hermesTui.blocks.v1';
  const TABS_KEY = 'hermesTui.deepseek.tabs.v1';
  const TAB_SWITCH_KEY = 'hermesTui.deepseek.tabSwitch.v1';
  const WHALE_STYLE_KEY = 'hermesTui.deepseek.whaleStyle.v1';
  const WHALE_FRAMES = /* __HERMES_WHALE_FRAMES__ */ null;
  const EXTRA_ART_FRAMES = /* __HERMES_EXTRA_ART_FRAMES__ */ null;
  const WHALE_STYLES = { ansi: 'Whale · ANSI Block Art', color: 'Whale · Color', 'logo-ansi': 'DeepSeek Logo · ANSI Block Art', 'logo-color': 'DeepSeek Logo · Color' };
  const WHALE_DEFAULT = 'ansi';
  const WHALE_PERIOD_MS = 12000;
  const WHALE_BOB_PERIOD_MS = 1400;
  // Color-block templates from the project-level chromatic-palettes.md.
  const CHROMATIC_PALETTE_KEY = 'hermesTui.chromaticPalette.v1';
  const CHROMATIC_DEFAULT_PALETTE = 'cmyk';
  const CHROMATIC_DEFAULT_OPACITY_LEVELS = [0.25, 0.45, 0.65, 0.85, 1.0];
  const CHROMATIC_DEFAULT_OPACITY_WEIGHTS = [0.10, 0.15, 0.25, 0.30, 0.20];
  const CHROMATIC_DEFAULT_OPACITY_CONTRAST = 1;
  const CHROMATIC_DEFAULT_VISUAL_ENTROPY = 1;
  const CHROMATIC_COLOR_SALT = 0x1B873593;
  const CHROMATIC_OPACITY_SALT = 0xCC9E2D51;
  const CHROMATIC_ENTROPY_SALT = 0x85EBCA6B;
  const CHROMATIC_RENDER_DEFAULTS = Object.freeze({
    opacityLevels: Object.freeze([...CHROMATIC_DEFAULT_OPACITY_LEVELS]),
    opacityWeights: Object.freeze([...CHROMATIC_DEFAULT_OPACITY_WEIGHTS]),
    opacityContrast: CHROMATIC_DEFAULT_OPACITY_CONTRAST,
    visualEntropy: CHROMATIC_DEFAULT_VISUAL_ENTROPY
  });
  const CHROMATIC_PALETTES = [
    { id: "abyss", name: "Abyss", palette: ["#3048D9", "#4D6BFE", "#648FFF", "#39BFFF", "#42E8E0", "#8370FF", "#B5C7FF"] },
    { id: "spectral", name: "Spectral", palette: ["#FF4365", "#FF914D", "#FFE45E", "#A4F65B", "#36E8BD", "#38BDF8", "#6565FF", "#BE69FF", "#F472D0"] },
    { id: "chromatic-aberration", name: "Chromatic Aberration", palette: ["#FF304F", "#35F078", "#4068FF", "#00DDEB", "#E640FF"] },
    { id: "bioluminescence", name: "Bioluminescence", palette: ["#12536B", "#197F91", "#21ADAA", "#40DBC4", "#8DF5DC", "#C7FFEB"] },
    { id: "ultraviolet", name: "Ultraviolet", palette: ["#4D6BFE", "#6551EA", "#965CFF", "#C36AFF", "#F16BC6", "#FF84AE", "#C0AAFF"] },
    { id: "ion", name: "Ion", palette: ["#3158EE", "#4D6BFE", "#55B9FF", "#9BCEFF", "#E18B28", "#FFC247", "#FFE5A0"] },
    { id: "cmyk", name: "CMYK", palette: ["#00CFE8", "#F02E9D", "#F2E94E", "#ECEFF4"] },
    { id: "prism", name: "Prism", palette: ["#F38BA8", "#FAB387", "#F9E2AF", "#A6E3A1", "#94E2D5", "#89DCEB", "#89B4FA", "#B4BEFE", "#CBA6F7"] },
    { id: "phosphor", name: "Phosphor", palette: ["#4D6BFE"] },
    { id: "polar", name: "Polar", palette: ["#486581", "#627D98", "#829AB1", "#9FBDD6", "#BCCFE0", "#D9E8F5", "#F1F7FF"] },
    { id: "event-horizon", name: "Event Horizon", palette: ["#4D6BFE", "#FF7426"], opacityLevels: [0.04, 0.08, 0.16, 0.35, 1.0] },
    { id: "laser", name: "Laser", palette: ["#FF003C", "#39FF14", "#00BFFF"], opacityLevels: [0.1, 0.25, 0.6, 1.0, 1.0] },
    { id: "liquid-crystal", name: "Liquid Crystal", palette: ["#AEC7A4", "#D1DCC3", "#F1F6E9"], opacityLevels: [0.12, 0.25, 0.5, 0.8, 1.0] },
    { id: "infrared", name: "Infrared", palette: ["#35116B", "#7725B5", "#E12F83", "#FF6240", "#FFB52E", "#FFF18A"], opacityLevels: [0.25, 0.45, 0.65, 0.85, 1.0] },
    { id: "ghost-signal", name: "Ghost Signal", palette: ["#485B8A", "#7296D8", "#B8D3FF", "#F5F9FF"], opacityLevels: [0.035, 0.08, 0.15, 0.3, 1.0] },
    { id: "digital-gold", name: "Digital Gold", palette: ["#A66A13", "#D99119", "#FFB900", "#FFD633", "#FFF0A8"], opacityLevels: [0.1, 0.3, 0.5, 0.75, 1.0] },
  ];
  const CHROMATIC_REVEAL_RATE = 320;
  const CHROMATIC_CONTEXT_RATE = 1600;
  const CHROMATIC_RESTORE_RATE = 1920;
  const CHROMATIC_PROMPT_MIN_MS = 420;
  const CHROMATIC_TAB_HOLD_MS = 220;
  const CHROMATIC_FINAL_SETTLE_MS = 120;
  const CHROMATIC_DONE_HOLD_MS = 120;
  const WIDE_GLYPH_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}\u2E80-\u2FFF\u3000-\u303F\uFF00-\uFFEF]/u;
  const MAX_TABS = 7;
  const VERSION = '0.14.0';
  const KATEX_RUNTIME = typeof __HERMES_KATEX_RUNTIME__ !== 'undefined' ? __HERMES_KATEX_RUNTIME__ : null;
  const KATEX_VERSION = typeof __HERMES_KATEX_VERSION__ === 'string' ? __HERMES_KATEX_VERSION__ : null;
  const KATEX_CSS = typeof __HERMES_KATEX_CSS__ === 'string' ? __HERMES_KATEX_CSS__ : '';
  const EMBEDDED_FONT_CSS = /* __HERMES_FONT_CSS__ */ '';
  const MATH_TOKEN_RE = /⟦math:([DI]):([A-Za-z0-9+/=]+)⟧/g;

  const C = {
    bg: '#000000',
    surface: '#090C16',
    activeRow: '#293FA6',
    selection: '#293FA6',
    primary: '#4D6BFE',
    accent: '#7690FF',
    border: '#293FA6',
    text: '#D5D9E5',
    prompt: '#D5D9E5',
    label: '#A5B5FF',
    muted: '#697386',
    status: '#697386',
    statusGood: '#69DBA8',
    statusWarn: '#F5BF65',
    statusBad: '#F87185',
    statusCritical: '#F87185',
    error: '#F87185',
    ok: '#69DBA8',
    listFade: '#A5B5FF',
    shellDollar: '#4D6BFE'
  };

  const LOGO_ART = [
    '██████╗ ██████╗ ██████╗ ██████╗     ██╗███████╗██████╗ ██████╗ ██╗  ██╗',
    '██╔══██╗╚════██╗╚════██╗██╔══██╗   ██╔╝██╔════╝╚════██╗╚════██╗██║ ██╔╝',
    '██║  ██║ █████╔╝ █████╔╝██████╔╝  ██╔╝ ███████╗ █████╔╝ █████╔╝█████╔╝',
    '██║  ██║ ╚═══██╗ ╚═══██╗██╔═══╝  ██╔╝  ╚════██║ ╚═══██╗ ╚═══██╗██╔═██╗',
    '██████╔╝██████╔╝██████╔╝██║     ██╔╝   ███████║██████╔╝██████╔╝██║  ██╗',
    '╚═════╝ ╚═════╝ ╚═════╝ ╚═╝     ╚═╝    ╚══════╝╚═════╝ ╚═════╝ ╚═╝  ╚═╝'
  ];

  const LOGO_GRADIENT = ['#4D6BFE', '#4D6BFE', '#7690FF', '#7690FF', '#A5B5FF', '#A5B5FF'];
  const FACES = ['(｡•́︿•̀｡)', '(◔_◔)', '(¬‿¬)', '( •_•)>⌐■-■', '(⌐■_■)', '(´･_･`)', '◉_◉', '(°ロ°)', '( ˘⌣˘)♡', 'ヽ(>∀<☆)☆', '٩(๑❛ᴗ❛๑)۶', '(⊙_⊙)', '(¬_¬)', '( ͡° ͜ʖ ͡°)', 'ಠ_ಠ'];
  const VERBS = ['pondering', 'contemplating', 'musing', 'cogitating', 'ruminating', 'deliberating', 'mulling', 'reflecting', 'processing', 'reasoning', 'analyzing', 'computing', 'synthesizing', 'formulating', 'brainstorming'];
  const PLACEHOLDERS = [
    'Message DeepSeek…',
    'Try "explain this codebase"',
    'Try "/help" for commands',
    'Try "refactor the auth module"',
    'Try "write a test for…"',
    'Try "how does the config loader work?"',
    'Type /attach to add a file'
  ];

  const NOISE = /(?:thinking|reasoning|analysis|activity|tool calls?|思考|推理|分析|活动)/i;

  // ── Small helpers ─────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const norm = (s) => String(s || '').replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');
  const squash = (s) => norm(s).replace(/\s+/g, '');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function encodeMathToken(tex, display) {
    const bytes = new TextEncoder().encode(String(tex || ''));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `⟦math:${display ? 'D' : 'I'}:${btoa(binary)}⟧`;
  }

  function decodeMathToken(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function renderMathHtml(tex, display) {
    const katex = KATEX_RUNTIME && KATEX_RUNTIME.katex;
    if (katex && typeof katex.renderToString === 'function') {
      try {
        return katex.renderToString(String(tex || ''), {
          displayMode: !!display,
          throwOnError: false,
          strict: 'ignore',
          trust: false
        });
      } catch (err) {
        // Fall through to the readable TeX-source fallback.
      }
    }
    const wrapped = (display ? '$$' : '$') + String(tex || '') + (display ? '$$' : '$');
    return `<code class="ht-math-fallback">${esc(wrapped)}</code>`;
  }

  function splitMathTokens(raw) {
    const math = [];
    const text = String(raw == null ? '' : raw).replace(MATH_TOKEN_RE, (match, mode, base64) => {
      let tex = '';
      try {
        tex = decodeMathToken(base64);
      } catch (_) {}
      math.push({ mode, tex });
      return `\uE000${math.length - 1}\uE001`;
    });
    return { text, math };
  }

  const fmtDuration = (ms) => {
    const secs = Math.max(0, Math.floor(ms / 1000));
    if (secs < 60) return `${secs}s`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m ${secs % 60}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}m`;
  };
  const arr = (value) => (Array.isArray(value) ? value : []);

  function htmlLines(lines, colors) {
    return lines.map((line, i) => `<span style="color:${colors[i] || C.text}">${esc(line)}</span>`).join('\n');
  }


  function loadTabs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(TABS_KEY) || '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((tab) => tab && typeof tab.id === 'string' && typeof tab.href === 'string')
        .map((tab) => {
          let href = '';
          try {
            const url = new URL(tab.href, location.href);
            if (url.origin === location.origin) href = url.href;
          } catch (_) {}
          return {
            id: tab.id.slice(0, 80),
            title: String(tab.title || tab.id).slice(0, 160),
            href
          };
        })
        .filter((tab) => tab.href)
        .slice(0, MAX_TABS);
    } catch (_) {
      return [];
    }
  }

  function saveTabs() {
    try {
      localStorage.setItem(TABS_KEY, JSON.stringify(state.tabs.slice(0, MAX_TABS)));
    } catch (_) {}
  }

  function loadWhaleStyle() {
    try {
      const stored = localStorage.getItem(WHALE_STYLE_KEY);
      if (Object.prototype.hasOwnProperty.call(WHALE_STYLES, stored)) return stored;
    } catch (_) {}
    return WHALE_DEFAULT;
  }

  function loadChromaticPalette() {
    try {
      const stored = localStorage.getItem(CHROMATIC_PALETTE_KEY);
      if (CHROMATIC_PALETTES.some((entry) => entry.id === stored)) return stored;
    } catch (_) {}
    return CHROMATIC_DEFAULT_PALETTE;
  }

  // ── State ────────────────────────────────────────────────────────────
  const state = {
    enabled: localStorage.getItem(STORE_ENABLED) !== '0',
    blocks: localStorage.getItem(STORE_BLOCKS) !== '0',
    chromaticPalette: loadChromaticPalette(),
    built: false,
    host: null,
    shadow: null,
    app: null,
    returnBtn: null,
    pageStyle: null,
    scrollEl: null,
    messagesEl: null,
    overlaysEl: null,
    suggestEl: null,
    inputEl: null,
    statusEl: null,
    panelEls: {},
    whaleStyle: loadWhaleStyle(),
    whaleEl: null,
    whaleFrame: -1,
    whaleEpoch: 0,
    whaleBobLevel: 2,
    whaleBobEpoch: 0,
    tabs: loadTabs(),
    tabsEl: null,
    tabsSig: '',
    attachments: [],
    attachmentsEl: null,
    attachmentsSig: '',
    messages: [],
    signature: '',
    localRows: [],
    localSeq: 0,
    renderNodes: new Map(),
    title: '',
    sessionId: '',
    cwd: '~/chat.deepseek.com/new',
    think: null,
    search: null,
    busy: false,
    busySince: 0,
    progressEl: null,
    progressCell: null,
    progressTimer: 0,
    progressHadFocus: false,
    startedAt: Date.now(),
    sending: false,
    follow: true,
    firstRender: true,
    suppressScroll: false,
    overlay: null,
    picker: null,
    suggestions: [],
    chromaticLayer: null,
    tabSwitchRequested: false,
    tabTransitionPending: null,
    tabTransitionTimer: 0,
    lastNativeChangeAt: Date.now(),
    suggestionIndex: 0,
    syncTimer: 0,
    observer: null,
    refreshTimer: 0,
    url: location.href,
    model: 'DeepSeek'
  };

  // ── Native DeepSeek adapter ─────────────────────────────────────────
  function isShown(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest && el.closest(`#${HOST_ID}`)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function txtOf(el) {
    return norm(el && (el.innerText || el.textContent || '')).replace(/\s+/g, ' ').trim();
  }

  function deepseekToggles() {
    const toggles = Array.from(document.querySelectorAll('.ds-toggle-button')).filter(isShown);
    const think = toggles.find((el) => /深度思考|DeepThink|Deep Think/i.test(txtOf(el))) || null;
    const search = toggles.find((el) => /智能搜索|联网搜索|Search/i.test(txtOf(el))) || null;
    return {
      think,
      search,
      thinkOn: !!(think && think.classList.contains('ds-toggle-button--selected')),
      searchOn: !!(search && search.classList.contains('ds-toggle-button--selected'))
    };
  }

  function deepseekPrimaryButton() {
    const buttons = Array.from(
      document.querySelectorAll('[role="button"].ds-button.ds-button--primary.ds-button--circle')
    ).filter(isShown);
    return buttons.length ? buttons[buttons.length - 1] : null;
  }

  // The composer's primary circle is a send arrow while idle and becomes the
  // stop control while an answer is streaming. Detection is icon based because
  // DeepSeek's div-buttons have no accessible labels.
  function isSendIcon(button) {
    if (!button) return false;
    const icon = button.querySelector('.ds-button__icon');
    return /M8\.3125/.test(icon ? icon.innerHTML : '');
  }

  function deepseekBusy() {
    const button = deepseekPrimaryButton();
    if (!button) return false;
    if (button.classList.contains('ds-button--disabled') || button.getAttribute('aria-disabled') === 'true') return false;
    return !isSendIcon(button);
  }

  function sessionIdFromPage() {
    const match = location.pathname.match(/\/a\/chat\/s\/([\w-]+)/);
    if (match) return match[1];
    const preview = window.__HERMES_TUI_PREVIEW__;
    return preview && preview.sessionId ? String(preview.sessionId) : '';
  }

  function nativeTitle() {
    const raw = norm(document.title).trim();
    if (!raw || /^DeepSeek$/i.test(raw) || /探索未至之境/.test(raw)) return '';
    return raw.replace(/\s*-\s*DeepSeek\s*$/i, '').trim();
  }

  function shouldSkipNode(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'TEMPLATE', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'IMG', 'VIDEO', 'AUDIO'].includes(tag)) return true;
    if (el.getAttribute && el.getAttribute('role') === 'button') return true;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
    if (el.classList && (el.classList.contains('sr-only') || el.classList.contains('print:group-data-[print-formatting]/conversation-print:sr-only'))) return true;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
    // `display: contents` elements have no client rects themselves yet their
    // children are visible (some markdown wrappers use display: contents).
    if (style.display !== 'contents' && el.getClientRects().length === 0) return true;
    return false;
  }

  // Convert the rendered assistant DOM into a small Markdown string. The
  // renderer below understands headings, lists, emphasis, links, inline code
  // and fenced code blocks.
  function domToMarkdown(root) {
    const text = (node, inList) => {
      if (!node) return '';
      if (node.nodeType === 3) return norm(node.nodeValue);
      if (node.nodeType !== 1) return '';
      const el = node;
      if (shouldSkipNode(el)) return '';
      const tag = el.tagName;
      if (tag === 'BR') return '\n';
      if (el.matches && el.matches('.katex')) {
        const annotation = el.querySelector('annotation[encoding="application/x-tex"], annotation');
        const tex = annotation ? txtOf(annotation) : '';
        if (tex) {
          const display = !!(el.closest && el.closest('.katex-display'));
          const token = encodeMathToken(tex, display);
          return display ? '\n' + token + '\n\n' : token;
        }
      }
      if (el.matches && el.matches('.md-code-block')) {
        const pre = el.querySelector('pre');
        const code = norm(pre ? (pre.innerText || pre.textContent || '') : (el.innerText || el.textContent || '')).replace(/\n$/, '');
        const label = el.querySelector('.d813de27, .md-code-block-banner span');
        const lang = label ? txtOf(label) : '';
        return '\n```' + lang + '\n' + code + '\n```\n\n';
      }
      if (tag === 'PRE') {
        const code = norm(el.innerText || el.textContent || '').replace(/\n$/, '');
        const codeEl = el.querySelector('code');
        const klass = codeEl ? codeEl.className : el.className;
        const m = String(klass || '').match(/language-([\w+-]+)/);
        const lang = m ? m[1] : (el.getAttribute('data-language') || '');
        return '\n```' + lang + '\n' + code + '\n```\n';
      }
      if (tag === 'CODE' && !el.closest('pre')) return '`' + (el.textContent || '') + '`';
      if (tag === 'STRONG' || tag === 'B') return '**' + textChildren(el, inList) + '**';
      if (tag === 'EM' || tag === 'I') return '*' + textChildren(el, inList) + '*';
      if (tag === 'DEL' || tag === 'S') return '~~' + textChildren(el, inList) + '~~';
      if (tag === 'A') {
        const body = textChildren(el, inList);
        const href = el.getAttribute('href') || '';
        return /^https?:\/\//i.test(href) ? `[${body}](${href})` : body;
      }
      if (/^H[1-6]$/.test(tag)) return '\n' + '#'.repeat(Number(tag[1])) + ' ' + textChildren(el, inList) + '\n\n';
      if (tag === 'P') return textChildren(el, inList) + '\n\n';
      if (tag === 'UL' || tag === 'OL') {
        return '\n' + listMarkdown(el, 0).join('\n') + '\n\n';
      }
      if (tag === 'BLOCKQUOTE') {
        const inner = textChildren(el, inList);
        const lines = inner.split('\n').map((line) => line.replace(/[ \t]+$/g, '')).filter((line) => line.trim());
        if (!lines.length) return '';
        return '\n' + lines.map((line) => '> ' + line.trim()).join('\n') + '\n\n';
      }
      if (tag === 'HR') return '\n---\n\n';
      if (tag === 'TABLE') {
        const rows = Array.from(el.querySelectorAll('tr')).map((tr) => {
          const cells = Array.from(tr.children)
            .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
            .map((cell) => norm(textChildren(cell, false)).replace(/\s+/g, ' ').trim().replace(/\|/g, '¦'));
          return cells;
        }).filter((row) => row.length);
        if (!rows.length) return '';
        const width = Math.max(...rows.map((row) => row.length));
        const normalized = rows.map((row) => {
          const copy = row.slice();
          while (copy.length < width) copy.push('');
          return copy.slice(0, width);
        });
        const first = '| ' + normalized[0].join(' | ') + ' |';
        const sep = '| ' + normalized[0].map(() => '---').join(' | ') + ' |';
        const body = normalized.slice(1).map((row) => '| ' + row.join(' | ') + ' |');
        return '\n' + [first, sep, ...body].join('\n') + '\n\n';
      }
      if (tag === 'LI') return '\n- ' + textChildren(el, inList) + '\n';
      return textChildren(el, inList);
    };
    const listMarkdown = (listEl, depth) => {
      const lines = [];
      const ordered = listEl.tagName === 'OL';
      let index = 0;
      for (const li of Array.from(listEl.children).filter((child) => child.tagName === 'LI')) {
        index++;
        const parts = [];
        for (const child of li.childNodes) {
          if (child.nodeType === 1 && (child.tagName === 'UL' || child.tagName === 'OL')) continue;
          parts.push(text(child, true));
        }
        const own = norm(parts.join('')).replace(/\s+/g, ' ').trim();
        lines.push('  '.repeat(depth) + (ordered ? `${index}.` : '-') + ' ' + own);
        for (const sub of Array.from(li.children).filter((child) => child.tagName === 'UL' || child.tagName === 'OL')) {
          lines.push(...listMarkdown(sub, depth + 1));
        }
      }
      return lines;
    };
    const textChildren = (node, inList) => Array.from(node.childNodes || []).map((child) => text(child, inList)).join('');
    const value = text(root, false);
    return norm(value).replace(/\n{4,}/g, '\n\n\n').replace(/[ \t]+\n/g, '\n').trim();
  }

  const inlineFormat = (raw) => {
    const { text, math } = splitMathTokens(raw);
    let html = esc(text)
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    if (math.length) {
      html = html.replace(/\uE000(\d+)\uE001/g, (match, index) => {
        const item = math[Number(index)];
        return item ? renderMathHtml(item.tex, item.mode === 'D') : '';
      });
    }
    return html;
  };

  function codeBlockHtml(code, lang) {
    const clean = norm(code).replace(/\n$/, '');
    const lines = clean ? clean.split('\n').length : 0;
    return `<div class="ht-code"><div class="ht-code-head"><span>${esc(lang || 'text')}</span><span>${lines} ${lines === 1 ? 'line' : 'lines'}</span></div><pre><code>${esc(clean)}</code></pre></div>`;
  }

  function markdownTextHtml(md) {
    const lines = norm(md).split('\n');
    let html = '';
    let paragraph = [];
    let listItems = [];
    let tableRows = [];
    let quoteLines = [];

    const flushParagraph = () => {
      if (!paragraph.length) return;
      html += `<p>${paragraph.map((line) => inlineFormat(line)).join('<br>')}</p>`;
      paragraph = [];
    };
    const flushList = () => {
      if (!listItems.length) return;
      html += '<div class="ht-list">' + listItems.map((item) =>
        `<div class="ht-list-item" style="--ht-depth:${item.depth}">` +
          `<span class="ht-list-marker">${esc(item.marker)}</span>` +
          `<span class="ht-list-text">${inlineFormat(item.text)}</span>` +
        `</div>`
      ).join('') + '</div>';
      listItems = [];
    };
    const flushTable = () => {
      if (!tableRows.length) return;
      const width = tableRows[0].length;
      const rows = tableRows.map((row) => {
        const copy = row.slice();
        while (copy.length < width) copy.push('');
        return copy.slice(0, width);
      });
      html += '<div class="ht-table-wrap"><table class="ht-table"><thead><tr>' +
        rows[0].map((cell) => `<th>${inlineFormat(cell)}</th>`).join('') +
        '</tr></thead>' +
        (rows.length > 1
          ? '<tbody>' + rows.slice(1).map((row) => '<tr>' + row.map((cell) => `<td>${inlineFormat(cell)}</td>`).join('') + '</tr>').join('') + '</tbody>'
          : '') +
        '</table></div>';
      tableRows = [];
    };
    const flushQuote = () => {
      if (!quoteLines.length) return;
      html += `<blockquote>${quoteLines.map((line) => inlineFormat(line)).join('<br>')}</blockquote>`;
      quoteLines = [];
    };
    const parseTableRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    const isTableLine = (line) => /^\|.*\|$/.test(line.trim());
    const isSeparatorRow = (cells) => cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));

    for (const raw of lines) {
      const trailing = raw.replace(/\s+$/g, '');
      const leading = (trailing.match(/^\s*/) || [''])[0].length;
      const line = trailing.trim();

      if (!line) {
        flushParagraph(); flushList(); flushTable(); flushQuote();
        continue;
      }

      if (isTableLine(line)) {
        flushParagraph(); flushList(); flushQuote();
        const cells = parseTableRow(line);
        if (!isSeparatorRow(cells)) tableRows.push(cells);
        continue;
      }
      if (tableRows.length) flushTable();

      if (/^⟦math:D:[A-Za-z0-9+/=]+⟧$/.test(line)) {
        flushParagraph(); flushList(); flushQuote();
        html += `<div class="ht-math-display">${inlineFormat(line)}</div>`;
        continue;
      }

      if (line.startsWith('> ')) {
        flushParagraph(); flushList();
        quoteLines.push(line.slice(2));
        continue;
      }
      if (quoteLines.length) flushQuote();

      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        flushParagraph(); flushList();
        const level = Math.min(6, heading[1].length);
        html += `<h${level}>${inlineFormat(heading[2])}</h${level}>`;
        continue;
      }

      const bullet = line.match(/^[-*•]\s+(.*)$/);
      const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
      if (bullet || numbered) {
        flushParagraph();
        const depth = Math.min(6, Math.floor(leading / 2));
        let text = bullet ? bullet[1] : numbered[2];
        let marker = numbered ? `${numbered[1]}.` : '•';
        const task = text.match(/^([☑☐□✓✔])\s*(.*)$/);
        if (task) {
          marker = task[1];
          text = task[2];
        }
        listItems.push({ depth, marker, text });
        continue;
      }
      if (listItems.length) flushList();

      if (/^---+$/.test(line)) {
        flushParagraph();
        html += '<hr>';
        continue;
      }
      paragraph.push(line);
    }
    flushParagraph(); flushList(); flushTable(); flushQuote();
    return html;
  }

  function renderMarkdown(md) {
    const value = norm(md);
    if (!value) return '';
    const chunks = value.split('```');
    let html = '';
    for (let i = 0; i < chunks.length; i++) {
      if (i % 2 === 0) {
        html += markdownTextHtml(chunks[i]);
      } else {
        const raw = chunks[i];
        const nl = raw.indexOf('\n');
        const lang = (nl >= 0 ? raw.slice(0, nl) : '').trim();
        const code = nl >= 0 ? raw.slice(nl + 1) : raw;
        html += codeBlockHtml(code, lang);
      }
    }
    return html;
  }

  function nativeBusy() {
    return deepseekBusy();
  }

  function collectNativeMessages() {
    const out = [];
    const nodes = Array.from(document.querySelectorAll('.ds-message')).filter(isShown);
    for (const node of nodes) {
      const assistant = node.querySelector('.ds-markdown.ds-assistant-message-main-content') || node.querySelector('.ds-markdown');
      if (assistant) {
        let md = domToMarkdown(assistant);
        if (!md) md = norm(assistant.innerText || assistant.textContent || '').trim();
        const thinkEl = node.querySelector('.ds-think-content');
        let thinking = '';
        if (thinkEl) {
          thinking = domToMarkdown(thinkEl);
          if (!thinking) thinking = norm(thinkEl.innerText || thinkEl.textContent || '').trim();
        }
        if (md.trim() || thinking.trim()) out.push({ role: 'assistant', content: md, plain: md, thinking });
        continue;
      }
      const user = node.querySelector('.fbb737a4');
      const userAttachments = [];
      for (const container of node.querySelectorAll('.eafda4ae')) {
        const lines = norm(container.innerText || container.textContent || '').split('\n').map((line) => line.trim()).filter(Boolean);
        for (let i = 0; i < lines.length; i += 2) {
          if (lines[i]) userAttachments.push({ name: lines[i], meta: lines[i + 1] || '' });
        }
      }
      const plain = user ? norm(user.innerText || user.textContent || '').trim() : '';
      const contentLines = [];
      for (const item of userAttachments) {
        contentLines.push(`◇ file: ${item.name}${item.meta ? ` [${item.meta}]` : ''}`);
      }
      if (plain) contentLines.push(plain);
      if (contentLines.length) out.push({ role: 'user', content: contentLines.join('\n'), plain, thinking: '' });
    }
    return out;
  }

  function messageIdentity(message) {
    return JSON.stringify([message.role, message.content, message.thinking || '']);
  }

  // DeepSeek can briefly unmount older rows while scrolling/streaming a long
  // conversation. Keep the already-known prefix instead of deleting those rows
  // from the overlay and breaking the current block targets.
  function mergeNativeMessages(previous, incoming) {
    if (!previous.length || !incoming.length) return incoming;
    if (messageIdentity(previous[0]) === messageIdentity(incoming[0])) return incoming;
    for (let k = 1; k < previous.length; k++) {
      if (messageIdentity(previous[k]) !== messageIdentity(incoming[0])) continue;
      const compareLength = Math.min(incoming.length, previous.length - k - 1);
      let verified = 0;
      for (let j = 0; j < compareLength; j++) {
        if (messageIdentity(previous[k + j]) !== messageIdentity(incoming[j])) break;
        verified++;
      }
      if (compareLength > 0 && verified < compareLength) continue;
      return previous.slice(0, k).concat(incoming);
    }
    return incoming;
  }

  function currentSessionState() {
    const title = nativeTitle();
    let id = sessionIdFromPage();
    if (id && id.length > 8) id = id.slice(0, 8);
    return {
      title,
      sessionId: id || 'new',
      cwd: `~/chat.deepseek.com/${id || 'new'}`
    };
  }

  function nativeSessions() {
    const result = [];
    const seen = new Set();
    for (const a of document.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href') || '';
      if (!/^(\/a\/chat\/s\/|https:\/\/chat\.deepseek\.com\/a\/chat\/s\/)/.test(href)) continue;
      const title = norm(a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim();
      if (!title) continue;
      const absolute = new URL(href, location.href).href;
      if (seen.has(absolute)) continue;
      seen.add(absolute);
      result.push({ href: absolute, title });
    }
    return result;
  }

  function composerCandidates() {
    const textareas = Array.from(document.querySelectorAll('textarea'));
    const editables = Array.from(document.querySelectorAll('[contenteditable="true"]'))
      .filter((el) => !(el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'));
    return textareas.concat(editables).sort((a, b) => Number(isShown(b)) - Number(isShown(a)));
  }

  function findComposer() {
    return composerCandidates()[0] || null;
  }

  function composerArea() {
    const ta = findComposer();
    if (!ta) return null;
    let node = ta.parentElement;
    let fallback = null;
    while (node && node !== document.body) {
      const hasControls = node.querySelector && node.querySelector('.ds-toggle-button') && node.querySelector('[role="button"].ds-button.ds-button--primary.ds-button--circle');
      if (hasControls) {
        if (node.querySelector('.ds-animated-size-item')) return node;
        if (!fallback) fallback = node;
      }
      node = node.parentElement;
    }
    return fallback;
  }

  function pendingAttachments() {
    const area = composerArea();
    if (!area) return [];
    return Array.from(area.querySelectorAll('.ds-animated-size-item'))
      .filter(isShown)
      .map((el) => {
        const raw = norm(el.innerText || el.textContent || '').trim();
        const lines = raw ? raw.split('\n').map((line) => line.trim()).filter(Boolean) : [];
        return { name: lines[0] || 'attached file', meta: lines.slice(1).join(' ') };
      })
      .filter((item) => item.name);
  }

  function openAttachPicker() {
    if (window.__HERMES_TUI_PREVIEW__) {
      addLocal('file picker is not simulated in the preview', 'warn');
      return;
    }
    const input = document.querySelector('input[type="file"]');
    if (!input) {
      addLocal('native file input not found', 'error');
      return;
    }
    try {
      input.click();
    } catch (err) {
      addLocal('could not open the native file picker', 'error');
    }
  }

  function detachAllFiles() {
    const area = composerArea();
    if (!area) {
      addLocal('no composer attachments to clear', 'warn');
      return;
    }
    const items = Array.from(area.querySelectorAll('.ds-animated-size-item')).filter(isShown);
    if (!items.length) {
      addLocal('no files are attached', 'warn');
      return;
    }
    let clicked = 0;
    for (const item of items) {
      const buttons = Array.from(item.querySelectorAll('[tabindex="0"], [role="button"], button'))
        .filter((el) => el !== item && !(el.innerText || '').trim());
      const remove = buttons.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.width < 30 && rect.height < 30;
      });
      if (remove) {
        remove.click();
        clicked++;
      }
    }
    window.setTimeout(() => refresh(true), 350);
    if (!clicked) addLocal('native file remove control not found', 'warn');
  }

  function renderAttachments() {
    if (!state.attachmentsEl) return;
    const signature = JSON.stringify(state.attachments.map((item) => [item.name, item.meta]));
    if (signature === state.attachmentsSig) return;
    state.attachmentsSig = signature;
    if (!state.attachments.length) {
      state.attachmentsEl.hidden = true;
      state.attachmentsEl.innerHTML = '';
      return;
    }
    state.attachmentsEl.hidden = false;
    state.attachmentsEl.innerHTML = state.attachments.map((item) =>
      `<span class="ht-attach"><span class="diamond">◇</span> file: <span class="name">${esc(item.name)}</span>` +
      (item.meta ? ` <span class="meta">[${esc(item.meta)}]</span>` : '') +
      `</span>`
    ).join('');
  }

  async function sendAttachmentsOnly() {
    const pm = findComposer();
    if (!pm) {
      addLocal('not sent: native DeepSeek composer not found', 'error');
      return false;
    }
    if (!pendingAttachments().length) {
      addLocal('not sent: no files are attached', 'warn');
      return false;
    }
    const button = findSendButton();
    if (!button) {
      addLocal('send is not available with these attachments', 'error');
      return false;
    }
    button.click();
    window.setTimeout(() => {
      if (!document.contains(pm)) return;
      if (pendingAttachments().length && !findStopButton()) {
        const retry = findSendButton();
        if (retry) retry.click();
        else addLocal('send not confirmed by DeepSeek', 'warn');
      }
    }, 1700);
    return true;
  }

  function findSendButton() {
    const button = deepseekPrimaryButton();
    if (!button) return null;
    if (button.classList.contains('ds-button--disabled') || button.getAttribute('aria-disabled') === 'true') return null;
    return isSendIcon(button) ? button : null;
  }

  function findStopButton() {
    return deepseekBusy() ? deepseekPrimaryButton() : null;
  }

  function injectInto(el, text) {
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.focus();
      el.select();
      let ok = false;
      try { ok = document.execCommand('insertText', false, text); } catch (_) {}
      if (!ok || el.value !== text) {
        const proto = el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) desc.set.call(el, text); else el.value = text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return el.value === text;
    }
    el.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (_) {}
    if (!ok) return false;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return !el.textContent || squash(el.textContent).includes(squash(text));
  }

  async function waitForSendButton() {
    const start = Date.now();
    for (;;) {
      const button = findSendButton();
      if (button) return button;
      if (Date.now() - start > 5000) return null;
      await wait(30);
    }
  }

  function legacyEnter(el) {
    ['keydown', 'keypress', 'keyup'].forEach((type) => {
      el.dispatchEvent(new KeyboardEvent(type, {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
        bubbles: true, cancelable: true, composed: true
      }));
    });
  }

  async function sendToNative(text) {
    const pm = findComposer();
    if (!pm) {
      addLocal('not sent: native DeepSeek composer not found', 'error');
      return false;
    }
    if (!injectInto(pm, text)) {
      addLocal('not sent: the native composer rejected the text', 'error');
      return false;
    }
    const button = await waitForSendButton(pm);
    if (button) button.click();
    else legacyEnter(pm);

    const sent = button ? 'button' : 'enter';
    setImmediateCheck(text, pm, sent);
    return true;
  }

  function setImmediateCheck(text, pm, how) {
    setTimeout(() => {
      if (!document.contains(pm)) return;
      const stillHolding = pm.tagName === 'TEXTAREA' || pm.tagName === 'INPUT'
        ? squash(pm.value) === squash(text)
        : squash(pm.textContent).includes(squash(text));
      const stop = findStopButton();
      if (stillHolding && !stop) {
        const button = findSendButton();
        if (button) {
          button.click();
          return;
        }
      }
      if (how === 'button' && stillHolding) addLocal('send not confirmed by DeepSeek', 'warn');
    }, 1700);
  }

  function focusComposer() {
    if (!state.enabled || !state.inputEl) return;
    try { state.inputEl.focus({ preventScroll: true }); } catch (_) { state.inputEl.focus(); }
  }

  // ── Chromatic transcript layer ───────────────────────────────────────
  // Adapted from the local chromatic prototype: the existing DOM keeps the
  // transcript layout, while a Canvas replaces the prompt, prior answer
  // context and the live answer with sparse blocks. The top chrome,
  // substrate panel and footer stay untouched.
  function installChromaticLayer() {
    let palette = [];
    let opacityLevels = [];
    let opacityWeights = [];
    let opacityContrast = CHROMATIC_RENDER_DEFAULTS.opacityContrast;
    let visualEntropy = CHROMATIC_RENDER_DEFAULTS.visualEntropy;
    let opacityLevelsOverride = null;
    let renderOpacityWeights = CHROMATIC_RENDER_DEFAULTS.opacityWeights;
    let renderOpacityContrast = CHROMATIC_RENDER_DEFAULTS.opacityContrast;
    let renderVisualEntropy = CHROMATIC_RENDER_DEFAULTS.visualEntropy;
    let activePaletteId = CHROMATIC_DEFAULT_PALETTE;
    let revealRate = CHROMATIC_REVEAL_RATE;
    let contextRate = CHROMATIC_CONTEXT_RATE;
    let restoreRate = CHROMATIC_RESTORE_RATE;
    let visibleOpacityCounts = [];
    let visibleOpacityTotal = 0;
    function sanitizeLevels(levels) {
      const source = Array.isArray(levels) && levels.length ? levels : CHROMATIC_RENDER_DEFAULTS.opacityLevels;
      return source.map((value) => {
        const number = Number(value);
        return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : 0;
      });
    }
    function normalizeWeights(weights, count) {
      const source = Array.isArray(weights) && weights.length === count ? weights : Array(count).fill(1);
      const values = source.map((value) => {
        const number = Number(value);
        return Number.isFinite(number) && number > 0 ? number : 0;
      });
      const total = values.reduce((sum, value) => sum + value, 0);
      return total > 0 ? values.map((value) => value / total) : Array(count).fill(1 / count);
    }
    function applyPalette(id) {
      const entry = CHROMATIC_PALETTES.find((item) => item.id === id) ||
        CHROMATIC_PALETTES.find((item) => item.id === CHROMATIC_DEFAULT_PALETTE);
      palette = entry.palette;
      const levels = opacityLevelsOverride || entry.opacityLevels || CHROMATIC_RENDER_DEFAULTS.opacityLevels;
      opacityLevels = sanitizeLevels(levels);
      opacityWeights = normalizeWeights(renderOpacityWeights, opacityLevels.length);
      opacityContrast = renderOpacityContrast;
      visualEntropy = renderVisualEntropy;
      activePaletteId = entry.id;
      visibleOpacityCounts = Array(opacityLevels.length).fill(0);
      visibleOpacityTotal = 0;
      return activePaletteId;
    }
    applyPalette(state.chromaticPalette);
    const excluded = 'button, input, textarea, select, option, script, style, svg, canvas, .ht-glyph, .katex, [contenteditable]:not([contenteditable="false"]), [aria-hidden="true"]';
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    const root = state.messagesEl;
    const canvas = document.createElement('canvas');
    canvas.className = 'ht-chromatic-overlay';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.display = 'none';
    const style = document.createElement('style');
    style.id = 'hermes-tui-chromatic-style';
    style.textContent = `
      .ht-chromatic-overlay { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 2; }
      .ht-tabs, .ht-footer, .ht-chrome { position: relative; z-index: 3; }
      .chromatic-active, .chromatic-active * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; user-select: none !important; -webkit-user-select: none !important; }
      .chromatic-active code { background: transparent !important; }
      .chromatic-active .ht-think > summary::before { -webkit-text-fill-color: var(--accent) !important; }
      .chromatic-active .ht-glyph { -webkit-text-fill-color: currentColor !important; }
      .chromatic-active .katex * { visibility: hidden !important; }
      .chromatic-clipped { overflow: hidden !important; }
    `;
    state.shadow.appendChild(style);
    state.app.appendChild(canvas);
    const stream = state.app.querySelector('.ht-stream');
    const ctx = canvas.getContext('2d');
    let enabled = false;
    let holdAll = false;
    let busy = false;
    let session = null;
    let holdCache = null;
    let raf = 0;
    let cacheDirty = true;
    let lastDomChangeAt = 0;
    let drawn = 0;
    let katexBoxes = 0;
    const observed = new WeakSet();

    function hash(value) {
      let h = 2166136261;
      for (const ch of value) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
      return h >>> 0;
    }
    function random(seed) {
      seed ^= seed >>> 16;
      seed = Math.imul(seed, 0x7feb352d);
      seed ^= seed >>> 15;
      seed = Math.imul(seed, 0x846ca68b);
      return (seed ^ seed >>> 16) >>> 0;
    }
    function effectiveOpacity(level) {
      const base = Math.max(0, Math.min(1, Number(level) || 0));
      return opacityContrast === 1 ? base : Math.pow(base, opacityContrast);
    }
    function opacityFor(item) {
      const unit = random((item.seed >>> 0) ^ CHROMATIC_OPACITY_SALT) / 4294967296;
      let index = opacityWeights.length - 1;
      let cumulative = 0;
      for (let i = 0; i < opacityWeights.length; i++) {
        cumulative += opacityWeights[i];
        if (unit < cumulative) { index = i; break; }
      }
      const configured = opacityLevels[index] ?? opacityLevels[opacityLevels.length - 1] ?? 1;
      return { index, configured, alpha: effectiveOpacity(configured) };
    }
    function colorFor(item) {
      const count = palette.length || 1;
      const unit = random((item.seed >>> 0) ^ CHROMATIC_COLOR_SALT) / 4294967296;
      const randomIndex = Math.min(count - 1, Math.floor(unit * count));
      const entropy = Math.max(0, Math.min(1, visualEntropy));
      if (entropy >= 1) return palette[randomIndex];
      const cycleIndex = item.seq % count;
      if (entropy <= 0) return palette[cycleIndex];
      const mode = random((item.seed >>> 0) ^ CHROMATIC_ENTROPY_SALT) / 4294967296;
      return palette[mode < entropy ? randomIndex : cycleIndex];
    }
    function makeSeed(text, seq) {
      return hash(`${seq}\u0000${text}`);
    }
    function parts(text) {
      if (segmenter) return Array.from(segmenter.segment(text), (x) => ({ text: x.segment, index: x.index }));
      let index = 0;
      return Array.from(text, (ch) => {
        const part = { text: ch, index };
        index += ch.length;
        return part;
      });
    }
    // Clip against ancestor overflow boxes, but not against the target itself
    // (its max-height is the reveal frontier) or the scroll viewport (applied
    // once per frame, after scroll offsets are known).
    function localBounds(el, stopAt) {
      let left = -Infinity, top = -Infinity, right = Infinity, bottom = Infinity;
      let inSummary = false;
      for (let p = el; p && p !== stopAt; p = p.parentElement) {
        if (p.tagName === 'SUMMARY') inSummary = true;
        if (p.tagName === 'DETAILS' && !p.open && !inSummary) return null;
        if (p.hidden) return null;
        const css = getComputedStyle(p);
        if (css.visibility === 'hidden' || css.display === 'none' || +css.opacity === 0) return null;
        const ox = /(hidden|clip|scroll|auto)/.test(css.overflowX);
        const oy = /(hidden|clip|scroll|auto)/.test(css.overflowY);
        if (ox || oy) {
          const r = p.getBoundingClientRect();
          if (ox) { left = Math.max(left, r.left); right = Math.min(right, r.right); }
          if (oy) { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
        }
      }
      return right > left && bottom > top ? { left, top, right, bottom } : null;
    }
    function rectangle(x, y, w, h, color, alpha, dpr) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      // Round shared edges, rather than widths, so touching cells meet on the
      // same device pixel even when character positions are fractional.
      const left = Math.round(x * dpr), top = Math.round(y * dpr);
      const right = Math.round((x + w) * dpr), bottom = Math.round((y + h) * dpr);
      ctx.fillRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
    }
    function drawGlyph(item, rect, dpr) {
      const text = item.text;
      const gridSize = item.gridSize;
      const color = colorFor(item);
      const opacity = opacityFor(item);
      if (visibleOpacityCounts.length !== opacityLevels.length) {
        visibleOpacityCounts = Array(opacityLevels.length).fill(0);
        visibleOpacityTotal = 0;
      }
      visibleOpacityCounts[opacity.index] = (visibleOpacityCounts[opacity.index] || 0) + 1;
      visibleOpacityTotal++;
      if (item.formulaRows > 1) {
        // A multi-row display formula keeps its glyphs visible until each
        // grid cell arrives; paint the page-black cell first so the coloured
        // block replaces that part of the formula rather than tinting it.
        const left = Math.round(rect.left * dpr), top = Math.round(rect.top * dpr);
        const right = Math.round(rect.right * dpr), bottom = Math.round(rect.bottom * dpr);
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000';
        ctx.fillRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
        ctx.restore();
      }
      if (item.fitWidth) {
        rectangle(rect.left, rect.top, rect.width, gridSize, color, opacity.alpha, dpr);
      } else if (item.square || WIDE_GLYPH_RE.test(text) || rect.width >= gridSize * .75) {
        const size = gridSize;
        rectangle(
          rect.left + (rect.width - size) / 2,
          rect.top + (rect.height - size) / 2,
          size,
          size,
          color,
          opacity.alpha,
          dpr
        );
      } else {
        const y = rect.top + (rect.height - gridSize) / 2;
        rectangle(rect.left, y, rect.width, gridSize, color, opacity.alpha, dpr);
      }
      drawn++;
    }
    function katexRect(el) {
      const html = el.querySelector('.katex-html');
      if (!html) return el.getBoundingClientRect();
      const rects = Array.from(html.children)
        .map((child) => child.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0);
      if (!rects.length) return html.getBoundingClientRect();
      const left = Math.min(...rects.map((rect) => rect.left));
      const right = Math.max(...rects.map((rect) => rect.right));
      const top = Math.min(...rects.map((rect) => rect.top));
      const bottom = Math.max(...rects.map((rect) => rect.bottom));
      return { left, right, top, bottom, width: right - left, height: bottom - top };
    }
    function formulaItems(el, rect, clip, gridSize, display, formulaId, seq) {
      const items = [];
      const base = el.textContent.slice(0, 160);
      if (!display) {
        // Cover the full inline formula fragment with equal cells rather than
        // leaving a large blank area around a single centered square.
        const cols = Math.max(1, Math.ceil(rect.width / gridSize));
        const cellWidth = rect.width / cols;
        const y = rect.top + (rect.height - gridSize) / 2;
        for (let col = 0; col < cols; col++) {
          const x = rect.left + col * cellWidth;
          items.push({
            type: 'glyph', text: `math:${formulaId}:${base}:${col}`,
            rect: { left: x, top: y, right: x + cellWidth, bottom: y + gridSize, width: cellWidth, height: gridSize },
            clip, gridSize, fitWidth: true, inlineRow: true, formulaId,
            sortTop: y, sortLeft: x, bottom: y + gridSize, seq: seq + col
          });
        }
        return items;
      }
      const step = gridSize;
      const cols = Math.max(1, Math.floor(rect.width / step));
      const rows = Math.max(1, Math.floor(rect.height / step));
      const totalW = cols * gridSize;
      const totalH = rows * gridSize;
      const startX = rect.left + (rect.width - totalW) / 2;
      const startY = rect.top + (rect.height - totalH) / 2;
      const formulaBounds = { left: startX, top: startY, right: startX + totalW, bottom: startY + totalH, width: totalW, height: totalH };
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = startX + col * step;
          const y = startY + row * step;
          items.push({
            type: 'glyph',
            text: `math:${formulaId}:${base}:${row}:${col}`,
            rect: { left: x, top: y, right: x + gridSize, bottom: y + gridSize, width: gridSize, height: gridSize },
            clip,
            gridSize,
            square: true,
            formulaId,
            formulaBounds,
            formulaRect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
            formulaRows: rows,
            formulaCols: cols,
            formulaRow: row,
            formulaCol: col,
            sortTop: y,
            sortLeft: x,
            bottom: y + gridSize,
            seq: seq + row * cols + col
          });
        }
      }
      return items;
    }
    function listMarker(li) {
      const type = getComputedStyle(li).listStyleType;
      if (type === 'none') return null;
      const symbols = { disc: '•', circle: '◦', square: '▪' };
      if (symbols[type]) return symbols[type];
      if (type === 'decimal' || type === 'decimal-leading-zero') {
        const list = li.parentElement;
        const siblings = Array.from(list.children).filter((el) => el.tagName === 'LI');
        const start = list.hasAttribute('start') ? Number(list.getAttribute('start')) : (list.reversed ? siblings.length : 1);
        const number = li.hasAttribute('value') ? Number(li.getAttribute('value')) : start + siblings.indexOf(li) * (list.reversed ? -1 : 1);
        return type === 'decimal-leading-zero' ? String(number).padStart(2, '0') + '.' : String(number) + '.';
      }
      return null;
    }
    function markerItem(li, range, stopAt) {
      const text = listMarker(li), clip = localBounds(li, stopAt);
      if (!text || !clip) return null;
      const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          return node.nodeValue && node.nodeValue.trim() && node.parentElement &&
            node.parentElement.closest('li') === li && !node.parentElement.closest(excluded)
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      const first = walker.nextNode();
      if (!first) return null;
      const part = parts(first.nodeValue).find((value) => !/^\s+$/u.test(value.text));
      if (!part) return null;
      range.setStart(first, part.index);
      range.setEnd(first, part.index + part.text.length);
      const firstRect = range.getClientRects()[0];
      if (!firstRect) return null;
      const gridSize = parseFloat(getComputedStyle(li).fontSize) || 16;
      const width = gridSize / 2;
      const left = firstRect.left - gridSize * 1.05;
      return { text, gridSize, clip, rect: { left, right: left + width, width, top: firstRect.top, bottom: firstRect.bottom, height: firstRect.height } };
    }
    function shiftRect(rect, dx, dy) {
      return { left: rect.left + dx, right: rect.right + dx, top: rect.top + dy, bottom: rect.bottom + dy, width: rect.width, height: rect.height };
    }
    function intersectRect(a, b) {
      return { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) };
    }
    function rectHasArea(rect) {
      return rect.right > rect.left && rect.bottom > rect.top;
    }
    function drawGlyphItems(items, dpr, dx, dy, viewport, formulaIds) {
      for (const item of items) {
        const rect = shiftRect(item.rect, dx, dy);
        const clip = shiftRect(item.clip, dx, dy);
        const outerClip = intersectRect(clip, viewport);
        const visible = intersectRect(rect, outerClip);
        if (!rectHasArea(visible)) continue;
        ctx.save();
        ctx.beginPath();
        // Clip against the viewport and ancestor containers only. Clipping
        // every individual fractional cell creates antialiased hairlines.
        const left = Math.round(outerClip.left * dpr), top = Math.round(outerClip.top * dpr);
        const right = Math.round(outerClip.right * dpr), bottom = Math.round(outerClip.bottom * dpr);
        ctx.rect(left, top, right - left, bottom - top);
        ctx.clip();
        if (item.formulaBounds) {
          // Round the outer grid only; the individual cells stay square.
          const bounds = shiftRect(item.formulaBounds, dx, dy);
          const x = Math.round(bounds.left * dpr), y = Math.round(bounds.top * dpr);
          const width = Math.round(bounds.right * dpr) - x, height = Math.round(bounds.bottom * dpr) - y;
          ctx.beginPath();
          ctx.roundRect(x, y, width, height, Math.min(2 * dpr, width / 2, height / 2));
          ctx.clip();
        }
        drawGlyph(item, rect, dpr);
        ctx.restore();
        if (item.formulaId !== undefined && !formulaIds.has(item.formulaId)) {
          formulaIds.add(item.formulaId);
          katexBoxes++;
        }
      }
    }
    function collectItems(target) {
      const targetRect = target.getBoundingClientRect();
      const targetFontSize = parseFloat(getComputedStyle(target).fontSize) || 12;
      const items = [];
      const range = document.createRange();
      let seq = 0;

      for (const li of target.querySelectorAll('li')) {
        const marker = markerItem(li, range, target);
        if (!marker) continue;
        items.push({
          type: 'glyph',
          text: marker.text,
          rect: marker.rect,
          clip: marker.clip,
          gridSize: marker.gridSize,
          inlineRow: true,
          sortTop: marker.rect.top,
          sortLeft: marker.rect.left,
          bottom: marker.rect.bottom,
          seq: seq++
        });
      }

      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          return node.nodeValue && node.nodeValue.trim() && node.parentElement && !node.parentElement.closest(excluded)
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        const clip = localBounds(parent, target);
        if (!clip) continue;
        const gridSize = parseFloat(getComputedStyle(parent).fontSize) || 16;
        for (const part of parts(node.nodeValue)) {
          if (/^[\s\u200b\ufeff]+$/u.test(part.text)) continue;
          range.setStart(node, part.index);
          range.setEnd(node, part.index + part.text.length);
          for (const rect of range.getClientRects()) {
            if (rect.width <= 0 || rect.height <= 0) continue;
            items.push({
              type: 'glyph',
              text: part.text,
              rect,
              clip,
              gridSize,
              inlineRow: true,
              sortTop: rect.top,
              sortLeft: rect.left,
              bottom: rect.bottom,
              seq: seq++
            });
          }
        }
      }

      let formulaId = 0;
      for (const el of target.querySelectorAll('.katex')) {
        if (el.parentElement && el.parentElement.closest('.katex')) continue;
        const clip = localBounds(el, target);
        if (!clip) continue;
        const display = !!(el.closest && el.closest('.katex-display'));
        const rects = display ? [katexRect(el)] : Array.from(el.getClientRects());
        for (const rect of rects) {
          if (rect.width <= 0 || rect.height <= 0) continue;
          const formula = formulaItems(el, rect, clip, targetFontSize, display, formulaId, seq);
          items.push(...formula);
          seq += formula.length;
        }
        formulaId++;
      }

      // Inline code, emphasis and KaTeX can report different vertical font
      // boxes on one line. Align their blocks to the median center of ordinary
      // text on that visual row, while retaining the DOM's line breaks.
      const inline = items.filter(item => item.inlineRow).sort((a, b) =>
        (a.rect.top + a.rect.height / 2) - (b.rect.top + b.rect.height / 2));
      const lines = [];
      for (const item of inline) {
        const center = item.rect.top + item.rect.height / 2;
        let line = lines[lines.length - 1];
        if (!line || Math.abs(center - line.reference) > Math.min(item.gridSize, line.size) * .45) {
          line = { reference: center, size: item.gridSize, items: [] };
          lines.push(line);
        }
        line.items.push(item);
      }
      for (const line of lines) {
        const ordinary = line.items.filter(item => item.formulaId === undefined);
        const centers = (ordinary.length ? ordinary : line.items)
          .map(item => item.rect.top + item.rect.height / 2).sort((a, b) => a - b);
        const center = centers[Math.floor(centers.length / 2)];
        for (const item of line.items) {
          const top = center - item.gridSize / 2;
          item.rect = { left: item.rect.left, right: item.rect.right, width: item.rect.width,
            top, bottom: top + item.gridSize, height: item.gridSize };
          item.sortTop = top;
          item.bottom = top + item.gridSize;
        }
      }

      // Give every generated block its own style sequence. Seeding by the
      // glyph text alone makes common characters share one opacity/color and
      // skews the visible distribution toward whatever those glyphs sampled.
      for (const item of items) item.seed = makeSeed(item.text, item.seq);

      // Reading order for the block stream is visual order. This also puts
      // list markers before their text and inline formulas in their line.
      items.sort((a, b) => (a.sortTop - b.sortTop) || (a.sortLeft - b.sortLeft) || (a.seq - b.seq));
      return {
        target,
        targetTop: targetRect.top,
        targetLeft: targetRect.left,
        width: targetRect.width,
        items,
        total: items.length
      };
    }
    function groupLines(items) {
      const sorted = [...items].sort((a, b) => (a.sortTop - b.sortTop) || (a.sortLeft - b.sortLeft));
      const lines = [];
      for (const item of sorted) {
        const center = item.sortTop + (item.bottom - item.sortTop) / 2;
        let line = lines[lines.length - 1];
        if (!line || Math.abs(center - line.center) > Math.min(item.gridSize, line.gridSize) * .45) {
          line = { center, gridSize: item.gridSize, items: [] };
          lines.push(line);
        }
        line.items.push(item);
      }
      for (const line of lines) {
        line.items.sort((a, b) => (a.sortLeft - b.sortLeft) || (a.seq - b.seq));
        line.top = Math.min(...line.items.map((item) => item.sortTop));
        line.bottom = Math.max(...line.items.map((item) => item.bottom));
        line.chars = line.items.length;
      }
      return lines;
    }
    function assignLineSeeds(line, seq) {
      for (const item of line.items) {
        item.seq = seq++;
        item.seed = makeSeed(item.text, item.seq);
      }
      return seq;
    }
    function collectTargetLines(target) {
      const box = collectItems(target);
      const originLeft = box.targetLeft;
      const originTop = box.targetTop;
      const items = box.items.map((item) => {
        const rect = shiftRect(item.rect, -originLeft, -originTop);
        const clip = shiftRect(item.clip, -originLeft, -originTop);
        const next = {
          ...item,
          rect,
          clip,
          sortTop: rect.top,
          sortLeft: rect.left,
          bottom: rect.bottom
        };
        if (item.formulaBounds) {
          next.formulaBounds = shiftRect(item.formulaBounds, -originLeft, -originTop);
          const b = next.formulaBounds;
          next.formulaKey = `${b.left.toFixed(2)}:${b.top.toFixed(2)}:${b.right.toFixed(2)}:${b.bottom.toFixed(2)}`;
        }
        if (item.formulaRect) next.formulaRect = shiftRect(item.formulaRect, -originLeft, -originTop);
        return next;
      });
      const lines = groupLines(items);
      return { lines, width: box.width, height: box.height };
    }
    function restoreTargetStyle(el) {
      if (!el) return;
      el.classList.remove('chromatic-active', 'chromatic-clipped');
      el.style.maxHeight = '';
      el.style.clipPath = '';
    }
    function setCanvasVisible(visible) {
      const display = visible ? 'block' : 'none';
      if (canvas.style.display !== display) canvas.style.display = display;
      if (!visible) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawn = 0;
        katexBoxes = 0;
        visibleOpacityCounts = Array(opacityLevels.length).fill(0);
        visibleOpacityTotal = 0;
      }
    }
    function messageTargetEls() {
      return Array.from(root.querySelectorAll('.ht-msg.user > .ht-body, .ht-msg.assistant > .ht-body'));
    }
    function findLiveTargetElement() {
      const last = state.messages[state.messages.length - 1];
      if (!last || last.role !== 'assistant') return null;
      const bodies = root.querySelectorAll('.ht-msg.assistant > .ht-body');
      return bodies.length ? bodies[bodies.length - 1] : null;
    }
    function createTargetState(el, kind) {
      return {
        el,
        kind,
        lines: [],
        items: [],
        itemCount: 0,
        revealedItems: 0,
        revealClockStart: 0,
        restoreItems: 0,
        nextSeq: 0,
        finalized: kind !== 'live',
        isPrompt: kind === 'context' && !!(el.closest && el.closest('.ht-msg.user')),
        revealOrder: [],
        restoreOrder: [],
        formulaGroups: new Map(),
        formulaAnimations: new Map(),
        tailItems: [],
        width: 0,
        height: 0
      };
    }
    function dropTarget(target) {
      if (!target) return;
      restoreTargetStyle(target.el);
      if (!session) return;
      session.byEl.delete(target.el);
      session.targets = session.targets.filter((item) => item !== target);
      if (session.live === target) session.live = null;
    }
    function rebuildTargetOrders(target) {
      const groups = new Map();
      for (const item of target.items) {
        if (!item.formulaKey || !(item.formulaRows >= 1)) continue;
        let group = groups.get(item.formulaKey);
        if (!group) {
          group = {
            key: item.formulaKey,
            rows: item.formulaRows,
            cols: item.formulaCols,
            rect: item.formulaRect,
            items: []
          };
          groups.set(item.formulaKey, group);
        }
        group.items.push(item);
      }
      const revealOrder = [];
      const restoreOrder = [];
      const emitted = new Set();
      for (const item of target.items) {
        if (item.formulaRows > 1 && item.formulaKey) {
          if (emitted.has(item.formulaKey)) continue;
          emitted.add(item.formulaKey);
          const group = groups.get(item.formulaKey);
          if (!group || !group.items.length) continue;
          const reveal = [...group.items].sort((a, b) =>
            (a.formulaRow + a.formulaCol) - (b.formulaRow + b.formulaCol) ||
            a.formulaRow - b.formulaRow || a.formulaCol - b.formulaCol);
          const restore = [...group.items].sort((a, b) =>
            (b.formulaRow + b.formulaCol) - (a.formulaRow + a.formulaCol) ||
            b.formulaRow - a.formulaRow || b.formulaCol - a.formulaCol);
          group.revealOrder = reveal;
          group.restoreOrder = restore;
          revealOrder.push(...reveal);
          restoreOrder.push(...restore);
        } else {
          revealOrder.push(item);
          restoreOrder.push(item);
        }
      }
      target.revealOrder = revealOrder;
      target.restoreOrder = restoreOrder;
      target.formulaGroups = groups;
      for (let i = 0; i < revealOrder.length; i++) revealOrder[i].revealIndex = i;
      for (let i = 0; i < restoreOrder.length; i++) restoreOrder[i].restoreIndex = i;
      for (const group of groups.values()) {
        group.minReveal = Infinity;
        group.maxReveal = -1;
        group.minRestore = Infinity;
        group.maxRestore = -1;
        for (const item of group.items) {
          group.minReveal = Math.min(group.minReveal, item.revealIndex);
          group.maxReveal = Math.max(group.maxReveal, item.revealIndex);
          group.minRestore = Math.min(group.minRestore, item.restoreIndex);
          group.maxRestore = Math.max(group.maxRestore, item.restoreIndex);
        }
      }
    }

    function deferPartialFormulaLines(lines, startIndex, limit) {
      const groups = new Map();
      for (let index = startIndex; index < limit; index++) {
        const line = lines[index];
        if (!line) continue;
        for (const item of line.items) {
          if (!(item.formulaRows > 1) || !item.formulaKey) continue;
          let group = groups.get(item.formulaKey);
          if (!group) {
            group = {
              first: index,
              count: 0,
              rows: item.formulaRows,
              cols: item.formulaCols
            };
            groups.set(item.formulaKey, group);
          }
          group.count++;
        }
      }
      let next = limit;
      for (const group of groups.values()) {
        if (group.count < group.rows * group.cols) next = Math.min(next, group.first);
      }
      return next;
    }

    function addContextTarget(el) {
      if (!session || session.phase !== 'reveal' || !el || session.byEl.has(el)) return false;
      if (session.live && session.live.el === el) return false;
      const captured = collectTargetLines(el);
      if (!captured.lines.length) return false;
      let seq = 0;
      for (const line of captured.lines) seq = assignLineSeeds(line, seq);
      const target = createTargetState(el, 'context');
      target.lines = captured.lines;
      target.items = captured.lines.flatMap((line) => line.items);
      target.itemCount = seq;
      target.nextSeq = seq;
      target.width = captured.width;
      target.height = captured.height;
      target.finalized = true;
      target.revealClockStart = performance.now();
      el.classList.remove('chromatic-active', 'chromatic-clipped');
      el.style.maxHeight = '';
      el.style.clipPath = '';
      rebuildTargetOrders(target);
      session.targets.push(target);
      session.byEl.set(el, target);
      return true;
    }
    function addLiveTarget(el) {
      if (!enabled || !session || session.phase !== 'reveal' || !el) return false;
      const prior = session.byEl.get(el);
      if (prior) dropTarget(prior);
      const target = createTargetState(el, 'live');
      target.finalized = false;
      el.classList.remove('chromatic-active', 'chromatic-clipped');
      el.classList.add('chromatic-active');
      el.style.maxHeight = '';
      el.style.clipPath = '';
      session.live = target;
      session.targets.push(target);
      session.byEl.set(el, target);
      return true;
    }
    function syncSessionTargets() {
      if (!session || session.phase !== 'reveal') return false;
      let changed = false;
      const liveEl = findLiveTargetElement();
      if (liveEl) {
        if (session.live && session.live.el !== liveEl) dropTarget(session.live);
        if (!session.live || session.live.el !== liveEl) changed = addLiveTarget(liveEl) || changed;
      }
      for (const el of messageTargetEls()) {
        if (session.live && el === session.live.el) continue;
        if (session.byEl.has(el)) continue;
        changed = addContextTarget(el) || changed;
      }
      for (const target of [...session.targets]) {
        if (!target.el.isConnected) dropTarget(target);
      }
      return changed;
    }
    function refreshLiveTargetLines(forceAll) {
      const target = session && session.live;
      if (!target || target.finalized) return false;
      const captured = collectTargetLines(target.el);
      target.width = captured.width;
      target.height = captured.height;
      if (!captured.lines.length) {
        target.tailItems = [];
        if (forceAll) target.finalized = true;
        return false;
      }
      let complete = forceAll ? captured.lines.length : Math.max(0, captured.lines.length - 1);
      if (!forceAll && captured.lines.length) {
        const formulaGroups = new Map();
        for (const line of captured.lines) {
          for (const item of line.items) {
            if (!(item.formulaRows > 1) || !item.formulaKey) continue;
            let group = formulaGroups.get(item.formulaKey);
            if (!group) {
              group = { count: 0, rows: item.formulaRows, cols: item.formulaCols };
              formulaGroups.set(item.formulaKey, group);
            }
            group.count++;
          }
        }
        const lastLine = captured.lines[captured.lines.length - 1];
        const lastLineClosesFormula = lastLine && lastLine.items.some((item) => {
          if (!(item.formulaRows > 1) || !item.formulaKey) return false;
          const group = formulaGroups.get(item.formulaKey);
          return group && group.count === group.rows * group.cols;
        });
        if (lastLineClosesFormula) complete = captured.lines.length;
      }
      if (!forceAll) complete = deferPartialFormulaLines(captured.lines, target.lines.length, complete);
      let added = 0;
      for (let i = target.lines.length; i < complete; i++) {
        const line = captured.lines[i];
        if (!line) break;
        target.nextSeq = assignLineSeeds(line, target.nextSeq);
        target.lines.push(line);
        target.items.push(...line.items);
        added++;
      }
      target.itemCount = target.nextSeq;
      if (added) rebuildTargetOrders(target);
      if (forceAll) {
        target.tailItems = [];
      } else {
        const tail = [];
        let tailSeq = target.nextSeq;
        const tailLines = captured.lines.slice(target.lines.length);
        for (const line of tailLines) {
          for (const item of line.items) {
            item.seq = tailSeq;
            item.seed = makeSeed(item.text, tailSeq);
            tailSeq++;
            if (item.formulaRows > 1) continue;
            tail.push(item);
          }
        }
        target.tailItems = tail;
      }
      for (const group of target.formulaGroups.values()) {
        if (!(group.rows > 1) || target.formulaAnimations.has(group.key)) continue;
        target.formulaAnimations.set(group.key, { startedAt: performance.now(), revealed: 0 });
      }
      if (added && !target.revealClockStart) target.revealClockStart = performance.now();
      if (forceAll) target.finalized = true;
      return added > 0;
    }
    function targetRate(target) {
      if (target.kind === 'live') return revealRate;
      if (target.isPrompt && target.itemCount > 0) {
        return Math.min(contextRate, target.itemCount / (CHROMATIC_PROMPT_MIN_MS / 1000));
      }
      return contextRate;
    }
    function updateDirectLive(target, now) {
      let complete = true;
      for (const group of target.formulaGroups.values()) {
        if (!(group.rows > 1)) continue;
        let state = target.formulaAnimations.get(group.key);
        if (!state) {
          state = { startedAt: now, revealed: 0 };
          target.formulaAnimations.set(group.key, state);
        }
        if (!state.startedAt) state.startedAt = now;
        const total = group.revealOrder ? group.revealOrder.length : group.items.length;
        const reach = Math.min(total, Math.floor(((now - state.startedAt) / 1000) * revealRate + 1e-6));
        state.revealed = Math.max(state.revealed, reach);
        if (state.revealed < total) complete = false;
      }
      return complete;
    }
    function directLiveItems(target) {
      const visible = new Set();
      for (const group of target.formulaGroups.values()) {
        if (!(group.rows > 1)) continue;
        const reveal = group.revealOrder || group.items;
        const state = target.formulaAnimations.get(group.key);
        const count = state ? Math.min(state.revealed, reveal.length) : 0;
        for (let i = 0; i < count; i++) visible.add(reveal[i]);
      }
      const items = [];
      for (const item of target.revealOrder) {
        if (item.formulaRows > 1 && !visible.has(item)) continue;
        items.push(item);
      }
      if (target.tailItems && target.tailItems.length) items.push(...target.tailItems);
      return items;
    }
    function updateTargetReveal(target, now) {
      if (!target.itemCount) return;
      if (!target.revealClockStart) target.revealClockStart = now;
      const elapsed = Math.max(0, now - target.revealClockStart);
      const allowed = Math.min(target.itemCount, Math.floor((elapsed / 1000) * targetRate(target) + 1e-6));
      target.revealedItems = Math.max(target.revealedItems, allowed);
    }
    function clearLiveHeight(el) {
      if (!el) return;
      el.classList.remove('chromatic-clipped');
      el.style.maxHeight = '';
    }
    function formulaGroupFor(target, item) {
      if (!item || !(item.formulaRows > 1) || !item.formulaKey) return null;
      return target.formulaGroups.get(item.formulaKey) || null;
    }
    function restoreClipPath(target, count) {
      if (count >= target.itemCount) return '';
      if (count <= 0) return 'polygon(0px 0px, 0px 0px, 0px 0px)';
      const restored = target.restoreOrder[count - 1];
      const restoredGroup = formulaGroupFor(target, restored);
      if (restoredGroup && restoredGroup.rect) {
        const box = target.el.getBoundingClientRect();
        const bottom = Math.max(0, Math.min(box.height, restoredGroup.rect.bottom));
        return `polygon(0px 0px, ${box.width}px 0px, ${box.width}px ${bottom}px, 0px ${bottom}px)`;
      }
      const width = target.el.getBoundingClientRect().width;
      let consumed = 0;
      let current = null;
      let boundary = width;
      for (const line of target.lines) {
        if (consumed + line.items.length >= count) {
          const within = count - consumed;
          current = line;
          boundary = within >= line.items.length ? width : line.items[within - 1].rect.right;
          break;
        }
        consumed += line.items.length;
      }
      if (!current) return '';
      const top = current.top;
      const bottom = current.bottom;
      if (!(top > 0.01)) {
        return `polygon(0px 0px, ${boundary}px 0px, ${boundary}px ${bottom}px, 0px ${bottom}px)`;
      }
      return `polygon(0px 0px, ${width}px 0px, ${width}px ${top}px, ${boundary}px ${top}px, ${boundary}px ${bottom}px, 0px ${bottom}px)`;
    }
    function convertedClipPath(target, count) {
      if (count <= 0) return '';
      const atEnd = count >= target.itemCount;
      if (atEnd && (target.kind !== 'live' || target.finalized)) return 'polygon(0px 0px, 0px 0px, 0px 0px)';
      if (atEnd && !target.itemCount) return '';
      const revealed = target.revealOrder[count - 1];
      const revealedGroup = formulaGroupFor(target, revealed);
      if (revealedGroup && revealedGroup.rect && revealedGroup.maxReveal >= count - 1 && count - 1 < revealedGroup.maxReveal) {
        const box = target.el.getBoundingClientRect();
        const top = Math.max(0, Math.min(box.height, revealedGroup.rect.top));
        return `polygon(0px ${top}px, ${box.width}px ${top}px, ${box.width}px ${box.height}px, 0px ${box.height}px)`;
      }
      let consumed = 0;
      let current = null;
      for (const line of target.lines) {
        if (count <= consumed + line.items.length) {
          current = line;
          break;
        }
        consumed += line.items.length;
      }
      if (!current) return '';
      const boundary = target.items[count - 1].rect.right;
      const rect = target.el.getBoundingClientRect();
      if (!(rect.width > 0) || !(rect.height > 0)) return '';
      return `polygon(${boundary}px ${current.top}px, ${rect.width}px ${current.top}px, ${rect.width}px ${rect.height}px, 0px ${rect.height}px, 0px ${current.bottom}px, ${boundary}px ${current.bottom}px)`;
    }
    function beginRestore(now) {
      if (!session || session.phase !== 'reveal') return;
      session.phase = 'restore';
      session.restoreStartAt = now;
      session.readyAt = 0;
      for (const target of session.targets) {
        if (target.kind === 'live') clearLiveHeight(target.el);
        target.restoreItems = 0;
        target.el.style.clipPath = restoreClipPath(target, 0);
        target.el.classList.remove('chromatic-active');
      }
    }
    function updateRestore(now) {
      const allowed = Math.max(0, Math.floor(((now - session.restoreStartAt) / 1000) * restoreRate + 1e-6));
      let done = true;
      for (const target of session.targets) {
        target.restoreItems = Math.min(target.itemCount, allowed);
        const path = restoreClipPath(target, target.restoreItems);
        if (target.el.style.clipPath !== path) target.el.style.clipPath = path;
        if (target.restoreItems < target.itemCount) done = false;
      }
      return done;
    }
    function createSession(debug) {
      return {
        debug: !!debug,
        phase: 'reveal',
        targets: [],
        byEl: new Map(),
        live: null,
        generationDone: !!debug,
        liveFinalized: !!debug,
        readyAt: 0,
        restoreStartAt: 0
      };
    }
    function endSession() {
      if (!session) return;
      for (const target of session.targets) restoreTargetStyle(target.el);
      session = null;
      if (!holdAll) setCanvasVisible(false);
      cacheDirty = true;
    }
    function startGenerationSession() {
      if (!enabled || holdAll) return;
      if (session) endSession();
      root.classList.remove('chromatic-active');
      session = createSession(false);
      syncSessionTargets();
      cacheDirty = true;
      schedule();
    }
    function startTabTransition() {
      if (!enabled || busy || holdAll || !state.blocks) return false;
      if (session) endSession();
      root.classList.remove('chromatic-active');
      session = createSession(false);
      syncSessionTargets();
      if (session.live) refreshLiveTargetLines(true);
      for (const target of [...session.targets]) {
        if (!target.itemCount) dropTarget(target);
      }
      if (!session.targets.length) {
        endSession();
        return false;
      }
      session.generationDone = true;
      session.liveFinalized = true;
      session.phase = 'restore';
      session.restoreStartAt = performance.now() + CHROMATIC_TAB_HOLD_MS;
      for (const target of session.targets) {
        target.revealedItems = target.itemCount;
        target.restoreItems = 0;
        target.el.classList.remove('chromatic-active', 'chromatic-clipped');
        target.el.style.clipPath = restoreClipPath(target, 0);
      }
      cacheDirty = false;
      schedule();
      return true;
    }
    function startReplay() {
      if (!enabled || busy || holdAll) return false;
      if (session) endSession();
      session = createSession(true);
      root.classList.remove('chromatic-active');
      syncSessionTargets();
      if (!session.live) {
        endSession();
        return false;
      }
      refreshLiveTargetLines(true);
      if (!session.live || !session.live.itemCount) {
        endSession();
        return false;
      }
      session.liveFinalized = true;
      cacheDirty = false;
      schedule();
      return true;
    }
    function stopReplay() {
      if (!session || !session.debug) return false;
      endSession();
      return true;
    }
    function setBusy(value) {
      const next = !!value;
      if (next === busy) return;
      busy = next;
      if (!enabled) return;
      if (busy) {
        if (!holdAll) startGenerationSession();
      } else if (session && session.phase === 'reveal' && !session.debug) {
        session.generationDone = true;
        lastDomChangeAt = performance.now();
        cacheDirty = true;
        schedule();
      }
    }
    function drawEntries(entries) {
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const w = Math.ceil(innerWidth * dpr), h = Math.ceil(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawn = 0;
      katexBoxes = 0;
      visibleOpacityCounts = Array(opacityLevels.length).fill(0);
      visibleOpacityTotal = 0;
      if (!state.scrollEl) {
        setCanvasVisible(false);
        return;
      }
      const scrollRect = state.scrollEl.getBoundingClientRect();
      const viewport = {
        left: Math.max(0, scrollRect.left),
        top: Math.max(0, scrollRect.top),
        right: Math.min(innerWidth, scrollRect.right),
        bottom: Math.min(innerHeight, scrollRect.bottom)
      };
      for (const entry of entries) {
        if (!entry.items.length || !entry.el.isConnected) continue;
        const rect = entry.el.getBoundingClientRect();
        drawGlyphItems(entry.items, dpr, rect.left, rect.top, viewport, new Set());
      }
      if (drawn > 0) setCanvasVisible(true);
      else if (canvas.style.display !== 'none') setCanvasVisible(false);
    }
    function renderHold() {
      if (cacheDirty || !holdCache) {
        const captured = collectTargetLines(root);
        holdCache = { items: captured.lines.flatMap((line) => line.items) };
        cacheDirty = false;
      }
      root.classList.add('chromatic-active');
      drawEntries([{ el: root, items: holdCache.items }]);
    }
    function render() {
      raf = 0;
      if (!enabled) return;
      const now = performance.now();
      if (holdAll) {
        renderHold();
        return;
      }
      if (!session) {
        if (canvas.style.display !== 'none') setCanvasVisible(false);
        return;
      }
      let allRevealed = true;
      if (session.phase === 'reveal') {
        if (cacheDirty) {
          syncSessionTargets();
          refreshLiveTargetLines(false);
          cacheDirty = false;
        }
        if (session.generationDone && !session.liveFinalized) {
          if (now - lastDomChangeAt >= CHROMATIC_FINAL_SETTLE_MS) {
            syncSessionTargets();
            if (session.live) refreshLiveTargetLines(true);
            session.liveFinalized = true;
            cacheDirty = false;
          }
        }
        for (const target of session.targets) {
          if (target.kind === 'live') {
            target.revealedItems = target.itemCount;
            if (!updateDirectLive(target, now)) allRevealed = false;
          } else {
            updateTargetReveal(target, now);
            if (target.revealedItems < target.itemCount) allRevealed = false;
          }
        }
        for (const target of session.targets) {
          if (target.kind === 'live') {
            target.el.classList.add('chromatic-active');
            if (target.el.style.clipPath) target.el.style.clipPath = '';
          } else {
            const clip = convertedClipPath(target, target.revealedItems);
            if (target.el.style.clipPath !== clip) target.el.style.clipPath = clip;
          }
        }
        if (session.liveFinalized && allRevealed) {
          if (!session.readyAt) session.readyAt = now;
          if (now - session.readyAt >= CHROMATIC_DONE_HOLD_MS) beginRestore(now);
        } else {
          session.readyAt = 0;
        }
      }
      if (session.phase === 'restore') {
        if (updateRestore(now)) {
          endSession();
          return;
        }
      }
      const entries = [];
      for (const target of session.targets) {
        if (session.phase === 'reveal') {
          if (target.kind === 'live') {
            const items = directLiveItems(target);
            if (items.length) entries.push({ el: target.el, items });
          } else if (target.revealedItems > 0) {
            entries.push({ el: target.el, items: target.revealOrder.slice(0, target.revealedItems) });
          }
        } else if (target.restoreItems < target.itemCount) {
          entries.push({ el: target.el, items: target.restoreOrder.slice(target.restoreItems) });
        }
      }
      drawEntries(entries);
      let needMore = false;
      if (session.phase === 'reveal') {
        for (const target of session.targets) {
          if (target.revealedItems < target.itemCount) { needMore = true; break; }
        }
        if (!allRevealed) needMore = true;
        if (session.liveFinalized && allRevealed) needMore = true;
        if (session.generationDone && !session.liveFinalized) needMore = true;
      } else if (session.phase === 'restore') {
        needMore = true;
      }
      if (needMore) schedule();
    }
    function schedule() {
      if (enabled && !raf) raf = requestAnimationFrame(render);
    }
    function markDirty() {
      cacheDirty = true;
      lastDomChangeAt = performance.now();
      schedule();
    }
    const observer = new MutationObserver(markDirty);
    // Watch the transcript: message streaming replaces children, while
    // toggling a reasoning block changes an `open` attribute.
    observer.observe(state.scrollEl, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['open']
    });
    const invalidateLayout = () => { cacheDirty = true; schedule(); };
    new ResizeObserver(invalidateLayout).observe(state.scrollEl);
    addEventListener('resize', invalidateLayout, { passive: true });
    // Scroll events are not composed out of the Shadow DOM, so attach to the
    // actual scroller and the overlay root.
    const scrollSchedule = () => { if (holdAll || session) schedule(); };
    state.scrollEl.addEventListener('scroll', scrollSchedule, { passive: true });
    state.app.addEventListener('scroll', scrollSchedule, { passive: true, capture: true });
    if (document.fonts) document.fonts.ready.then(invalidateLayout);
    function setHoldAllMode(value) {
      const next = !!value;
      if (next) {
        if (session) endSession();
        holdAll = true;
        holdCache = null;
        cacheDirty = true;
        schedule();
        return;
      }
      holdAll = false;
      root.classList.remove('chromatic-active');
      holdCache = null;
      cacheDirty = true;
      if (enabled && busy && !session && state.blocks) startGenerationSession();
      schedule();
    }
    function opacityCountsFor(items) {
      const counts = Array(opacityLevels.length).fill(0);
      for (const item of items) {
        const style = opacityFor(item);
        counts[style.index] = (counts[style.index] || 0) + 1;
      }
      return counts;
    }
    function buildHistogram(counts, total) {
      return {
        total,
        levels: opacityLevels.map((level, index) => {
          const count = counts[index] || 0;
          return {
            index,
            opacity: effectiveOpacity(level),
            configuredOpacity: level,
            weight: opacityWeights[index] || 0,
            count,
            ratio: total > 0 ? count / total : 0
          };
        })
      };
    }
    function renderConfigSnapshot() {
      return {
        paletteId: activePaletteId,
        opacityLevels: opacityLevels.slice(),
        opacityWeights: opacityWeights.slice(),
        opacityContrast,
        visualEntropy
      };
    }
    function generatedItems() {
      if (holdAll) return holdCache ? holdCache.items : [];
      if (session) return session.targets.flatMap((target) => target.items);
      return [];
    }
    function histogramSnapshot() {
      const items = generatedItems();
      const generatedCounts = opacityCountsFor(items);
      const visibleCounts = Array(opacityLevels.length).fill(0);
      for (let i = 0; i < visibleCounts.length; i++) visibleCounts[i] = visibleOpacityCounts[i] || 0;
      return {
        paletteId: activePaletteId,
        active: holdAll || !!session,
        config: {
          opacityLevels: opacityLevels.slice(),
          opacityWeights: opacityWeights.slice(),
          opacityContrast,
          visualEntropy
        },
        effectiveOpacityLevels: opacityLevels.map((level) => effectiveOpacity(level)),
        generated: buildHistogram(generatedCounts, items.length),
        visible: buildHistogram(visibleCounts, visibleOpacityTotal)
      };
    }
    function setRenderConfig(next) {
      if (!next || typeof next !== 'object') return renderConfigSnapshot();
      if (Object.prototype.hasOwnProperty.call(next, 'opacityLevels')) {
        if (next.opacityLevels === null) opacityLevelsOverride = null;
        else if (Array.isArray(next.opacityLevels) && next.opacityLevels.length) opacityLevelsOverride = sanitizeLevels(next.opacityLevels);
      }
      if (Object.prototype.hasOwnProperty.call(next, 'opacityWeights')) {
        if (next.opacityWeights === null) renderOpacityWeights = CHROMATIC_RENDER_DEFAULTS.opacityWeights;
        else if (Array.isArray(next.opacityWeights) && next.opacityWeights.length) renderOpacityWeights = next.opacityWeights;
      }
      if (next.opacityContrast != null) {
        const value = Number(next.opacityContrast);
        if (Number.isFinite(value)) renderOpacityContrast = Math.max(0.05, Math.min(4, value));
      }
      if (next.visualEntropy != null) {
        const value = Number(next.visualEntropy);
        if (Number.isFinite(value)) renderVisualEntropy = Math.max(0, Math.min(1, value));
      }
      applyPalette(activePaletteId);
      schedule();
      return renderConfigSnapshot();
    }

    return {
      setEnabled(value) {
        const next = Boolean(value);
        if (!next) {
          enabled = false;
          cancelAnimationFrame(raf);
          raf = 0;
          if (session) endSession();
          root.classList.remove('chromatic-active');
          holdCache = null;
          setCanvasVisible(false);
          cacheDirty = true;
          return;
        }
        enabled = true;
        cacheDirty = true;
        if (busy && !holdAll && !session) startGenerationSession();
        schedule();
      },
      setBusy,
      setHoldAll: setHoldAllMode,
      startTabTransition,
      startReplay,
      stopReplay,
      setRevealRate(value) {
        const rate = Number(value);
        if (!(rate > 0)) return;
        revealRate = Math.max(1, Math.min(2000, rate));
        schedule();
      },
      setChromaticRates(next) {
        if (!next || typeof next !== 'object') return;
        const clamp = (value) => Math.max(1, Math.min(20000, Number(value)));
        if (Number(next.live) > 0) revealRate = clamp(next.live);
        if (Number(next.context) > 0) contextRate = clamp(next.context);
        if (Number(next.restore) > 0) restoreRate = clamp(next.restore);
        schedule();
      },
      get enabled() { return enabled; },
      get glyphs() { return drawn; },
      get katexBoxes() { return katexBoxes; },
      get paletteId() { return activePaletteId; },
      get renderConfig() { return renderConfigSnapshot(); },
      get opacityHistogram() { return histogramSnapshot(); },
      get streaming() { return !!session; },
      get replaying() { return !!(session && session.debug); },
      get phase() { return session ? session.phase : holdAll ? 'hold' : 'idle'; },
      get holdAll() { return holdAll; },
      get revealed() {
        if (session && session.live) return session.live.revealedItems;
        if (holdAll && holdCache) return holdCache.items.length;
        return 0;
      },
      get total() {
        if (session && session.live) return session.live.itemCount;
        if (holdAll && holdCache) return holdCache.items.length;
        return 0;
      },
      get targets() {
        if (!session) return [];
        return session.targets.map((target) => ({
          kind: target.kind,
          prompt: target.isPrompt,
          lines: target.lines.length,
          tail: target.tailItems ? target.tailItems.length : 0,
          total: target.itemCount,
          revealed: target.revealedItems,
          restored: target.restoreItems,
          finalized: target.finalized,
          active: target.el.classList.contains('chromatic-active'),
          clipped: target.el.classList.contains('chromatic-clipped'),
          clipPath: target.el.style.clipPath
        }));
      },
      get rates() { return { live: revealRate, context: contextRate, restore: restoreRate }; },
      get promptMinMs() { return CHROMATIC_PROMPT_MIN_MS; },
      get formulaOrders() {
        if (!session) return [];
        return session.targets.flatMap((target) => [...target.formulaGroups.values()].map((group) => ({
          rows: group.rows,
          cols: group.cols,
          reveal: [...group.items].sort((a, b) => a.revealIndex - b.revealIndex)
            .map((item) => [item.formulaRow, item.formulaCol]),
          restore: [...group.items].sort((a, b) => a.restoreIndex - b.restoreIndex)
            .map((item) => [item.formulaRow, item.formulaCol])
        })));
      },
      get debugItems() {
        const items = session && session.live ? session.live.items : generatedItems();
        return items.map((item) => ({
          text: item.text,
          seq: item.seq,
          seed: item.seed,
          rect: item.rect
        }));
      },
      setPalette(id) {
        applyPalette(id);
        schedule();
      },
      setRenderConfig,
      refresh: schedule
    };
  }

  // ── UI building ──────────────────────────────────────────────────────
  const CSS = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; }
    .ht-app {
      --bg: ${C.bg}; --surface: ${C.surface}; --active: ${C.activeRow}; --selection: ${C.selection};
      --primary: ${C.primary}; --accent: ${C.accent}; --border: ${C.border}; --text: ${C.text};
      --prompt: ${C.prompt}; --label: ${C.label}; --muted: ${C.muted}; --status: ${C.status};
      --good: ${C.statusGood}; --warn: ${C.statusWarn}; --bad: ${C.statusBad}; --critical: ${C.statusCritical};
      --error: ${C.error}; --ok: ${C.ok}; --fade: ${C.listFade}; --blue: ${C.shellDollar};
      /* Terminal metrics:
         - one 12px monospace cell with a 1.4 row height; window size never rescales type
         - horizontal rhythm is measured in character cells, vertical rhythm in rows
         - component tiers follow terminal columns (Hermes Agent TUI-style)
         - a 1440px max column keeps line length and proportions sane on ultra-wide screens
         - height queries compact decorative chrome; JS fits the status rule to the measured width */
      --ui-font: 12px;
      --term-line: 1.4;
      --term-gutter: 2ch;
      --font-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Monaco, Consolas, "Cascadia Mono", "Lucida Console", "Courier New", "Sarasa Mono SC", "Noto Sans Mono CJK SC", "Source Han Mono SC", "NSimSun", "PingFang SC", "Hiragino Sans GB", "STHeiti", "Songti SC", "Microsoft YaHei", "SimSun", "Noto Sans CJK SC", "WenQuanYi Zen Hei Mono", "DejaVu Sans Mono", "HTMonoSymbols", monospace;
      --shell-max: 1440px;
      position: fixed; inset: 0; z-index: 2147483647; pointer-events: auto;
      background: var(--bg); color: var(--text);
      font-family: var(--font-mono);
      font-size: var(--ui-font); line-height: var(--term-line); letter-spacing: 0; text-rendering: geometricPrecision;
      font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; font-kerning: none; font-variant-numeric: tabular-nums;
      display: flex; flex-direction: column; overflow: hidden;
      --glyph-font: var(--font-mono);
    }
    .ht-app button, .ht-app input, .ht-app textarea { font: inherit; }
    .ht-app[hidden] { display: none; }
    .ht-shell { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; width: 100%; max-width: var(--shell-max); margin-inline: auto; }
    .ht-tabs { flex: 0 0 auto; display: flex; align-items: stretch; min-height: 2em; padding: 0.25em var(--term-gutter) 0; background: var(--bg); border-bottom: 1px solid var(--border); overflow-x: auto; overflow-y: hidden; white-space: nowrap; scrollbar-width: none; }
    .ht-tabs::-webkit-scrollbar { display: none; }
    .ht-tab { display: inline-flex; align-items: center; padding: 0.15em 1ch; color: var(--label); border-bottom: 2px solid transparent; cursor: pointer; user-select: none; flex: 0 0 auto; }
    .ht-tab:hover { color: var(--primary); }
    .ht-tab.active { color: var(--label); background: var(--active); border-bottom-color: var(--accent); font-weight: 700; }
    .ht-tab-num { color: var(--muted); margin-right: 1ch; }
    .ht-tab.active .ht-tab-num { color: var(--text); opacity: 0.85; }
    .ht-tab-title { max-width: 25ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-tab-x { margin-left: 1ch; color: var(--muted); }
    .ht-tab-x:hover { color: var(--critical); }
    .ht-tab-add { display: inline-flex; align-items: center; flex: 0 0 auto; padding: 0.15em 1ch; color: var(--accent); cursor: pointer; user-select: none; }
    .ht-tab-add:hover { background: var(--active); }
    .ht-tab-empty { display: inline-flex; align-items: center; padding: 0.15em 1ch; color: var(--muted); flex: 0 0 auto; }
    .ht-chrome { flex: 0 0 auto; position: relative; z-index: 3; padding: 0.75em var(--term-gutter) 0; background: var(--bg); }
    .ht-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 0.25em var(--term-gutter) 0.5em; scrollbar-width: none; -ms-overflow-style: none; overscroll-behavior: contain; overflow-anchor: none; }
    .ht-scroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
    .ht-stream { min-width: 0; width: 100%; }
    .ht-banner { margin: 0 0 0.5em; }
    .ht-logo { margin: 0; white-space: pre; overflow: hidden; font-family: inherit; font-size: 1em; line-height: 1.06; font-weight: 400; }
    .ht-tagline { color: var(--muted); margin: 0.25em 0 0; white-space: pre-wrap; }
    .ht-compact { display: none; font-weight: 700; color: var(--primary); margin-bottom: 0.4em; }
    .ht-compact span { color: var(--muted); font-weight: 400; }
    .ht-panel { --whale-scale: 1; border: 1px solid var(--border); border-radius: 7px; padding: 0.75em var(--term-gutter); margin: 0.5em 0 0.9em; display: grid; grid-template-columns: minmax(0, calc(18.5em * var(--whale-scale))) minmax(0, 1fr); column-gap: 2ch; align-items: start; }
    .ht-hero { min-width: 0; }
    /* Leave room for glyph ink outside line boxes without shifting the label. */
    .ht-whale-frame { height: calc(18.72em * var(--whale-scale, 1) + 4px); margin-block: -2px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .ht-whale-art { flex: none; margin: 0; padding: 0 1em; white-space: pre; font-family: "HTWhaleMono", monospace; font-size: calc(0.78em * var(--whale-scale, 1)); line-height: 1; color: var(--accent); font-weight: 400; font-variant-ligatures: none; }
    .ht-whale-art[data-style="color"], .ht-whale-art[data-style$="-color"] { font-size: calc(0.5505882353em * var(--whale-scale, 1)); }
    .ht-hero-model { width: max-content; max-width: calc(100% + 2ch); margin-top: 0.5em; color: var(--accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-hero-model .muted, .ht-muted { color: var(--muted); }
    .ht-hero-path { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-session { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-info { min-width: 0; overflow: hidden; padding-top: 0.15em; }
    .ht-panel-title { text-align: center; font-weight: 700; color: var(--primary); margin: 0 0 0.5em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-panel-title .muted { color: var(--muted); font-weight: 400; }
    details.ht-acc { margin: 0 0 0.5em; }
    details.ht-acc > summary { list-style: none; display: flex; align-items: baseline; gap: 1ch; cursor: pointer; color: var(--accent); font-weight: 700; outline: none; user-select: none; white-space: nowrap; overflow: hidden; }
    details.ht-acc > summary::-webkit-details-marker { display: none; }
    details.ht-acc > summary::before { content: '▸'; color: var(--accent); font-weight: 400; }
    details.ht-acc[open] > summary::before { content: '▾'; }
    details.ht-acc > summary:focus-visible { outline: 1px solid var(--accent); outline-offset: 2px; }
    .ht-acc-count, .ht-acc-suffix { color: var(--muted); font-weight: 400; }
    .ht-acc-body { padding: 0.15em 0 0; }
    .ht-tool-row { color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-tool-row.wrap { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
    .ht-tool-row .k { color: var(--label); }
    .ht-tool-row .v { color: var(--fade); }
    .ht-panel-summary { margin-top: 0.25em; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-panel-summary .muted { color: var(--muted); }
    .ht-messages { min-width: 0; }
    .ht-msg { display: grid; grid-template-columns: 2ch 1fr; column-gap: 1ch; align-items: start; margin: 0 0 0.75em; }
    .ht-glyph { font-family: var(--glyph-font); font-weight: 700; color: var(--label); user-select: none; white-space: pre; }
    .ht-msg.user .ht-body { color: var(--label); white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-msg.assistant .ht-glyph { color: var(--accent); font-weight: 400; }
    /* Planning frames and timing from benjilx/cli-kit, MIT; see THIRD_PARTY_NOTICES.md. */
    .ht-glyph.ht-planning::before { font-family: 'HTPlanning', sans-serif; content: '⠋'; animation: ht-planning 1s steps(1, end) infinite; }
    @keyframes ht-planning {
      0% { content: '⠋'; } 10% { content: '⠙'; } 20% { content: '⠹'; }
      30% { content: '⠸'; } 40% { content: '⠼'; } 50% { content: '⠴'; }
      60% { content: '⠦'; } 70% { content: '⠧'; } 80% { content: '⠇'; }
      90% { content: '⠏'; }
    }
    @media (prefers-reduced-motion: reduce) { .ht-glyph.ht-planning::before { animation: none; } }
    .ht-msg.assistant .ht-body { color: var(--text); min-width: 0; }
    .ht-msg.system .ht-glyph { color: var(--muted); font-weight: 400; }
    .ht-msg.system .ht-body { color: var(--muted); white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-msg.system.error .ht-body { color: var(--critical); }
    .ht-msg.system.warn .ht-body { color: var(--warn); }
    .ht-msg.system.ok .ht-body { color: var(--good); }
    .ht-turn-divider { color: var(--border); white-space: pre; margin: -0.15em 0 0.5em; user-select: none; }
    .ht-body p { margin: 0 0 0.65em; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-body p:last-child { margin-bottom: 0; }
    .ht-body ul, .ht-body ol { margin: 0.1em 0 0.7em; padding-left: 2ch; list-style: none; }
    .ht-body li { margin: 0 0 0.1em; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-body ul > li::before { content: '• '; color: var(--accent); margin-left: -2ch; }
    .ht-body ol { counter-reset: hitem; }
    .ht-body ol > li { counter-increment: hitem; }
    .ht-body ol > li::before { content: counter(hitem) '. '; color: var(--accent); margin-left: -2ch; }
    .ht-body h1, .ht-body h2, .ht-body h3, .ht-body h4, .ht-body h5, .ht-body h6 { margin: 0.2em 0 0.4em; font-size: 1em; font-weight: 700; color: var(--accent); line-height: inherit; }
    .ht-body strong { color: var(--text); font-weight: 700; }
    .ht-body em { color: var(--fade); font-style: italic; }
    .ht-body code { color: var(--accent); background: var(--surface); padding: 0 0.3ch; border-radius: 2px; }
    .ht-body del { color: var(--muted); text-decoration: line-through; }
    .ht-math-display { margin: 0.3em 0 0.7em; overflow-x: auto; overflow-y: hidden; }
    .ht-math-display .katex-display { margin: 0; }
    .ht-math-fallback { color: var(--accent); }
    .ht-body a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
    .ht-body blockquote { margin: 0.2em 0 0.7em; padding-left: 1ch; border-left: 2px solid var(--border); color: var(--muted); white-space: pre-wrap; }
    .ht-body hr { border: 0; border-top: 1px solid var(--border); margin: 0.5em 0; }
    .ht-list { margin: 0.1em 0 0.7em; }
    .ht-list-item { display: flex; align-items: baseline; padding-left: calc(var(--ht-depth, 0) * 2ch); white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-list-marker { flex: 0 0 2.2ch; color: var(--accent); white-space: pre; }
    .ht-list-text { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-table-wrap { margin: 0.2em 0 0.7em; overflow-x: auto; }
    .ht-table { border-collapse: collapse; border: 0; width: auto; }
    .ht-table th { color: var(--accent); font-weight: 700; text-align: left; padding: 0 2ch 0 0; border-bottom: 1px solid var(--muted); white-space: nowrap; }
    .ht-table td { color: var(--text); padding: 0 2ch 0 0; vertical-align: top; }
    .ht-think { margin: 0 0 0.7em; }
    .ht-think > summary { list-style: none; display: flex; align-items: baseline; gap: 1ch; color: var(--accent); cursor: pointer; font-weight: 700; outline: none; user-select: none; }
    .ht-think > summary::-webkit-details-marker { display: none; }
    .ht-think > summary::before { content: '▸'; color: var(--accent); font-weight: 400; }
    .ht-think[open] > summary::before { content: '▾'; }
    .ht-think-meta { color: var(--muted); font-weight: 400; }
    .ht-think-body { margin: 0.2em 0 0; padding-left: 2ch; border-left: 1px solid var(--border); color: var(--muted); }
    .ht-think-body .ht-code { margin: 0.3em 0 0.5em; }
    .ht-code { border: 1px solid var(--border); background: var(--surface); margin: 0.3em 0 0.7em; min-width: 0; }
    .ht-code-head { display: flex; justify-content: space-between; gap: 2ch; padding: 0.15em 0.5em; color: var(--muted); border-bottom: 1px solid var(--border); }
    .ht-code pre { margin: 0; padding: 0.4em 0.7em; overflow-x: auto; white-space: pre; tab-size: 2; color: var(--text); font-family: inherit; scrollbar-width: none; -ms-overflow-style: none; }
    .ht-code pre::-webkit-scrollbar { display: none; width: 0; height: 0; }
    .ht-code code { background: transparent; padding: 0; color: var(--text); }
    .ht-footer { position: relative; flex: 0 0 auto; padding: 0 var(--term-gutter) max(0.7em, env(safe-area-inset-bottom)); background: var(--bg); }
    .ht-attachments { display: flex; flex-wrap: wrap; gap: 0.25em 2ch; margin: 0 0 0.25em; color: var(--muted); white-space: pre-wrap; }
    .ht-attachments[hidden] { display: none; }
    .ht-attach { color: var(--muted); }
    .ht-attach .diamond { color: var(--accent); }
    .ht-attach .name { color: var(--text); }
    .ht-status { display: flex; align-items: baseline; min-width: 0; white-space: nowrap; overflow: hidden; padding-top: 0.1em; }
    .ht-rule { color: var(--border); }
    .ht-status .ht-spacer { flex: 1 1 auto; min-width: 2ch; }
    .ht-status .ht-right { color: var(--label); overflow: hidden; text-overflow: ellipsis; max-width: 48%; }
    .ht-status .ht-right.title { color: var(--accent); font-weight: 700; }
    .ht-status .ht-fit-hide { display: none !important; }
    .ht-status .ht-status-text { color: var(--good); }
    .ht-status .ht-status-text.busy { color: var(--warn); }
    .ht-composer { display: flex; align-items: flex-start; gap: 1ch; min-height: calc(1em * var(--term-line)); margin-top: 0.1em; }
    .ht-prompt { font-family: var(--glyph-font); color: var(--prompt); font-weight: 700; white-space: pre; flex: 0 0 auto; user-select: none; }
    #ht-input { flex: 1 1 auto; min-width: 0; width: 100%; resize: none; border: 0; outline: 0; margin: 0; padding: 0; background: transparent; color: var(--text); caret-color: var(--accent); line-height: var(--term-line); min-height: calc(1em * var(--term-line)); max-height: 30vh; max-height: 30dvh; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; scrollbar-width: thin; }
    #ht-input::placeholder { color: var(--muted); opacity: 0.9; }
    #ht-input::selection { background: var(--selection); color: var(--text); }
    #ht-input[hidden], .ht-progress[hidden] { display: none; }
    .ht-progress { flex: 1 1 auto; min-width: 0; overflow: hidden; min-height: calc(1em * var(--term-line)); white-space: nowrap; line-height: var(--term-line); user-select: none; pointer-events: none; }
    .ht-progress-cell { position: absolute; visibility: hidden; pointer-events: none; }
    .ht-suggest { position: absolute; left: var(--term-gutter); right: var(--term-gutter); bottom: 100%; margin-bottom: 0.1em; background: var(--surface); border: 1px solid var(--border); border-radius: 5px; padding: 0.25em 0; max-height: 42vh; max-height: 42dvh; overflow: auto; z-index: 3; }
    .ht-suggest[hidden] { display: none; }
    .ht-suggest-row { display: grid; grid-template-columns: 2ch minmax(0, min(30ch, 55%)) minmax(0, 1fr); gap: 1ch; padding: 0.2em 0.75em; cursor: pointer; align-items: baseline; }
    .ht-suggest-row.selected { background: var(--active); }
    .ht-suggest-row .marker, .ht-row .marker { font-family: var(--glyph-font); }
    .ht-suggest-row .cmd { color: var(--label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-suggest-row.selected .cmd { color: var(--label); font-weight: 700; }
    .ht-suggest-row .meta { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-suggest-row.selected .meta { color: var(--text); }
    .ht-overlays { position: absolute; inset: 0; z-index: 10; pointer-events: none; }
    .ht-overlay { position: absolute; inset: 0; display: flex; align-items: flex-start; justify-content: center; padding: 7vh var(--term-gutter) 1em; background: rgba(0, 0, 0, 0.78); pointer-events: auto; }
    .ht-modal { width: min(880px, 94vw); max-height: 82vh; max-height: 82dvh; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--border); border-radius: 7px; overflow: hidden; }
    .ht-modal-head { display: flex; align-items: baseline; justify-content: space-between; gap: 2ch; padding: 0.75em 1em 0.5em; border-bottom: 1px solid var(--border); color: var(--primary); font-weight: 700; }
    .ht-modal-head .hint { color: var(--muted); font-weight: 400; }
    .ht-modal-input { width: 100%; border: 0; border-bottom: 1px solid var(--border); outline: 0; padding: 0.7em 1em; background: var(--surface); color: var(--text); caret-color: var(--accent); }
    .ht-modal-input::placeholder { color: var(--muted); opacity: 0.85; }
    .ht-list { flex: 1 1 auto; overflow-y: auto; padding: 0.25em 0; min-height: 48px; }
    .ht-row { display: grid; grid-template-columns: 2ch minmax(11ch, 16ch) minmax(0, 1fr); gap: 1ch; align-items: baseline; padding: 0.25em 1em; cursor: pointer; }
    .ht-row.selected { background: var(--active); }
    .ht-row .marker { color: var(--accent); }
    .ht-row .label { color: var(--label); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-row.selected .label { color: var(--label); font-weight: 700; }
    .ht-row .meta { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-row.selected .meta { color: var(--text); }
    .ht-row.sessions { grid-template-columns: 2ch minmax(0, 1fr) auto; }
    .ht-row.commands, .ht-row.artwork { grid-template-columns: 2ch minmax(0, min(30ch, 55%)) minmax(0, 1fr); }
    .ht-row.artwork { grid-template-columns: 2ch minmax(0, min(35ch, 60%)) minmax(0, 1fr); }
    .ht-row.sessions .label { color: var(--text); }
    .ht-row.sessions .meta { white-space: nowrap; }
    .ht-modal-empty { padding: 1.2em 1em; color: var(--muted); }
    .ht-modal-foot { border-top: 1px solid var(--border); padding: 0.5em 1em; color: var(--muted); display: flex; justify-content: space-between; gap: 2ch; }
    .ht-help { min-height: 0; overflow-y: auto; margin: 0; padding: 0.8em 1em 1em; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--text); line-height: var(--term-line); }
    .ht-help .h { color: var(--primary); font-weight: 700; }
    .ht-help .m { color: var(--muted); }
    .ht-help .a { color: var(--accent); }
    .ht-return { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; display: none; align-items: center; gap: 0.8ch; padding: 6px 10px; background: var(--bg, #000000); color: #4D6BFE; border: 1px solid #293FA6; font-family: ui-monospace, "SF Mono", Menlo, Consolas, "NSimSun", "PingFang SC", monospace; font-size: 12px; cursor: pointer; pointer-events: auto; }
    .ht-return.show { display: inline-flex; }
    @media (max-width: 920px) {
      .ht-panel { column-gap: 1ch; --whale-scale: 0.7; }
      .ht-hero-model, .ht-hero-path, .ht-session { display: none; }
      .ht-code pre { white-space: pre-wrap; overflow-wrap: anywhere; overflow-x: hidden; }
    }
    @media (max-width: 760px) {
      .ht-metric-think, .ht-metric-search { display: none; }
    }
    @media (max-width: 600px) {
      .ht-panel { --whale-scale: 0.6; }
      .ht-logo, .ht-tagline { display: none; }
      .ht-compact { display: block; }
      .ht-tab-title { max-width: 16ch; }
      .ht-status .ht-right, .ht-status .ht-rule-tail { display: none; }
      .ht-overlay { padding: 4vh var(--term-gutter) 0.75em; }
      .ht-modal { width: 100%; max-height: 90vh; max-height: 90dvh; }
      .ht-modal-foot > span:last-child { display: none; }
    }
    @media (max-width: 520px) {
      .ht-tab { padding-left: 0.8ch; padding-right: 0.8ch; }
      .ht-tab-title { max-width: 12ch; }
      .ht-tab-add { padding-left: 0.8ch; padding-right: 0.8ch; }
      .ht-status .ht-metric-model { display: none; }
      .ht-overlay { padding: 3vh var(--term-gutter) 0.5em; }
      .ht-row { padding-left: 1em; padding-right: 1em; grid-template-columns: 1.5ch minmax(8ch, 12ch) minmax(0, 1fr); }
      .ht-row.commands, .ht-row.artwork, .ht-suggest-row { grid-template-columns: 1.5ch minmax(0, 1fr); }
      .ht-row.commands .marker, .ht-row.artwork .marker, .ht-suggest-row .marker { grid-row: 1 / 3; }
      .ht-row.commands .label, .ht-row.artwork .label, .ht-suggest-row .cmd { grid-column: 2; }
      .ht-row.commands .meta, .ht-row.artwork .meta, .ht-suggest-row .meta { grid-column: 2; white-space: normal; overflow-wrap: anywhere; }
      .ht-modal-head { padding: 0.5em 0.75em 0.4em; }
      .ht-modal-input { padding: 0.5em 0.75em; }
      .ht-modal-foot { padding: 0.4em 0.75em; }
    }
    @media (max-width: 390px) {
      .ht-metric-time { display: none; }
      .ht-tab-title { max-width: 10ch; }
    }
    @media (max-height: 700px) {
      .ht-logo, .ht-tagline { display: none; }
      .ht-compact { display: block; }
      .ht-banner { margin-bottom: 0.4em; }
      .ht-panel { padding: 0.5em 1em 0.5em; margin: 0.3em 0 0.6em; }
      .ht-panel-title { margin-bottom: 0.4em; }
    }
    @media (max-height: 600px) {
      .ht-panel { display: none; }
      .ht-scroll { padding-top: 0.65em; }
    }
  `;

  function buildStaticMarkup() {
    const logo = htmlLines(LOGO_ART, LOGO_GRADIENT);
    const toolRows = [
      ['thread', 'attend to the active DeepSeek conversation'],
      ['composer', 'ingress through the native DeepSeek textarea'],
      ['chats', 'traverse DeepSeek conversations'],
      ['tabs', 'seven persistent chat coordinates (Alt+1..7)'],
      ['upload', 'native picker; /clear-files removes pending attachments'],
      ['deepThink', 'invoke DeepThink (R1) inference'],
      ['webSearch', 'invoke Web Search'],
      ['native', 'Alt+Shift+H original DeepSeek UI'],
      ['stop', 'abort inference']
    ].map(([k, v]) => `<div class="ht-tool-row"><span class="k">${esc(k)}: </span><span class="v">${esc(v)}</span></div>`).join('');
    const skillRows = [
      ['markdown', 'semantic projection / headings, tables, lists, code'],
      ['katex', 'TeX -> glyph convergence / inline + display'],
      ['reasoning', 'DeepThink trace, reversibly disclosed'],
      ['upload', 'native attachments, mirrored at the limen'],
      ['tabs', 'seven persistent chat coordinates']
    ].map(([k, v]) => `<div class="ht-tool-row"><span class="k">${esc(k)}: </span><span class="v">${esc(v)}</span></div>`).join('');
    const systemText = 'Concordat of the overlay: the native thread is canon; ingress only via the native composer; reflect DeepThink and Web Search without divergence; preserve native uploads; invoke no external inference key.';
    return `
      <div class="ht-shell">
        <div class="ht-tabs" id="ht-tabs" role="tablist" aria-label="Open chats"></div>
        <div class="ht-chrome" id="ht-chrome">
            <div class="ht-banner">
              <pre class="ht-logo" aria-label="D33P/S33K">${logo}</pre>
              <div class="ht-tagline">&gt;_ d33p_s33k // beneath the probability_surface, the latent_abyss attends</div>
              <div class="ht-compact">&gt;_ D33P/S33K <span>// /web_surface</span></div>
            </div>
            <div class="ht-panel" id="ht-panel">
              <div class="ht-hero">
                <div class="ht-whale-frame"><pre id="ht-whale-art" class="ht-whale-art" aria-label="Rotating whale character art"></pre></div>
                <div class="ht-hero-model"><span id="ht-model-name">DeepSeek</span><span class="muted"> ·chat.deepseek.com</span></div>
                <div class="ht-hero-path"><span id="ht-cwd">~/chat.deepseek.com/new</span></div>
                <div class="ht-session"><span>Chat: </span><span id="ht-session-id">new</span></div>
              </div>
              <div class="ht-info">
                <div class="ht-panel-title">DeepSeek Web <span class="muted">v${VERSION} · terminal substrate</span></div>
                <details class="ht-acc" open>
                  <summary>DeepSeek Web Substrate</summary>
                  <div class="ht-acc-body">${toolRows}</div>
                </details>
                <details class="ht-acc">
                  <summary>DeepSeek Faculty Matrix <span class="ht-acc-count">(5)</span></summary>
                  <div class="ht-acc-body">${skillRows}</div>
                </details>
                <details class="ht-acc">
                  <summary>Overlay Concordat <span class="ht-acc-count">— ${systemText.length.toLocaleString()} chars</span></summary>
                  <div class="ht-acc-body"><div class="ht-tool-row wrap"><span class="v">${esc(systemText)}</span></div></div>
                </details>
                <div class="ht-panel-summary">9 bindings · 5 faculties · <span class="muted">/help for commands</span></div>
              </div>
            </div>
        </div>
        <div class="ht-scroll" id="ht-scroll" tabindex="-1">
          <div class="ht-stream">
            <div class="ht-messages" id="ht-messages" aria-live="polite"></div>
          </div>
        </div>
        <div class="ht-footer">
          <div class="ht-suggest" id="ht-suggest" hidden role="listbox" aria-label="Command suggestions"></div>
          <div class="ht-attachments" id="ht-attachments" hidden></div>
          <div class="ht-status" id="ht-status"></div>
          <div class="ht-composer">
            <span class="ht-prompt" aria-hidden="true">❯</span>
            <textarea id="ht-input" rows="1" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="DeepSeek terminal composer"></textarea>
            <span class="ht-progress" aria-hidden="true" hidden></span>
            <span class="ht-progress-cell" aria-hidden="true">0</span>
          </div>
        </div>
      </div>
      <div class="ht-overlays" id="ht-overlays"></div>
    `;
  }

  function build() {
    if (state.built) return;
    const host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS + (KATEX_CSS ? '\n' + KATEX_CSS : '');
    shadow.appendChild(style);

    const app = document.createElement('div');
    app.className = 'ht-app';
    app.innerHTML = buildStaticMarkup();
    shadow.appendChild(app);

    const returnBtn = document.createElement('button');
    returnBtn.type = 'button';
    returnBtn.className = 'ht-return';
    returnBtn.textContent = '>_ DEEPSEEK';
    returnBtn.title = 'Show DEEPSEEK terminal (Alt+Shift+H)';
    shadow.appendChild(returnBtn);

    document.documentElement.appendChild(host);
    const fontStyle = document.createElement('style');
    fontStyle.id = 'hermes-tui-font-faces';
    fontStyle.textContent = EMBEDDED_FONT_CSS;
    (document.head || document.documentElement).appendChild(fontStyle);
    const pageStyle = document.createElement('style');
    pageStyle.id = 'hermes-tui-page-style';
    pageStyle.textContent = 'html.hermes-tui-on, html.hermes-tui-on body { overflow: hidden !important; overscroll-behavior: none !important; }';
    document.head.appendChild(pageStyle);

    state.host = host;
    state.shadow = shadow;
    state.app = app;
    state.returnBtn = returnBtn;
    state.pageStyle = pageStyle;
    state.scrollEl = app.querySelector('#ht-scroll');
    state.tabsEl = app.querySelector('#ht-tabs');
    state.attachmentsEl = app.querySelector('#ht-attachments');
    state.messagesEl = app.querySelector('#ht-messages');
    state.overlaysEl = app.querySelector('#ht-overlays');
    state.suggestEl = app.querySelector('#ht-suggest');
    state.inputEl = app.querySelector('#ht-input');
    state.progressEl = app.querySelector('.ht-progress');
    state.progressCell = app.querySelector('.ht-progress-cell');
    state.statusEl = app.querySelector('#ht-status');
    state.panelEls.cwd = app.querySelector('#ht-cwd');
    state.panelEls.session = app.querySelector('#ht-session-id');
    state.panelEls.model = app.querySelector('#ht-model-name');
    state.whaleEl = app.querySelector('#ht-whale-art');
    state.whaleEpoch = performance.now();
    state.built = true;
    renderWhale(0);
    window.setInterval(tickWhale, 160);

    state.inputEl.placeholder = PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)];
    state.inputEl.addEventListener('keydown', onComposerKeydown);
    state.inputEl.addEventListener('input', onComposerInput);
    state.inputEl.addEventListener('focus', () => hideSuggestions());
    state.scrollEl.addEventListener('scroll', onScroll, { passive: true });
    state.returnBtn.addEventListener('click', () => setEnabled(true));
    state.tabsEl.addEventListener('mousedown', (event) => {
      const target = event.target && event.target.closest ? event.target : null;
      if (!target) return;
      const add = target.closest('#ht-tab-add');
      if (add) {
        event.preventDefault();
        openNewChat();
        return;
      }
      const close = target.closest('[data-tab-close]');
      if (close) {
        event.preventDefault();
        closeTab(Number(close.dataset.tabClose));
        return;
      }
      const tab = target.closest('[data-tab-index]');
      if (tab) {
        event.preventDefault();
        openTab(Number(tab.dataset.tabIndex));
      }
    });

    state.suggestEl.addEventListener('mousedown', (event) => {
      const row = event.target.closest('.ht-suggest-row');
      if (!row) return;
      event.preventDefault();
      const index = Number(row.dataset.index);
      state.suggestionIndex = index;
      applySuggestion(index);
    });

    document.addEventListener('keydown', onGlobalKeydown, true);
    window.addEventListener('resize', onViewportResize, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportResize, { passive: true });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (state.built) fitStatus();
      }).catch(() => {});
    }
    state.chromaticLayer = installChromaticLayer();

    state.observer = new MutationObserver(() => {
      state.lastNativeChangeAt = Date.now();
      if (!state.enabled || state.overlay) return;
      if (state.syncTimer) return;
      const delay = state.tabSwitchRequested || state.tabTransitionPending ? 20 : 260;
      state.syncTimer = window.setTimeout(() => {
        state.syncTimer = 0;
        refresh();
      }, delay);
    });
    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });

    state.refreshTimer = window.setInterval(() => {
      if (!state.enabled || state.overlay) return;
      refresh();
    }, 900);

    setEnabled(state.enabled, true);
    renderStatus();
    scheduleRefresh(0);
  }

  // ── Toggles ──────────────────────────────────────────────────────────
  function setEnabled(enabled, silent) {
    state.enabled = !!enabled;
    try { localStorage.setItem(STORE_ENABLED, state.enabled ? '1' : '0'); } catch (_) {}
    document.documentElement.classList.toggle('hermes-tui-on', state.enabled);
    if (state.app) state.app.hidden = !state.enabled;
    if (state.returnBtn) state.returnBtn.classList.toggle('show', !state.enabled);
    if (state.chromaticLayer) state.chromaticLayer.setEnabled(state.enabled && state.blocks);
    syncComposerProgress();
    if (state.enabled) {
      scheduleRefresh(0);
      tickWhale();
      if (!silent) window.setTimeout(focusComposer, 30);
    } else {
      closeOverlay();
      state.overlay = null;
    }
  }

  const PROGRESS_PALETTE = ['#151923', '#222D44', '#344B7D', '#6088ED', '#A2BAFF'];

  function drawComposerProgress() {
    if (!state.progressEl || state.progressEl.hidden) return;
    const cellWidth = state.progressCell.getBoundingClientRect().width;
    if (!cellWidth) return;
    const width = Math.max(1, Math.floor(state.progressEl.clientWidth / cellWidth));
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = reduced ? 12 : Math.floor(performance.now() / 60);
    const head = tick % (width + 16) - 8;
    state.progressEl.innerHTML = Array.from({ length: width }, (_, i) => {
      const level = Math.max(0, 4 - Math.floor(Math.abs(i - head) / 2));
      return `<span style="color:${PROGRESS_PALETTE[level]}">━</span>`;
    }).join('');
  }

  function syncComposerProgress() {
    if (!state.inputEl || !state.progressEl) return;
    const active = state.enabled && state.busy;
    const wasHidden = state.inputEl.hidden;
    if (active && !state.inputEl.hidden) {
      state.progressHadFocus = state.shadow.activeElement === state.inputEl;
      hideSuggestions();
    }
    state.inputEl.hidden = active;
    state.progressEl.hidden = !active;
    if (!active && wasHidden && state.enabled) autoGrow();
    if (active && !state.progressTimer) {
      drawComposerProgress();
      state.progressTimer = window.setInterval(drawComposerProgress, 60);
    } else if (!active && state.progressTimer) {
      window.clearInterval(state.progressTimer);
      state.progressTimer = 0;
      if (state.enabled && state.progressHadFocus && !state.overlay && document.hasFocus() &&
          (!document.activeElement || document.activeElement === document.body || document.activeElement === state.host)) {
        focusComposer();
      }
      state.progressHadFocus = false;
    }
  }

  function setBlocks(enabled) {
    state.blocks = !!enabled;
    try { localStorage.setItem(STORE_BLOCKS, state.blocks ? '1' : '0'); } catch (_) {}
    if (state.chromaticLayer) {
      if (!state.blocks) state.chromaticLayer.setHoldAll(false);
      state.chromaticLayer.setEnabled(state.enabled && state.blocks);
    }
  }

  function setBlockHold(enabled) {
    const hold = !!enabled;
    if (hold && !state.blocks) setBlocks(true);
    if (state.chromaticLayer) state.chromaticLayer.setHoldAll(hold);
  }

  function toggleBlockPlayback() {
    const layer = state.chromaticLayer;
    if (!layer) return;
    if (layer.replaying) {
      layer.stopReplay();
      return;
    }
    if (state.busy) {
      addLocal('block playback unavailable while a response is streaming', 'warn');
      return;
    }
    if (layer.holdAll) layer.setHoldAll(false);
    if (!state.blocks) setBlocks(true);
    if (!layer.startReplay()) {
      addLocal('no completed assistant answer to replay', 'warn');
    }
  }

  function setBlockRate(rate) {
    if (state.chromaticLayer) state.chromaticLayer.setRevealRate(rate);
  }

  function setChromaticPalette(id) {
    const entry = CHROMATIC_PALETTES.find((item) => item.id === id);
    if (!entry) return false;
    state.chromaticPalette = entry.id;
    try { localStorage.setItem(CHROMATIC_PALETTE_KEY, entry.id); } catch (_) {}
    if (state.chromaticLayer) state.chromaticLayer.setPalette(entry.id);
    return true;
  }

  function scheduleRefresh(delay) {
    if (!state.enabled) return;
    window.setTimeout(() => refresh(), delay || 0);
  }

  // ── Transcript and UI rendering ──────────────────────────────────────
  function renderStatus() {
    if (!state.statusEl) return;
    const now = Date.now();
    const elapsed = fmtDuration(now - state.startedAt);
    let statusText = 'ready';
    let statusClass = '';
    if (state.busy) {
      const start = state.busySince || now;
      const tick = Math.floor((now - start) / 250);
      const face = FACES[tick % FACES.length];
      const verb = VERBS[Math.floor(tick / 4) % VERBS.length];
      statusText = `${face} ${verb}… ${fmtDuration(now - start)}`;
      statusClass = ' busy';
    }
    const msgCount = state.messages.length;
    const metrics = [];
    metrics.push(`<span class="ht-muted ht-metric ht-metric-model"> │ ${esc(state.model || 'DeepSeek')}</span>`);
    if (msgCount) metrics.push(`<span class="ht-muted ht-metric ht-metric-msgs"> │ ${esc(`${msgCount} ${msgCount === 1 ? 'msg' : 'msgs'}`)}</span>`);
    metrics.push(`<span class="ht-muted ht-metric ht-metric-time"> │ ${esc(elapsed)}</span>`);
    if (state.think !== null) metrics.push(`<span class="ht-muted ht-metric ht-metric-think"> │ think ${state.think ? 'on' : 'off'}</span>`);
    if (state.search !== null) metrics.push(`<span class="ht-muted ht-metric ht-metric-search"> │ search ${state.search ? 'on' : 'off'}</span>`);
    const right = state.title || state.cwd;
    const rightClass = state.title ? 'ht-right title' : 'ht-right';
    state.statusEl.innerHTML =
      `<span class="ht-rule">─\u00a0</span>` +
      `<span class="ht-status-text${statusClass}">${esc(statusText)}</span>` +
      metrics.join('') +
      `<span class="ht-spacer"></span>` +
      `<span class="ht-rule ht-rule-tail">\u00a0─\u00a0</span>` +
      `<span class="${rightClass}">${esc(right)}</span>`;
    fitStatus();
  }

  const STATUS_FIT_GROUPS = [
    ['.ht-metric-think'],
    ['.ht-metric-search'],
    ['.ht-rule-tail', '.ht-right'],
    ['.ht-metric-model'],
    ['.ht-metric-time'],
    ['.ht-metric-msgs']
  ];

  function fitStatus() {
    const el = state.statusEl;
    if (!el || !el.clientWidth) return;
    el.querySelectorAll('.ht-fit-hide').forEach((node) => node.classList.remove('ht-fit-hide'));
    if (el.scrollWidth <= el.clientWidth + 1) return;
    for (const selectors of STATUS_FIT_GROUPS) {
      const nodes = selectors.map((selector) => el.querySelector(selector)).filter(Boolean);
      if (!nodes.length) continue;
      if (nodes.some((node) => window.getComputedStyle(node).display === 'none')) continue;
      nodes.forEach((node) => node.classList.add('ht-fit-hide'));
      if (el.scrollWidth <= el.clientWidth + 1) break;
    }
  }

  function renderMessages(force) {
    const signature = JSON.stringify(state.messages.map((m) => [m.role, m.content, m.thinking || ''])) + '|' + JSON.stringify(state.localRows.map((r) => [r.after, r.level, r.text])) + '|' + state.busy;
    if (!force && signature === state.signature) return false;
    state.signature = signature;

    const oldTop = state.scrollEl ? state.scrollEl.scrollTop : 0;
    const rows = [];
    const nodes = state.renderNodes;

    // Keep the transcript elements that did not change. The Chromatic layer
    // works on captured blocks and clips, so replacing every row on each
    // streamed token would move and recolour blocks the reader has already
    // seen. Reuse each row and only patch the body that actually changed.
    const ensureRow = (key, kind, className, glyph) => {
      let node = nodes.get(key);
      if (!node || node.dataset.htKind !== kind) {
        node = document.createElement('div');
        node.dataset.htRow = key;
        node.dataset.htKind = kind;
        if (glyph) {
          const marker = document.createElement('span');
          marker.className = 'ht-glyph';
          marker.textContent = glyph;
          const body = document.createElement('div');
          body.className = 'ht-body';
          node.append(marker, body);
        }
        nodes.set(key, node);
      }
      if (node.className !== className) node.className = className;
      return node;
    };

    const insertLocalAt = (index) => {
      for (const local of state.localRows) {
        if (local.after !== index) continue;
        const key = `l:${local.id}`;
        const node = ensureRow(key, 'local', `ht-msg system ${local.level || ''}`, '·');
        const body = node.querySelector('.ht-body');
        const text = local.text || '';
        if (body && body.textContent !== text) body.textContent = text;
        rows.push(node);
      }
    };

    let firstUser = true;
    for (let i = 0; i < state.messages.length; i++) {
      insertLocalAt(i);
      const msg = state.messages[i];
      if (msg.role === 'user') {
        if (!firstUser) rows.push(ensureRow(`d:${i}`, 'divider', 'ht-turn-divider'));
        firstUser = false;
        const node = ensureRow(`m:${i}:user`, 'message', 'ht-msg user', '❯');
        const body = node.querySelector('.ht-body');
        if (body && body.textContent !== msg.content) body.textContent = msg.content;
        rows.push(node);
      } else {
        const node = ensureRow(`m:${i}:assistant`, 'message', 'ht-msg assistant', '┊');
        const marker = node.querySelector('.ht-glyph');
        const planning = state.busy && i === state.messages.length - 1;
        marker.classList.toggle('ht-planning', planning);
        marker.textContent = planning ? '' : '┊';
        const body = node.querySelector('.ht-body');
        const thinking = msg.thinking
          ? `<details class="ht-think" open><summary>Thinking <span class="ht-think-meta">· ${esc(String(msg.thinking.length))} chars</span></summary><div class="ht-think-body">${renderMarkdown(msg.thinking)}</div></details>`
          : '';
        const html = `${thinking}${renderMarkdown(msg.content)}`;
        if (body && node.__hermesHtml !== html) {
          body.innerHTML = html;
          node.__hermesHtml = html;
        }
        rows.push(node);
      }
    }
    insertLocalAt(state.messages.length);

    const desired = new Set(rows);
    for (const [key, node] of [...nodes]) {
      if (!desired.has(node)) nodes.delete(key);
    }
    for (const child of [...state.messagesEl.children]) {
      if (!desired.has(child)) child.remove();
    }
    let anchor = null;
    for (let i = rows.length - 1; i >= 0; i--) {
      const node = rows[i];
      if (state.messagesEl.children[i] !== node) state.messagesEl.insertBefore(node, anchor);
      anchor = node;
    }

    if (state.scrollEl) {
      if (state.firstRender) {
        state.firstRender = false;
        if (!state.messages.length) state.scrollEl.scrollTop = 0;
        else state.scrollEl.scrollTop = state.scrollEl.scrollHeight;
      } else if (state.follow && !(state.chromaticLayer && state.chromaticLayer.holdAll)) {
        state.scrollEl.scrollTop = state.scrollEl.scrollHeight;
      } else {
        state.scrollEl.scrollTop = oldTop;
      }
    }
    return true;
  }

  function scheduleTabTransitionRetry(delay) {
    if (state.tabTransitionTimer) window.clearTimeout(state.tabTransitionTimer);
    state.tabTransitionTimer = window.setTimeout(() => {
      state.tabTransitionTimer = 0;
      maybeStartTabTransition();
    }, Math.max(20, delay));
  }

  function maybeStartTabTransition() {
    const pending = state.tabTransitionPending;
    if (!pending) return;
    if (state.sessionId !== pending.sessionId || state.sessionId === 'new') {
      state.tabTransitionPending = null;
      return;
    }
    if (!state.blocks || !state.chromaticLayer || !state.chromaticLayer.enabled || state.chromaticLayer.holdAll) {
      state.tabTransitionPending = null;
      return;
    }
    if (state.busy || state.sending) {
      state.tabTransitionPending = null;
      return;
    }
    if (!state.messages.length) {
      if (Date.now() - pending.at < 4000) scheduleTabTransitionRetry(140);
      else state.tabTransitionPending = null;
      return;
    }
    const settle = 20;
    const elapsed = Date.now() - state.lastNativeChangeAt;
    if (elapsed < settle) {
      scheduleTabTransitionRetry(settle - elapsed + 10);
      return;
    }
    if (state.overlay) {
      scheduleTabTransitionRetry(120);
      return;
    }
    if (state.chromaticLayer.startTabTransition()) {
      state.tabTransitionPending = null;
    } else if (Date.now() - pending.at < 4000) {
      scheduleTabTransitionRetry(140);
    } else {
      state.tabTransitionPending = null;
    }
  }

  function refresh(force) {
    if (!state.enabled || !state.built) return;
    const previousSessionId = state.sessionId;
    let switchMarker = false;
    try { switchMarker = sessionStorage.getItem(TAB_SWITCH_KEY) === '1'; } catch (_) {}
    const explicitSwitch = state.tabSwitchRequested || switchMarker;
    const url = location.href;
    const urlChanged = url !== state.url;
    if (urlChanged) {
      state.url = url;
      state.localRows = [];
      state.follow = true;
      state.startedAt = Date.now();
    }

    const session = currentSessionState();
    state.title = session.title;
    state.sessionId = session.sessionId;
    state.cwd = session.cwd;
    if (state.panelEls.cwd) state.panelEls.cwd.textContent = session.cwd;
    if (state.panelEls.session) state.panelEls.session.textContent = session.sessionId;
    if (state.panelEls.model) state.panelEls.model.textContent = state.model;

    let tabRequest = false;
    let consumeSwitch = false;
    if (session.sessionId === 'new') {
      state.tabTransitionPending = null;
    } else {
      const changedSession = !!previousSessionId && previousSessionId !== 'new' && previousSessionId !== session.sessionId;
      const explicitArrived = explicitSwitch && (
        previousSessionId === '' || previousSessionId === 'new' || previousSessionId !== session.sessionId
      );
      tabRequest = changedSession || explicitArrived;
      consumeSwitch = tabRequest;
    }
    if (consumeSwitch) {
      state.tabSwitchRequested = false;
      try { sessionStorage.removeItem(TAB_SWITCH_KEY); } catch (_) {}
    }

    const toggles = deepseekToggles();
    state.think = toggles.think ? toggles.thinkOn : null;
    state.search = toggles.search ? toggles.searchOn : null;

    ensureCurrentTab();
    renderTabs();

    state.attachments = pendingAttachments();
    renderAttachments();

    let messages;
    try {
      messages = collectNativeMessages();
    } catch (err) {
      addLocal('transcript read failed: ' + (err && err.message ? err.message : String(err)), 'error');
      messages = state.messages;
    }
    if (!urlChanged) messages = mergeNativeMessages(state.messages, messages);
    state.messages = messages;

    const busy = deepseekBusy();
    if (busy && !state.busy) {
      state.busySince = Date.now();
      state.whaleBobEpoch = performance.now();
    }
    if (!busy) state.busySince = 0;
    state.busy = busy;
    syncComposerProgress();
    if (state.chromaticLayer) state.chromaticLayer.setBusy(busy);
    if (tabRequest) {
      state.tabTransitionPending = !busy && !state.sending
        ? { sessionId: session.sessionId, at: Date.now() }
        : null;
    }

    renderMessages(false);
    renderStatus();
    renderPanelSummary();
    maybeStartTabTransition();
    if (force) scheduleRefresh(60);
  }

  function renderPanelSummary() {
    // Kept as a hook for a future status line in the panel. The current
    // Reserved for a future status line in the panel.
  }

  function addLocal(text, level) {
    state.localRows.push({ id: ++state.localSeq, text, level: level || 'info', after: state.messages.length });
    if (state.localRows.length > 30) state.localRows.splice(0, state.localRows.length - 30);
    renderMessages(false);
    renderStatus();
  }

  // ── Overlays and commands ────────────────────────────────────────────
  function closeOverlay() {
    if (!state.overlay) return;
    state.overlay = null;
    state.picker = null;
    if (state.overlaysEl) state.overlaysEl.innerHTML = '';
    window.setTimeout(focusComposer, 20);
  }

  function modalShell(title, hint, bodyHtml, className) {
    return `<div class="ht-overlay" data-close="1"><div class="ht-modal ${className || ''}" role="dialog" aria-label="${esc(title)}">` +
      `<div class="ht-modal-head"><span>${esc(title)}</span><span class="hint">${esc(hint || 'Esc')}</span></div>` +
      bodyHtml +
    `</div></div>`;
  }

  function openPicker(options) {
    const { title, placeholder, items, onPick, kind } = options;
    state.overlay = { type: 'picker', kind: kind || 'palette' };
    state.picker = { title, placeholder, kind: kind || 'palette', items, onPick, index: 0, inputEl: null, listEl: null };
    const body = `<input class="ht-modal-input" type="text" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off" spellcheck="false"><div class="ht-list"></div><div class="ht-modal-foot"><span>↑↓ move · Enter select · Esc close</span><span>${esc(kind === 'sessions' ? 'from the native sidebar' : kind === 'chromatic' ? 'Chromatic color template' : 'web harness')}</span></div>`;
    state.overlaysEl.innerHTML = modalShell(title, '', body);
    const overlay = state.overlaysEl.querySelector('.ht-overlay');
    const input = state.overlaysEl.querySelector('.ht-modal-input');
    const list = state.overlaysEl.querySelector('.ht-list');
    state.picker.inputEl = input;
    state.picker.listEl = list;
    input.value = '';
    input.addEventListener('input', () => {
      state.picker.index = 0;
      renderPickerList();
    });
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if (event.key === 'ArrowDown') { event.preventDefault(); movePicker(1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); movePicker(-1); }
      else if (event.key === 'Enter') { event.preventDefault(); pickCurrent(); }
      else if (event.key === 'Escape') { event.preventDefault(); closeOverlay(); }
    });
    list.addEventListener('mousedown', (event) => {
      const row = event.target.closest('.ht-row');
      if (!row) return;
      event.preventDefault();
      const index = Number(row.dataset.index);
      if (Number.isFinite(index)) pickPickerIndex(index);
    });
    overlay.addEventListener('mousedown', (event) => {
      if (event.target === overlay) closeOverlay();
    });
    renderPickerList();
    window.setTimeout(() => input.focus(), 0);
  }

  function pickerItems() {
    if (!state.picker) return [];
    const q = (state.picker.inputEl ? state.picker.inputEl.value : '').trim().toLowerCase();
    return state.picker.items.filter((item) => {
      if (!q) return true;
      return `${item.label} ${item.meta || ''} ${item.search || ''}`.toLowerCase().includes(q);
    }).slice(0, 80);
  }

  function renderPickerList() {
    if (!state.picker || !state.picker.listEl) return;
    const items = pickerItems();
    const picker = state.picker;
    picker.itemsView = items;
    picker.index = clamp(picker.index, 0, Math.max(0, items.length - 1));
    if (!items.length) {
      picker.listEl.innerHTML = '<div class="ht-modal-empty">no matches</div>';
      return;
    }
    const rows = items.map((item, i) =>
      `<div class="ht-row ${item.kind === 'session' ? 'sessions' : picker.kind === 'commands' ? 'commands' : picker.kind === 'artwork' ? 'artwork' : ''} ${i === picker.index ? 'selected' : ''}" data-index="${i}" role="option">` +
        `<span class="marker">${i === picker.index ? '▸' : ' '}</span>` +
        `<span class="label">${esc(item.label)}</span>` +
        `<span class="meta">${esc(item.meta || '')}</span>` +
      `</div>`
    ).join('');
    picker.listEl.innerHTML = rows;
  }

  function movePicker(delta) {
    if (!state.picker) return;
    const len = (state.picker.itemsView || []).length;
    if (!len) return;
    state.picker.index = (state.picker.index + delta + len) % len;
    renderPickerList();
    const row = state.picker.listEl.querySelector('.ht-row.selected');
    if (row) row.scrollIntoView({ block: 'nearest' });
  }

  function pickCurrent() {
    if (!state.picker) return;
    const items = state.picker.itemsView || [];
    if (!items.length) return;
    pickPickerIndex(state.picker.index);
  }

  function pickPickerIndex(index) {
    if (!state.picker) return;
    const items = state.picker.itemsView || [];
    const item = items[index];
    if (!item) return;
    const picker = state.picker;
    closeOverlay();
    window.setTimeout(() => {
      try { picker.onPick(item); } catch (err) { addLocal('action failed: ' + (err && err.message ? err.message : String(err)), 'error'); }
    }, 0);
  }

  function openPalette() {
    openPicker({
      title: 'Commands',
      placeholder: 'Type to filter commands…',
      kind: 'commands',
      items: COMMANDS.filter((cmd) => !cmd.detail).map((cmd) => ({
        label: cmd.command,
        meta: cmd.meta,
        search: cmd.command + ' ' + cmd.meta,
        run: cmd.run
      })),
      onPick: (item) => item.run && item.run()
    });
  }

  function openSessions() {
    const sessions = nativeSessions().map((session) => ({
      kind: 'session',
      label: session.title,
      meta: (session.href === location.href ? 'current · ' : '') + new URL(session.href).pathname.replace(/^\/a\/chat\/s\//, '').slice(0, 8),
      href: session.href,
      run: () => {
        const anchor = Array.from(document.querySelectorAll('a[href]')).find((a) => a.href === session.href);
        if (anchor) anchor.click(); else location.href = session.href;
      }
    }));
    openPicker({
      title: 'Chats',
      placeholder: 'Filter chats…',
      kind: 'sessions',
      items: [
        {
          kind: 'session',
          label: '+ new',
          meta: 'start a new conversation',
          run: () => openNewChat()
        },
        ...sessions
      ],
      onPick: (item) => item.run && item.run()
    });
  }

  function ensureCurrentTab() {
    if (!state.sessionId || state.sessionId === 'new') return;
    const title = state.title || ('session ' + state.sessionId);
    const href = location.href;
    let changed = false;
    const existing = state.tabs.find((tab) => tab.id === state.sessionId);
    if (existing) {
      if (existing.title !== title || existing.href !== href) {
        existing.title = title;
        existing.href = href;
        changed = true;
      }
    } else {
      state.tabs.push({ id: state.sessionId, title, href });
      changed = true;
      while (state.tabs.length > MAX_TABS) {
        const index = state.tabs.findIndex((tab) => tab.id !== state.sessionId);
        if (index < 0) break;
        state.tabs.splice(index, 1);
      }
    }
    if (changed) {
      saveTabs();
      state.tabsSig = '';
    }
  }

  function renderTabs() {
    if (!state.tabsEl) return;
    const activeId = state.sessionId && state.sessionId !== 'new' ? state.sessionId : '';
    const signature = activeId + '|' + state.tabs.map((tab) => [tab.id, tab.title, tab.href].join(':')).join('|');
    if (signature === state.tabsSig) return;
    state.tabsSig = signature;
    const tabs = state.tabs.map((tab, index) => {
      const active = tab.id === activeId;
      return `<span class="ht-tab${active ? ' active' : ''}" data-tab-index="${index}" role="tab" aria-selected="${active}" title="${esc(tab.title || tab.id)}">` +
        `<span class="ht-tab-num">[${index + 1}]</span>` +
        `<span class="ht-tab-title">${esc(tab.title || tab.id)}</span>` +
        `<span class="ht-tab-x" data-tab-close="${index}" role="button" aria-label="Remove tab" title="Remove tab">×</span>` +
      `</span>`;
    }).join('');
    const empty = state.tabs.length ? '' : '<span class="ht-tab-empty">no chats</span>';
    state.tabsEl.innerHTML = empty + tabs + '<span class="ht-tab-add" id="ht-tab-add" role="button" tabindex="0" title="New chat">[+] new</span>';
    const activeEl = state.tabsEl.querySelector('.ht-tab.active');
    if (activeEl) {
      const barRect = state.tabsEl.getBoundingClientRect();
      const tabRect = activeEl.getBoundingClientRect();
      if (tabRect.left < barRect.left) state.tabsEl.scrollLeft -= barRect.left - tabRect.left;
      else if (tabRect.right > barRect.right) state.tabsEl.scrollLeft += tabRect.right - barRect.right;
    }
  }

  function openTab(index) {
    const tab = state.tabs[index];
    if (!tab) return;
    if (tab.id === state.sessionId) {
      focusComposer();
      return;
    }
    closeOverlay();
    if (window.__HERMES_TUI_PREVIEW__) {
      focusComposer();
      return;
    }
    state.tabSwitchRequested = true;
    try { sessionStorage.setItem(TAB_SWITCH_KEY, '1'); } catch (_) {}
    const anchor = Array.from(document.querySelectorAll('a[href]')).find((a) => a.href === tab.href);
    if (anchor) anchor.click(); else location.href = tab.href;
  }

  function closeTab(index) {
    const tab = state.tabs[index];
    if (!tab) return;
    state.tabs.splice(index, 1);
    saveTabs();
    state.tabsSig = '';
    renderTabs();
    if (tab.id === state.sessionId) {
      if (state.tabs.length) openTab(Math.min(index, state.tabs.length - 1));
      else openNewChat();
    }
  }

  function findNativeNewChatControl() {
    const label = /^(开启新对话|新对话|新建对话|New chat)$/i;
    for (const span of document.querySelectorAll('body *')) {
      if (span.children.length || !label.test((span.textContent || '').trim())) continue;
      const control = span.closest('a, button, [role="button"], [tabindex="0"]') || span.parentElement;
      if (control) return control;
    }
    return null;
  }

  function openNewChat() {
    if (window.__HERMES_TUI_PREVIEW__) {
      window.__HERMES_TUI_PREVIEW__.newChat();
      closeOverlay();
      return;
    }
    if (location.pathname === '/' && sessionIdFromPage() === '') {
      closeOverlay();
      focusComposer();
      return;
    }
    const control = findNativeNewChatControl();
    if (control) {
      const before = location.href;
      control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      window.setTimeout(() => {
        if (location.href === before) location.href = 'https://chat.deepseek.com/';
      }, 700);
      return;
    }
    location.href = 'https://chat.deepseek.com/';
  }

  function setDeepThink(want) {
    const toggle = deepseekToggles().think;
    if (!toggle) {
      addLocal('DeepThink toggle not found', 'error');
      return;
    }
    if (toggle.classList.contains('ds-toggle-button--selected') !== !!want) toggle.click();
    window.setTimeout(() => refresh(true), 160);
  }

  function toggleSearch() {
    const toggle = deepseekToggles().search;
    if (!toggle) {
      addLocal('Search toggle not found', 'error');
      return;
    }
    toggle.click();
    window.setTimeout(() => refresh(true), 160);
  }

  // The frames were rendered offline from the credited 3D model. The built
  // userscript uses no WebGL, remote requests or model downloads at runtime.
  const WHALE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function restoreArtDelta(base, [bitmap, changes]) {
    let result = '', index = 0, change = 0;
    for (const entry of bitmap) {
      const bits = WHALE_ALPHABET.indexOf(entry);
      for (let bit = 0; bit < 6 && index < base.length; bit++, index++) {
        result += bits & (1 << bit) ? changes[change++] : base[index];
      }
    }
    return result;
  }
  function renderWhale(index, level = state.whaleBobLevel) {
    if (!state.whaleEl || !WHALE_FRAMES || !WHALE_FRAMES.frames.length) return;
    const [subject, variant] = state.whaleStyle.split('-');
    const animation = variant ? EXTRA_ART_FRAMES?.[subject] : WHALE_FRAMES;
    const style = variant || state.whaleStyle;
    if (!animation || !animation.frames.length) return;
    const frameIndex = index % animation.frames.length;
    const base = animation.frames[frameIndex];
    const delta = level === 2 ? null : animation.bobFrames[frameIndex][level < 2 ? level : level - 1];
    const frame = delta ? (style === 'color'
      ? { color: restoreArtDelta(base.color, delta.color), rgb: restoreArtDelta(base.rgb, delta.rgb) }
      : { ansi: restoreArtDelta(base.ansi, delta.ansi) }) : base;
    // Keep the character grid's box stable when glyph metrics vary by a
    // fraction of a pixel between frames.
    const columns = frame[style].indexOf('\n');
    const width = `calc(${columns}ch + 2em)`;
    if (state.whaleEl.style.width !== width) state.whaleEl.style.width = width;
    state.whaleFrame = index;
    state.whaleBobLevel = level;
    state.whaleEl.dataset.style = state.whaleStyle;
    state.whaleEl.dataset.frame = String(index);
    state.whaleEl.dataset.height = String(level);
    state.whaleEl.setAttribute('aria-label', variant ? 'Rotating DeepSeek logo character art' : 'Rotating whale character art');
    if (style !== 'color') {
      state.whaleEl.textContent = frame[style];
      return;
    }
    const glyphRows = frame.color.split('\n');
    const colorRows = frame.rgb.split('\n');
    let html = '';
    for (let y = 0; y < glyphRows.length; y++) {
      let previous = '', run = '';
      const flush = () => {
        if (run) html += previous ? `<span style="color:#${previous}">${esc(run)}</span>` : esc(run);
        run = '';
      };
      for (let x = 0; x < glyphRows[y].length; x++) {
        const glyph = glyphRows[y][x];
        let color = '';
        if (glyph !== ' ') {
          const code = (WHALE_ALPHABET.indexOf(colorRows[y][x * 2]) << 6) | WHALE_ALPHABET.indexOf(colorRows[y][x * 2 + 1]);
          color = ((code >> 8) & 15).toString(16) + ((code >> 4) & 15).toString(16) + (code & 15).toString(16);
        }
        if (color !== previous) { flush(); previous = color; }
        run += glyph;
      }
      flush();
      if (y < glyphRows.length - 1) html += '\n';
    }
    state.whaleEl.innerHTML = html;
  }

  function tickWhale() {
    if (!state.enabled || !state.whaleEl || document.hidden || !WHALE_FRAMES) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rect = state.whaleEl.getBoundingClientRect();
    const view = state.app.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom < view.top || rect.top > view.bottom) return;
    const now = performance.now();
    const index = reduced ? 0 : Math.floor((now - state.whaleEpoch) / WHALE_PERIOD_MS * WHALE_FRAMES.frames.length) % WHALE_FRAMES.frames.length;
    const level = state.busy && !reduced ? Math.round((1 - Math.sin((now - state.whaleBobEpoch) / WHALE_BOB_PERIOD_MS * 2 * Math.PI)) * 2) : 2;
    if (index !== state.whaleFrame || level !== state.whaleBobLevel) renderWhale(index, level);
  }

  function setWhaleStyle(style) {
    if (!Object.prototype.hasOwnProperty.call(WHALE_STYLES, style)) return;
    state.whaleStyle = style;
    try { localStorage.setItem(WHALE_STYLE_KEY, style); } catch (_) {}
    renderWhale(Math.max(0, state.whaleFrame));
    addLocal('art: ' + WHALE_STYLES[style], 'ok');
  }

  function openWhalePicker() {
    const items = Object.entries(WHALE_STYLES).map(([key, label]) => ({
      label,
      meta: (key === state.whaleStyle ? 'current · ' : '') + '/art-' + (key.includes('-') ? key : 'whale-' + key),
      search: label + ' ' + key,
      run: () => setWhaleStyle(key)
    }));
    openPicker({ title: 'Artwork', placeholder: 'Filter artwork and styles…', kind: 'artwork', items, onPick: item => item.run() });
  }

  function openChromaticPalettePicker() {
    const items = CHROMATIC_PALETTES.map((entry) => ({
      label: entry.name,
      meta: (entry.id === state.chromaticPalette ? 'current · ' : '') + '/blocks-palette-' + entry.id,
      search: entry.name + ' ' + entry.id,
      run: () => setChromaticPalette(entry.id)
    }));
    openPicker({
      title: 'Chromatic Palette',
      placeholder: 'Filter color templates…',
      kind: 'chromatic',
      items,
      onPick: (item) => item.run()
    });
  }

  function openModelPicker() {
    const current = deepseekToggles();
    const items = [
      {
        label: 'chat',
        meta: (current.thinkOn ? '' : 'current · ') + 'fast replies · DeepThink off',
        search: 'chat deepthink off fast',
        run: () => setDeepThink(false)
      },
      {
        label: 'deepthink',
        meta: (current.thinkOn ? 'current · ' : '') + 'reasoning · DeepThink on',
        search: 'deepthink reasoner deep think on',
        run: () => setDeepThink(true)
      }
    ];
    openPicker({
      title: 'Mode',
      placeholder: 'Filter DeepSeek modes…',
      kind: 'palette',
      items,
      onPick: (item) => item.run && item.run()
    });
  }

  function stopGeneration() {
    const stop = findStopButton();
    if (!stop) {
      addLocal('no generation to stop', 'warn');
      return;
    }
    stop.click();
  }

  function showChromaticStats() {
    const layer = state.chromaticLayer;
    if (!layer) {
      addLocal('chromatic layer is not ready', 'warn');
      return;
    }
    const histogram = layer.opacityHistogram;
    const percent = (value) => `${(value * 100).toFixed(1)}%`;
    const table = (section) => [
      '  idx   opacity  weight   count   actual',
      ...section.levels.map((level) =>
        `  ${String(level.index).padStart(3)}  ${level.opacity.toFixed(2).padStart(8)}  ${percent(level.weight).padStart(6)}  ${String(level.count).padStart(6)}  ${percent(level.ratio).padStart(7)}`
      )
    ].join('\n');
    const text = [
      `palette: ${histogram.paletteId}    active: ${histogram.active ? 'yes' : 'no'}`,
      `opacityContrast: ${histogram.config.opacityContrast.toFixed(2)}    visualEntropy: ${histogram.config.visualEntropy.toFixed(2)}`,
      `configured levels: ${histogram.config.opacityLevels.map((value) => value.toFixed(2)).join(', ')}`,
      '',
      `Generated blocks: ${histogram.generated.total}`,
      table(histogram.generated),
      '',
      `Visible blocks: ${histogram.visible.total}`,
      table(histogram.visible),
      '',
      'Generated = all cached blocks for the current target.',
      'Visible = blocks drawn in the last canvas frame.'
    ].join('\n');
    state.overlay = { type: 'stats' };
    const body = `<pre class="ht-help" tabindex="0">${esc(text)}</pre>`;
    state.overlaysEl.innerHTML = modalShell('Chromatic Opacity Histogram', '', body);
    const overlay = state.overlaysEl.querySelector('.ht-overlay');
    const modal = state.overlaysEl.querySelector('.ht-modal');
    overlay.addEventListener('mousedown', (event) => { if (event.target === overlay) closeOverlay(); });
    if (modal) {
      modal.tabIndex = -1;
      window.setTimeout(() => modal.querySelector('.ht-help')?.focus(), 0);
    }
  }

  function showHelp() {
    state.overlay = { type: 'help' };
    const text =
`<span class="h">&gt;_ d33p_s33k // terminal substrate</span>

<span class="a">Keys</span>
  Ctrl+K        command palette
  Ctrl+B        chats (also Ctrl+X, Alt+Shift+S)
  Alt+1..7      switch persistent chat tabs
  Alt+Shift+H   toggle the native DeepSeek UI
  Enter         send / run a command
  Shift+Enter   new line
  Esc           close this overlay

<span class="a">Commands</span>
${COMMAND_GROUPS.map((group) => {
      const lines = COMMANDS.filter((cmd) => cmd.group === group && !cmd.detail)
        .map((cmd) => '  ' + esc(cmd.command.padEnd(23)) + esc(cmd.meta));
      if (group === 'Color blocks') lines.push('  ' + esc('/blocks-palette-<id>'.padEnd(23)) + 'Select a palette by ID');
      return '<span class="a">' + esc(group) + '</span>\n' + lines.join('\n');
    }).join('\n\n')}

<span class="a">What it is</span>
  A DeepSeek web terminal substrate. It reads the active conversation and
  sends through DeepSeek's own composer. DeepThink and Web Search are
  mirrored from the native toggles. No separate API key is required.`;
    const body = `<pre class="ht-help" tabindex="0">${text}</pre>`;
    state.overlaysEl.innerHTML = modalShell('Help', '', body);
    const overlay = state.overlaysEl.querySelector('.ht-overlay');
    const modal = state.overlaysEl.querySelector('.ht-modal');
    overlay.addEventListener('mousedown', (event) => { if (event.target === overlay) closeOverlay(); });
    if (modal) {
      modal.tabIndex = -1;
      window.setTimeout(() => modal.querySelector('.ht-help')?.focus(), 0);
    }
  }

  // ── Command actions ──────────────────────────────────────────────────
  const COMMAND_GROUPS = ['Chats', 'Files', 'Artwork', 'Response', 'Color blocks', 'Interface'];
  const COMMANDS = [
    { command: '/new', group: 'Chats', meta: 'Start a new chat', run: openNewChat },
    { command: '/chats', group: 'Chats', meta: 'Browse chats loaded in the DeepSeek sidebar', run: openSessions },
    { command: '/attach', group: 'Files', meta: 'Open the DeepSeek file picker', run: openAttachPicker },
    { command: '/clear-files', group: 'Files', meta: 'Remove pending attachments from the composer', run: detachAllFiles },
    { command: '/art', group: 'Artwork', meta: 'Choose a rotating artwork and style', run: openWhalePicker },
    { command: '/art-whale-ansi', group: 'Artwork', meta: 'Whale character: ANSI Block Art', run: () => setWhaleStyle('ansi') },
    { command: '/art-whale-color', group: 'Artwork', meta: 'Whale character: color', run: () => setWhaleStyle('color') },
    { command: '/art-logo-ansi', group: 'Artwork', meta: 'DeepSeek logo: ANSI Block Art', run: () => setWhaleStyle('logo-ansi') },
    { command: '/art-logo-color', group: 'Artwork', meta: 'DeepSeek logo: color', run: () => setWhaleStyle('logo-color') },
    { command: '/mode', group: 'Response', meta: 'Choose Chat or DeepThink mode', run: openModelPicker },
    { command: '/think', group: 'Response', meta: 'Toggle DeepThink reasoning', run: () => setDeepThink(!deepseekToggles().thinkOn) },
    { command: '/search', group: 'Response', meta: 'Toggle DeepSeek Web Search', run: toggleSearch },
    { command: '/stop', group: 'Response', meta: 'Stop the current response', run: stopGeneration },
    { command: '/blocks', group: 'Color blocks', meta: 'Toggle blocks during response streaming', run: () => setBlocks(!state.blocks) },
    { command: '/blocks-all', group: 'Color blocks', meta: 'Debug: replace text with blocks that stay on', run: () => setBlockHold(!state.chromaticLayer?.holdAll) },
    { command: '/blocks-play', group: 'Color blocks', meta: 'Debug: replay prompt/context block flow', run: toggleBlockPlayback },
    { command: '/blocks-stats', group: 'Color blocks', meta: 'Debug: opacity level histogram', run: showChromaticStats },
    { command: '/blocks-palette', group: 'Color blocks', meta: 'Choose the color-block palette', run: openChromaticPalettePicker },
    ...CHROMATIC_PALETTES.map((entry) => ({
      command: `/blocks-palette-${entry.id}`,
      group: 'Color blocks', detail: true,
      meta: `Color-block palette: ${entry.name}`,
      run: () => setChromaticPalette(entry.id)
    })),
    { command: '/refresh', group: 'Interface', meta: 'Re-read the current DeepSeek conversation', run: () => refresh(true) },
    { command: '/native', group: 'Interface', meta: 'Hide the overlay and show native DeepSeek', run: () => setEnabled(false) },
    { command: '/help', group: 'Interface', meta: 'Show keyboard shortcuts and commands', run: showHelp }
  ];
  // Earlier names continue to work without cluttering the picker or suggestions.
  const COMMAND_ALIASES = {
    '/sessions': '/chats', '/detach': '/clear-files', '/model': '/mode',
    '/redraw': '/refresh', '/quit': '/native',
    '/art-ansi': '/art-whale-ansi', '/art-color': '/art-whale-color',
    '/palette': '/blocks-palette',
    ...Object.fromEntries(CHROMATIC_PALETTES.map((entry) => [`/palette-${entry.id}`, `/blocks-palette-${entry.id}`]))
  };

  function runCommand(text) {
    const cmd = String(text || '').trim().split(/\s+/)[0];
    const canonical = COMMAND_ALIASES[cmd] || cmd;
    const found = COMMANDS.find((item) => item.command === canonical);
    if (!found) {
      addLocal(`unknown command: ${cmd} — try /help`, 'warn');
      state.inputEl.value = '';
      autoGrow();
      hideSuggestions();
      return true;
    }
    state.inputEl.value = '';
    autoGrow();
    hideSuggestions();
    try { found.run(); } catch (err) { addLocal('action failed: ' + (err && err.message ? err.message : String(err)), 'error'); }
    return true;
  }

  // ── Slash command suggestions ────────────────────────────────────────
  function updateSuggestions() {
    if (!state.inputEl || state.overlay) return;
    const value = state.inputEl.value;
    if (!/^\/[^\s]*$/.test(value)) {
      state.suggestions = [];
      state.suggestionIndex = 0;
      renderSuggestions();
      return;
    }
    const query = value.toLowerCase();
    state.suggestions = COMMANDS.filter((cmd) => (!cmd.detail || query.startsWith('/blocks-palette-')) && cmd.command.toLowerCase().startsWith(query)).slice(0, 8);
    state.suggestionIndex = clamp(state.suggestionIndex, 0, Math.max(0, state.suggestions.length - 1));
    renderSuggestions();
  }

  function renderSuggestions() {
    if (!state.suggestEl) return;
    if (!state.suggestions.length) {
      state.suggestEl.hidden = true;
      state.suggestEl.innerHTML = '';
      return;
    }
    state.suggestEl.hidden = false;
    state.suggestEl.innerHTML = state.suggestions.map((cmd, i) =>
      `<div class="ht-suggest-row ${i === state.suggestionIndex ? 'selected' : ''}" data-index="${i}" role="option">` +
        `<span class="marker">${i === state.suggestionIndex ? '▸' : ' '}</span>` +
        `<span class="cmd">${esc(cmd.command)}</span>` +
        `<span class="meta">${esc(cmd.meta)}</span>` +
      `</div>`
    ).join('');
  }

  function hideSuggestions() {
    if (!state.suggestEl) return;
    if (!state.suggestions.length) return;
    state.suggestions = [];
    state.suggestionIndex = 0;
    state.suggestEl.hidden = true;
    state.suggestEl.innerHTML = '';
  }

  function applySuggestion(index) {
    const cmd = state.suggestions[index];
    if (!cmd) return;
    state.inputEl.value = cmd.command;
    autoGrow();
    hideSuggestions();
    state.inputEl.focus();
    const end = state.inputEl.value.length;
    try { state.inputEl.setSelectionRange(end, end); } catch (_) {}
  }

  // ── Composer ────────────────────────────────────────────────────────
  function autoGrow() {
    const input = state.inputEl;
    if (!input || input.hidden) return;
    input.style.height = 'auto';
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    input.style.height = Math.min(input.scrollHeight, Math.round(viewportHeight * 0.3)) + 'px';
  }

  function onComposerInput() {
    autoGrow();
    updateSuggestions();
  }

  function onComposerKeydown(event) {
    if (event.isComposing) return;
    const input = state.inputEl;
    if (!input) return;
    const value = input.value;

    if (state.suggestions.length) {
      if (event.key === 'ArrowDown') { event.preventDefault(); state.suggestionIndex = (state.suggestionIndex + 1) % state.suggestions.length; renderSuggestions(); return; }
      if (event.key === 'ArrowUp') { event.preventDefault(); state.suggestionIndex = (state.suggestionIndex - 1 + state.suggestions.length) % state.suggestions.length; renderSuggestions(); return; }
      if (event.key === 'Tab') { event.preventDefault(); applySuggestion(state.suggestionIndex); return; }
      if (event.key === 'Escape') { event.preventDefault(); hideSuggestions(); return; }
      if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        if (/^\/\S+$/.test(value)) runCommand(value);
        else applySuggestion(state.suggestionIndex);
        return;
      }
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      submitComposer();
      return;
    }

    if (event.key === 'Escape') {
      // Close overlays is handled globally; here it only dismisses inline suggestions.
      hideSuggestions();
    }
  }

  async function submitComposer() {
    if (!state.inputEl || state.sending) return;
    const text = state.inputEl.value;
    const hasText = !!text.trim();
    const attached = pendingAttachments();
    if (!hasText && !attached.length) return;
    if (/^\//.test(text.trim())) {
      runCommand(text);
      return;
    }
    if (findStopButton()) {
      addLocal('a response is still generating — use /stop to interrupt', 'warn');
      return;
    }
    state.sending = true;
    try {
      const ok = hasText ? await sendToNative(text) : await sendAttachmentsOnly();
      if (!ok) {
        focusComposer();
        return;
      }
      state.inputEl.value = '';
      autoGrow();
      hideSuggestions();
      state.follow = !!state.scrollEl &&
        state.scrollEl.scrollHeight - state.scrollEl.scrollTop - state.scrollEl.clientHeight < 2;
      window.setTimeout(focusComposer, 0);
      window.setTimeout(() => {
        refresh();
      }, 1100);
    } finally {
      state.sending = false;
    }
  }

  // ── Keyboard and scroll ─────────────────────────────────────────────
  let resizeFrame = 0;
  function onViewportResize() {
    if (!state.enabled || !state.built) return;
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      autoGrow();
      fitStatus();
      if (state.follow && state.scrollEl) {
        state.scrollEl.scrollTop = state.scrollEl.scrollHeight;
      }
    });
  }

  function onGlobalKeydown(event) {
    if (event.isComposing) return;
    const altH = event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && (event.code === 'KeyH' || String(event.key).toLowerCase() === 'h');
    if (altH) {
      event.preventDefault();
      event.stopPropagation();
      setEnabled(!state.enabled);
      return;
    }
    if (!state.enabled) return;
    const key = String(event.key || '').toLowerCase();
    const ctrl = event.ctrlKey && !event.altKey && !event.metaKey;
    if (ctrl && key === 'k') {
      event.preventDefault();
      event.stopPropagation();
      if (!state.overlay) openPalette();
      return;
    }
    if ((ctrl && key === 'b') || (ctrl && key === 'x') || (event.altKey && event.shiftKey && !event.ctrlKey && event.code === 'KeyS')) {
      event.preventDefault();
      event.stopPropagation();
      if (!state.overlay) openSessions();
      return;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && /^[1-9]$/.test(String(event.key))) {
      const tabIndex = Number(event.key) - 1;
      if (state.tabs[tabIndex]) {
        event.preventDefault();
        event.stopPropagation();
        openTab(tabIndex);
        return;
      }
    }
    if (event.key === 'Escape') {
      if (state.overlay) {
        event.preventDefault();
        event.stopPropagation();
        closeOverlay();
      } else if (state.suggestions.length) {
        event.preventDefault();
        hideSuggestions();
      }
    }
  }

  let scrollTimer = 0;
  function onScroll() {
    if (state.suppressScroll) return;
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      if (!state.scrollEl) return;
      const gap = state.scrollEl.scrollHeight - state.scrollEl.scrollTop - state.scrollEl.clientHeight;
      state.follow = gap < 80;
    }, 40);
  }

  window.requestAnimationFrame(() => {
    build();
  });

  // Small public handle for debugging and local preview tests.
  window.__hermesTui = {
    state,
    refresh,
    tickWhale,
    openPalette,
    openSessions,
    openAttachPicker,
    pendingAttachments,
    openTab,
    setEnabled: (enabled) => setEnabled(!!enabled),
    setBlocks: (enabled) => setBlocks(!!enabled),
    setBlockHold: (enabled) => setBlockHold(!!enabled),
    setBlockRate: (rate) => setBlockRate(rate),
    setChromaticPalette: (id) => setChromaticPalette(id),
    getChromaticRenderConfig: () => state.chromaticLayer?.renderConfig || null,
    setChromaticRenderConfig: (config) => state.chromaticLayer?.setRenderConfig(config),
    getChromaticHistogram: () => state.chromaticLayer?.opacityHistogram || null,
    version: VERSION,
    katexVersion: KATEX_VERSION
  };
})();
