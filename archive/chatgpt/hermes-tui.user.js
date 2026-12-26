// ==UserScript==
// @name         Hermes TUI for ChatGPT
// @namespace    local.hermes-tui
// @version      0.1.3
// @description  Hermes Agent TUI look with a gpt-skin-style surface for ChatGPT
// @match        https://chatgpt.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window) return;
  if (document.getElementById('hermes-tui-host')) return;

  // ── Hermes Agent TUI reference constants ─────────────────────────────
  const HOST_ID = 'hermes-tui-host';
  const STORE_ENABLED = 'hermesTui.enabled.v1';
  const VERSION = '0.1.3';

  const C = {
    bg: '#101014',
    surface: '#1a1a2e',
    activeRow: '#333355',
    selection: '#3a3a55',
    primary: '#FFD700',
    accent: '#FFBF00',
    border: '#CD7F32',
    text: '#FFF8DC',
    prompt: '#FFF8DC',
    label: '#DAA520',
    muted: '#CC9B1F',
    status: '#C0C0C0',
    statusGood: '#8FBC8F',
    statusWarn: '#FFD700',
    statusBad: '#FF8C00',
    statusCritical: '#FF6B6B',
    error: '#ef5350',
    ok: '#4caf50',
    listFade: '#E6D6A8',
    shellDollar: '#4dabf7'
  };

  const LOGO_ART = [
    '██╗  ██╗███████╗██████╗ ███╗   ███╗███████╗███████╗       █████╗  ██████╗ ███████╗███╗   ██╗████████╗',
    '██║  ██║██╔════╝██╔══██╗████╗ ████║██╔════╝██╔════╝      ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝',
    '███████║█████╗  ██████╔╝██╔████╔██║█████╗  ███████╗█████╗███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   ',
    '██╔══██║██╔══╝  ██╔══██╗██║╚██╔╝██║██╔══╝  ╚════██║╚════╝██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   ',
    '██║  ██║███████╗██║  ██║██║ ╚═╝ ██║███████╗███████║      ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   ',
    '╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚══════╝╚══════╝      ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   '
  ];

  const CADUCEUS_ART = [
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⡀⠀⣀⣀⠀⢀⣀⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⢀⣠⣴⣾⣿⣿⣇⠸⣿⣿⠇⣸⣿⣿⣷⣦⣄⡀⠀⠀⠀⠀⠀⠀',
    '⠀⢀⣠⣴⣶⠿⠋⣩⡿⣿⡿⠻⣿⡇⢠⡄⢸⣿⠟⢿⣿⢿⣍⠙⠿⣶⣦⣄⡀⠀',
    '⠀⠀⠉⠉⠁⠶⠟⠋⠀⠉⠀⢀⣈⣁⡈⢁⣈⣁⡀⠀⠉⠀⠙⠻⠶⠈⠉⠉⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣴⣿⡿⠛⢁⡈⠛⢿⣿⣦⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠿⣿⣦⣤⣈⠁⢠⣴⣿⠿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠉⠻⢿⣿⣦⡉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢷⣦⣈⠛⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣴⠦⠈⠙⠿⣦⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠸⣿⣤⡈⠁⢤⣿⠇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠛⠷⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠑⢶⣄⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠁⢰⡆⠈⡿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠳⠈⣡⠞⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
    '⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀'
  ];

  const LOGO_GRADIENT = [C.primary, C.primary, C.accent, C.accent, C.border, C.border];
  const CADUCEUS_GRADIENT = [
    C.border, C.border, C.accent, C.accent, C.primary, C.primary,
    C.accent, C.accent, C.border, C.border, C.muted, C.muted, C.muted, C.muted, C.muted
  ];

  const FACES = ['(｡•́︿•̀｡)', '(◔_◔)', '(¬‿¬)', '( •_•)>⌐■-■', '(⌐■_■)', '(´･_･`)', '◉_◉', '(°ロ°)', '( ˘⌣˘)♡', 'ヽ(>∀<☆)☆', '٩(๑❛ᴗ❛๑)۶', '(⊙_⊙)', '(¬_¬)', '( ͡° ͜ʖ ͡°)', 'ಠ_ಠ'];
  const VERBS = ['pondering', 'contemplating', 'musing', 'cogitating', 'ruminating', 'deliberating', 'mulling', 'reflecting', 'processing', 'reasoning', 'analyzing', 'computing', 'synthesizing', 'formulating', 'brainstorming'];
  const PLACEHOLDERS = [
    'Ask me anything…',
    'Try "explain this codebase"',
    'Try "/help" for commands',
    'Try "refactor the auth module"',
    'Try "write a test for…"',
    'Try "how does the config loader work?"'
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

  // ── State ────────────────────────────────────────────────────────────
  const state = {
    enabled: localStorage.getItem(STORE_ENABLED) !== '0',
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
    messages: [],
    signature: '',
    localRows: [],
    title: '',
    sessionId: '',
    cwd: '~/chatgpt',
    busy: false,
    busySince: 0,
    startedAt: Date.now(),
    sending: false,
    follow: true,
    firstRender: true,
    suppressScroll: false,
    overlay: null,
    picker: null,
    suggestions: [],
    suggestionIndex: 0,
    syncTimer: 0,
    observer: null,
    refreshTimer: 0,
    url: location.href,
    model: 'ChatGPT'
  };

  // ── Native ChatGPT adapter ───────────────────────────────────────────
  function isShown(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest && el.closest(`#${HOST_ID}`)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function activeConversationRoot() {
    const match = location.pathname.match(/\/c\/([\w-]+)/);
    if (match) {
      const exact = document.querySelector(`[data-chatgpt-conversation-selection-target="${match[1]}"]`);
      if (exact) return exact;
    }

    const thread = Array.from(document.querySelectorAll('[data-thread-user-message-navigation-content="true"]'))
      .find(isShown);
    if (thread) return thread;

    const target = Array.from(document.querySelectorAll('[data-chatgpt-conversation-selection-target]'))
      .find(isShown);
    return target || null;
  }

  function sessionIdFromPage() {
    const match = location.pathname.match(/\/c\/([\w-]+)/);
    if (match) return match[1];
    const root = activeConversationRoot();
    const holder = root && (root.hasAttribute('data-chatgpt-conversation-selection-target')
      ? root
      : root.querySelector('[data-chatgpt-conversation-selection-target]'));
    const target = holder && holder.getAttribute('data-chatgpt-conversation-selection-target');
    return target && target !== 'local-chatgpt' ? target : '';
  }

  function nativeTitle() {
    const raw = norm(document.title).trim();
    if (!raw || /^ChatGPT$/i.test(raw)) return '';
    return raw.replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim();
  }

  function getLegacyMessageNodes(root) {
    const scope = root || document;
    return Array.from(scope.querySelectorAll('[data-message-author-role="assistant"], [data-message-author-role="user"]'));
  }

  function getNativeMessageNodes() {
    const root = activeConversationRoot();
    let nodes = [];
    const selector = '[data-user-message-bubble="true"], [data-chatgpt-assistant-response]';

    if (root) nodes = Array.from(root.querySelectorAll(selector));
    if (!nodes.length) nodes = Array.from(document.querySelectorAll(selector)).filter(isShown);
    if (nodes.length) return { kind: 'modern', nodes };

    const legacy = getLegacyMessageNodes(root).filter(isShown);
    return { kind: 'legacy', nodes: legacy.length ? legacy : getLegacyMessageNodes(root) };
  }

  function modernMessageParts(node) {
    const user = node.matches('[data-user-message-bubble="true"]');
    if (user) {
      return {
        role: 'user',
        plain: true,
        contentEl: node.querySelector('.whitespace-pre-wrap') || node
      };
    }
    return {
      role: 'assistant',
      plain: false,
      contentEl:
        node.querySelector('[data-markdown-text-style="assistant-message"]') ||
        node.querySelector('[data-markdown-copy="contents"]') ||
        node
    };
  }

  function legacyMessageParts(node) {
    return {
      role: node.getAttribute('data-message-author-role') || 'assistant',
      plain: (node.getAttribute('data-message-author-role') || 'assistant') === 'user',
      contentEl: node.querySelector('.markdown') || node.querySelector('[data-message-author-role] > div') || node
    };
  }

  function shouldSkipNode(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'TEMPLATE', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'IMG', 'VIDEO', 'AUDIO'].includes(tag)) return true;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
    if (el.classList && (el.classList.contains('sr-only') || el.classList.contains('print:group-data-[print-formatting]/conversation-print:sr-only'))) return true;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
    // `display: contents` elements have no client rects themselves yet their
    // children are visible (new ChatGPT wraps heading text in one of these).
    if (style.display !== 'contents' && el.getClientRects().length === 0) return true;
    return false;
  }

  // Convert the rendered assistant DOM into a small Markdown string. The
  // renderer below understands headings, lists, emphasis, links, inline code
  // and fenced code blocks.
  function domToMarkdown(root) {
    const parts = [];
    const text = (node, inList) => {
      if (!node) return '';
      if (node.nodeType === 3) return norm(node.nodeValue);
      if (node.nodeType !== 1) return '';
      const el = node;
      if (shouldSkipNode(el)) return '';
      const tag = el.tagName;
      if (tag === 'BR') return '\n';
      // New ChatGPT (DIL) renders fenced code as a CodeMirror component with
      // data-code-block; it has no <pre> and its visible chrome is not code.
      if (el.matches('[data-code-block="true"], [data-markdown-copy="code-block"]')) {
        const lineEls = Array.from(el.querySelectorAll('.cm-line'));
        const copyAttr = el.querySelector('[data-chatgpt-copy-code]');
        const copied = copyAttr ? copyAttr.getAttribute('data-chatgpt-copy-code') : null;
        const code = copied != null
          ? norm(copied).replace(/\n$/, '')
          : lineEls.length
            ? lineEls.map((line) => norm(line.textContent || '')).join('\n')
            : norm(el.innerText || el.textContent || '').replace(/\n$/, '');
        const lang = el.getAttribute('data-language') || (el.querySelector('[data-language]')?.getAttribute('data-language')) || '';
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
      if (tag === 'A') {
        const body = textChildren(el, inList);
        const href = el.getAttribute('href') || '';
        return /^https?:\/\//i.test(href) ? `[${body}](${href})` : body;
      }
      if (/^H[1-6]$/.test(tag)) return '\n' + '#'.repeat(Number(tag[1])) + ' ' + textChildren(el, inList) + '\n\n';
      if (tag === 'P') return textChildren(el, inList) + '\n\n';
      if (tag === 'UL' || tag === 'OL') {
        const items = Array.from(el.children).filter((child) => child.tagName === 'LI');
        const lines = items.map((li, i) => {
          const prefix = tag === 'OL' ? `${i + 1}. ` : '- ';
          return prefix + norm(li.innerText || li.textContent || '').replace(/\n+/g, ' ').trim();
        });
        return '\n' + lines.join('\n') + '\n\n';
      }
      if (tag === 'BLOCKQUOTE') {
        return '\n' + textChildren(el, inList).split('\n').map((l) => '> ' + l).join('\n') + '\n\n';
      }
      if (tag === 'HR') return '\n---\n\n';
      if (tag === 'TABLE') {
        const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
          Array.from(tr.children).map((cell) => norm(cell.innerText || cell.textContent || '').replace(/\s+/g, ' ').trim()).join(' │ ')
        );
        return '\n' + rows.join('\n') + '\n\n';
      }
      if (tag === 'LI') return '\n- ' + textChildren(el, inList) + '\n';
      return textChildren(el, inList);
    };
    const textChildren = (node, inList) => Array.from(node.childNodes || []).map((child) => text(child, inList)).join('');
    const value = text(root, false);
    return norm(value).replace(/\n{4,}/g, '\n\n\n').replace(/[ \t]+\n/g, '\n').trim();
  }

  const inlineFormat = (raw) => esc(raw)
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  function codeBlockHtml(code, lang) {
    const clean = norm(code).replace(/\n$/, '');
    const lines = clean ? clean.split('\n').length : 0;
    return `<div class="ht-code"><div class="ht-code-head"><span>${esc(lang || 'text')}</span><span>${lines} ${lines === 1 ? 'line' : 'lines'}</span></div><pre><code>${esc(clean)}</code></pre></div>`;
  }

  function markdownTextHtml(md) {
    const lines = norm(md).split('\n');
    let html = '';
    let listType = '';
    let listItems = [];
    let paragraph = [];

    const flushList = () => {
      if (!listItems.length) return;
      const tag = listType === 'ol' ? 'ol' : 'ul';
      html += `<${tag}>${listItems.map((li) => `<li>${inlineFormat(li)}</li>`).join('')}</${tag}>`;
      listItems = [];
      listType = '';
    };
    const flushParagraph = () => {
      if (!paragraph.length) return;
      html += `<p>${paragraph.map((line) => inlineFormat(line)).join('<br>')}</p>`;
      paragraph = [];
    };

    for (const raw of lines) {
      const line = raw.replace(/\s+$/g, '');
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      const bullet = line.match(/^[-*•]\s+(.*)$/);
      const numbered = line.match(/^(\d+)\.\s+(.*)$/);
      if (!line.trim()) {
        flushParagraph(); flushList(); continue;
      }
      if (heading) {
        flushParagraph(); flushList();
        const level = Math.min(6, heading[1].length);
        html += `<h${level}>${inlineFormat(heading[2])}</h${level}>`;
        continue;
      }
      if (bullet || numbered) {
        flushParagraph();
        const type = bullet ? 'ul' : 'ol';
        if (listType && listType !== type) flushList();
        listType = type;
        listItems.push(bullet ? bullet[1] : numbered[2]);
        continue;
      }
      if (line.startsWith('> ')) {
        flushParagraph(); flushList();
        html += `<blockquote>${inlineFormat(line.slice(2))}</blockquote>`;
        continue;
      }
      if (/^---+$/.test(line.trim())) {
        flushParagraph(); flushList();
        html += '<hr>';
        continue;
      }
      flushList();
      paragraph.push(line);
    }
    flushParagraph(); flushList();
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
    const selectors = [
      '[data-testid="stop-button"]',
      '[data-testid="composer-stop-button"]',
      'button[aria-label*="Stop"]',
      'button[aria-label*="停止"]',
      'button[aria-label*="중지"]'
    ];
    return Array.from(document.querySelectorAll(selectors.join(','))).some((btn) => {
      if (btn.closest && btn.closest(`#${HOST_ID}`)) return false;
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return false;
      return isShown(btn);
    });
  }

  function collectNativeMessages() {
    const { kind, nodes } = getNativeMessageNodes();
    const out = [];
    for (const node of nodes) {
      if (!node || !isShown(node)) continue;
      const parts = kind === 'modern' ? modernMessageParts(node) : legacyMessageParts(node);
      let md = '';
      let plain = '';
      if (kind === 'modern' && parts.plain) {
        plain = norm(parts.contentEl.innerText || parts.contentEl.textContent || '').trim();
        md = plain;
      } else {
        md = domToMarkdown(parts.contentEl);
        if (!md) md = norm(parts.contentEl.innerText || parts.contentEl.textContent || '').trim();
        plain = md;
      }
      if (!plain.trim()) continue;
      out.push({ role: parts.role, content: md, plain });
    }
    return out;
  }

  function currentSessionState() {
    const title = nativeTitle();
    let id = sessionIdFromPage();
    if (id && id.length > 8) id = id.slice(0, 8);
    return {
      title,
      sessionId: id || 'new',
      cwd: `~/chatgpt/${id || 'new'}`
    };
  }

  function nativeSessions() {
    const result = [];
    const seen = new Set();
    for (const a of document.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href') || '';
      if (!/^(\/c\/|https:\/\/chatgpt\.com\/c\/)/.test(href)) continue;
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
    const selectors = [
      '#prompt-textarea',
      'form[data-chatgpt-composer] [contenteditable="true"]',
      '.ProseMirror[contenteditable="true"]',
      'textarea#mobile-composer-prompt',
      'textarea[name="prompt"]'
    ];
    const seen = new Set();
    const candidates = [];
    for (const selector of selectors) {
      let list = [];
      try { list = document.querySelectorAll(selector); } catch (_) {}
      for (const el of list) {
        if (seen.has(el)) continue;
        seen.add(el);
        if (isShown(el)) candidates.unshift(el);
        else candidates.push(el);
      }
    }
    return candidates;
  }

  function findComposer() {
    return composerCandidates()[0] || null;
  }

  function findSendButton(from) {
    const form = from && from.closest ? from.closest('form') : null;
    const selectors = [
      'button[type="submit"]',
      '[data-testid="send-button"]',
      'button[aria-label*="Send"]',
      'button[aria-label*="发送"]',
      'button[aria-label*="보내기"]'
    ];
    if (form) {
      for (const sel of selectors) {
        const el = form.querySelector(sel);
        if (el) return el;
      }
    }
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && (!el.closest || !el.closest(`#${HOST_ID}`))) return el;
    }
    return null;
  }

  function findStopButton() {
    return Array.from(document.querySelectorAll('[data-testid="stop-button"], [data-testid="composer-stop-button"], button[aria-label*="Stop"], button[aria-label*="停止"], button[aria-label*="중지"]'))
      .find((el) => !(el.closest && el.closest(`#${HOST_ID}`)) && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && isShown(el)) || null;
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

  async function waitForSendButton(from) {
    const start = Date.now();
    for (;;) {
      const btn = findSendButton(from);
      if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') return btn;
      if (Date.now() - start > 5000) return btn || null;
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
      addLocal('not sent: native composer not found', 'error');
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
      const stillHolding = squash(pm.textContent).includes(squash(text));
      const stop = findStopButton();
      if (stillHolding && !stop) {
        const button = findSendButton(pm);
        if (button && !button.disabled) {
          button.click();
          return;
        }
      }
      if (how === 'button' && stillHolding) addLocal('send not confirmed by ChatGPT', 'warn');
    }, 1700);
  }

  function focusComposer() {
    if (!state.enabled || !state.inputEl) return;
    try { state.inputEl.focus({ preventScroll: true }); } catch (_) { state.inputEl.focus(); }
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
      position: fixed; inset: 0; z-index: 2147483647; pointer-events: auto;
      background: var(--bg); color: var(--text);
      font-family: "JetBrains Mono", "JetBrains Mono NL", "Fira Code", Menlo, Consolas, "DejaVu Sans Mono", monospace;
      font-size: 14px; line-height: 1.42; letter-spacing: 0; text-rendering: geometricPrecision;
      font-variant-ligatures: none; display: flex; flex-direction: column; overflow: hidden;
      --glyph-font: "DejaVu Sans Mono", "Noto Sans Mono", monospace;
    }
    .ht-app button, .ht-app input, .ht-app textarea { font: inherit; }
    .ht-app[hidden] { display: none; }
    .ht-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 14px 26px 6px; scrollbar-width: thin; scrollbar-color: var(--border) transparent; overscroll-behavior: contain; }
    .ht-scroll::-webkit-scrollbar { width: 8px; }
    .ht-scroll::-webkit-scrollbar-thumb { background: var(--border); border: 2px solid var(--bg); border-radius: 0; }
    .ht-scroll::-webkit-scrollbar-track { background: transparent; }
    .ht-stream { min-width: 0; width: 100%; }
    .ht-banner { margin: 0 0 10px; }
    .ht-logo { margin: 0; white-space: pre; overflow: hidden; font-family: inherit; font-size: clamp(7px, 0.98vw, 14px); line-height: 1.06; font-weight: 400; }
    .ht-tagline { color: var(--muted); margin: 5px 0 0; white-space: pre-wrap; }
    .ht-compact { display: none; font-weight: 700; color: var(--primary); margin-bottom: 8px; }
    .ht-compact span { color: var(--muted); font-weight: 400; }
    .ht-panel { border: 1px solid var(--border); border-radius: 7px; padding: 15px 20px 13px; margin: 11px 0 18px; display: grid; grid-template-columns: minmax(0, 34ch) minmax(0, 1fr); column-gap: 3ch; align-items: start; }
    .ht-hero { min-width: 0; }
    .ht-caduceus { margin: 0; white-space: pre; font-family: inherit; font-size: 1em; line-height: 1.06; overflow: hidden; }
    .ht-hero-model { margin-top: 0.55em; color: var(--accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-hero-model .muted, .ht-muted { color: var(--muted); }
    .ht-hero-path { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-session { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-info { min-width: 0; padding-top: 2px; }
    .ht-panel-title { text-align: center; font-weight: 700; color: var(--primary); margin: 0 0 0.85ch; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-panel-title .muted { color: var(--muted); font-weight: 400; }
    details.ht-acc { margin: 0 0 8px; }
    details.ht-acc > summary { list-style: none; display: flex; align-items: baseline; gap: 1ch; cursor: pointer; color: var(--accent); font-weight: 700; outline: none; user-select: none; }
    details.ht-acc > summary::-webkit-details-marker { display: none; }
    details.ht-acc > summary::before { content: '▸'; color: var(--accent); font-weight: 400; }
    details.ht-acc[open] > summary::before { content: '▾'; }
    details.ht-acc > summary:focus-visible { outline: 1px solid var(--accent); outline-offset: 2px; }
    .ht-acc-count, .ht-acc-suffix { color: var(--muted); font-weight: 400; }
    .ht-acc-body { padding: 2px 0 0; }
    .ht-tool-row { color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-tool-row .k { color: var(--label); }
    .ht-tool-row .v { color: var(--fade); }
    .ht-panel-summary { margin-top: 3px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-panel-summary .muted { color: var(--muted); }
    .ht-messages { min-width: 0; }
    .ht-msg { display: grid; grid-template-columns: 2ch 1fr; column-gap: 1ch; align-items: start; margin: 0 0 9px; }
    .ht-glyph { font-family: var(--glyph-font); font-weight: 700; color: var(--label); user-select: none; white-space: pre; }
    .ht-msg.user .ht-body { color: var(--label); white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-msg.assistant .ht-glyph { color: var(--accent); font-weight: 400; }
    .ht-msg.assistant .ht-body { color: var(--text); min-width: 0; }
    .ht-msg.system .ht-glyph { color: var(--muted); font-weight: 400; }
    .ht-msg.system .ht-body { color: var(--muted); white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-msg.system.error .ht-body { color: var(--critical); }
    .ht-msg.system.warn .ht-body { color: var(--warn); }
    .ht-msg.system.ok .ht-body { color: var(--good); }
    .ht-turn-divider { color: var(--border); white-space: pre; margin: -2px 0 8px; user-select: none; }
    .ht-body p { margin: 0 0 0.65em; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-body p:last-child { margin-bottom: 0; }
    .ht-body ul, .ht-body ol { margin: 0.15em 0 0.75em; padding-left: 2.2ch; list-style: none; }
    .ht-body li { margin: 0 0 0.16em; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ht-body ul > li::before { content: '• '; color: var(--accent); margin-left: -2.2ch; }
    .ht-body ol { counter-reset: hitem; }
    .ht-body ol > li { counter-increment: hitem; }
    .ht-body ol > li::before { content: counter(hitem) '. '; color: var(--accent); margin-left: -2.2ch; }
    .ht-body h1, .ht-body h2, .ht-body h3, .ht-body h4, .ht-body h5, .ht-body h6 { margin: 0.1em 0 0.4em; font-size: 1em; font-weight: 700; color: var(--text); line-height: 1.3; }
    .ht-body h1 { color: var(--primary); }
    .ht-body h2, .ht-body h3 { color: var(--text); }
    .ht-body strong { color: var(--text); font-weight: 700; }
    .ht-body em { color: var(--fade); font-style: italic; }
    .ht-body code { color: var(--accent); background: var(--surface); padding: 0 0.3ch; border-radius: 2px; }
    .ht-body a { color: var(--blue); text-decoration: underline; text-underline-offset: 2px; }
    .ht-body blockquote { margin: 0.2em 0 0.7em; padding-left: 1.2ch; border-left: 2px solid var(--border); color: var(--muted); white-space: pre-wrap; }
    .ht-body hr { border: 0; border-top: 1px solid var(--border); margin: 0.5em 0; }
    .ht-code { border: 1px solid var(--border); background: var(--surface); margin: 0.4em 0 0.8em; min-width: 0; }
    .ht-code-head { display: flex; justify-content: space-between; gap: 2ch; padding: 3px 8px; color: var(--muted); border-bottom: 1px solid var(--border); font-size: 0.9em; }
    .ht-code pre { margin: 0; padding: 8px 10px; overflow-x: auto; white-space: pre; tab-size: 2; color: var(--text); font-family: inherit; }
    .ht-code code { background: transparent; padding: 0; color: var(--text); }
    .ht-footer { position: relative; flex: 0 0 auto; padding: 2px 26px 14px; background: var(--bg); }
    .ht-status { display: flex; align-items: baseline; min-width: 0; white-space: nowrap; overflow: hidden; padding-top: 3px; }
    .ht-rule { color: var(--border); }
    .ht-status .ht-spacer { flex: 1 1 auto; min-width: 2ch; }
    .ht-status .ht-right { color: var(--label); overflow: hidden; text-overflow: ellipsis; max-width: 48%; }
    .ht-status .ht-right.title { color: var(--accent); font-weight: 700; }
    .ht-status .ht-status-text { color: var(--good); }
    .ht-status .ht-status-text.busy { color: var(--warn); }
    .ht-composer { display: flex; align-items: flex-start; gap: 1ch; min-height: 1.45em; margin-top: 2px; }
    .ht-prompt { font-family: var(--glyph-font); color: var(--prompt); font-weight: 700; white-space: pre; flex: 0 0 auto; user-select: none; }
    #ht-input { flex: 1 1 auto; min-width: 0; width: 100%; resize: none; border: 0; outline: 0; margin: 0; padding: 0; background: transparent; color: var(--text); caret-color: var(--accent); line-height: 1.42; min-height: 1.42em; max-height: 30vh; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere; scrollbar-width: thin; }
    #ht-input::placeholder { color: var(--muted); opacity: 0.9; }
    #ht-input::selection { background: var(--selection); color: var(--text); }
    .ht-suggest { position: absolute; left: 26px; right: 26px; bottom: 100%; margin-bottom: 2px; background: var(--surface); border: 1px solid var(--border); border-radius: 5px; padding: 4px 0; max-height: 42vh; overflow: auto; z-index: 3; }
    .ht-suggest[hidden] { display: none; }
    .ht-suggest-row { display: grid; grid-template-columns: 2ch 11ch minmax(0, 1fr); gap: 1ch; padding: 3px 10px; cursor: pointer; align-items: baseline; }
    .ht-suggest-row.selected { background: var(--active); }
    .ht-suggest-row .marker, .ht-row .marker { font-family: var(--glyph-font); }
    .ht-suggest-row .cmd { color: var(--label); }
    .ht-suggest-row.selected .cmd { color: var(--primary); font-weight: 700; }
    .ht-suggest-row .meta { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-overlays { position: absolute; inset: 0; z-index: 10; pointer-events: none; }
    .ht-overlay { position: absolute; inset: 0; display: flex; align-items: flex-start; justify-content: center; padding: 7vh 24px 24px; background: rgba(16, 16, 20, 0.72); pointer-events: auto; }
    .ht-modal { width: min(880px, 94vw); max-height: 82vh; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--border); border-radius: 7px; overflow: hidden; }
    .ht-modal-head { display: flex; align-items: baseline; justify-content: space-between; gap: 2ch; padding: 10px 14px 8px; border-bottom: 1px solid var(--border); color: var(--primary); font-weight: 700; }
    .ht-modal-head .hint { color: var(--muted); font-weight: 400; font-size: 0.92em; }
    .ht-modal-input { width: 100%; border: 0; border-bottom: 1px solid var(--border); outline: 0; padding: 9px 14px; background: var(--surface); color: var(--text); caret-color: var(--accent); }
    .ht-modal-input::placeholder { color: var(--muted); opacity: 0.85; }
    .ht-list { flex: 1 1 auto; overflow-y: auto; padding: 5px 0; min-height: 48px; }
    .ht-row { display: grid; grid-template-columns: 2ch minmax(11ch, 16ch) minmax(0, 1fr); gap: 1ch; align-items: baseline; padding: 4px 14px; cursor: pointer; }
    .ht-row.selected { background: var(--active); }
    .ht-row .marker { color: var(--accent); }
    .ht-row .label { color: var(--label); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ht-row.selected .label { color: var(--primary); font-weight: 700; }
    .ht-row .meta { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ht-row.sessions { grid-template-columns: 2ch minmax(0, 1fr) auto; }
    .ht-row.sessions .label { color: var(--text); }
    .ht-row.sessions .meta { white-space: nowrap; }
    .ht-modal-empty { padding: 18px 14px; color: var(--muted); }
    .ht-modal-foot { border-top: 1px solid var(--border); padding: 7px 14px; color: var(--muted); font-size: 0.92em; display: flex; justify-content: space-between; gap: 2ch; }
    .ht-help { margin: 0; padding: 12px 14px 16px; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--text); line-height: 1.5; }
    .ht-help .h { color: var(--primary); font-weight: 700; }
    .ht-help .m { color: var(--muted); }
    .ht-help .a { color: var(--accent); }
    .ht-return { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; display: none; align-items: center; gap: 0.8ch; padding: 6px 10px; background: var(--bg, #101014); color: #FFD700; border: 1px solid #CD7F32; font-family: "JetBrains Mono", monospace; font-size: 12px; cursor: pointer; pointer-events: auto; }
    .ht-return.show { display: inline-flex; }
    @media (max-width: 920px) {
      .ht-scroll { padding-left: 16px; padding-right: 16px; }
      .ht-footer { padding-left: 16px; padding-right: 16px; }
      .ht-panel { grid-template-columns: minmax(0, 1fr); }
      .ht-hero { display: none; }
      .ht-suggest { left: 16px; right: 16px; }
    }
    @media (max-width: 600px) {
      .ht-logo, .ht-tagline { display: none; }
      .ht-compact { display: block; }
      .ht-panel { padding: 12px; }
      .ht-status .ht-right { max-width: 38%; }
    }
  `;

  function buildStaticMarkup() {
    const logo = htmlLines(LOGO_ART, LOGO_GRADIENT);
    const caduceus = htmlLines(CADUCEUS_ART, CADUCEUS_GRADIENT);
    const toolRows = [
      ['transcript', 'read the active ChatGPT thread'],
      ['composer', 'send through the native composer'],
      ['sessions', 'switch between chats'],
      ['palette', 'Ctrl+K command menu'],
      ['native', 'Alt+Shift+H original UI'],
      ['stop', 'interrupt generation']
    ].map(([k, v]) => `<div class="ht-tool-row"><span class="k">${esc(k)}: </span><span class="v">${esc(v)}</span></div>`).join('');
    const skillRows = [
      ['markdown', 'headings, lists, code'],
      ['sync', 'live DOM polling + observer'],
      ['bridge', 'native composer injection']
    ].map(([k, v]) => `<div class="ht-tool-row"><span class="k">${esc(k)}: </span><span class="v">${esc(v)}</span></div>`).join('');
    const systemText = 'Hermes TUI simulation for ChatGPT. Reads the active conversation, writes through the native composer, and uses no separate API key.';
    return `
      <div class="ht-scroll" id="ht-scroll" tabindex="-1">
        <div class="ht-stream">
          <div class="ht-banner">
            <pre class="ht-logo" aria-label="HERMES-AGENT">${logo}</pre>
            <div class="ht-tagline">☤ Nous Research · Messenger of the Digital Gods</div>
            <div class="ht-compact">☤ HERMES-AGENT <span>· web harness</span></div>
          </div>
          <div class="ht-panel" id="ht-panel">
            <div class="ht-hero">
              <pre class="ht-caduceus" aria-hidden="true">${caduceus}</pre>
              <div class="ht-hero-model"><span>ChatGPT web</span><span class="muted"> · Nous Research</span></div>
              <div class="ht-hero-path"><span id="ht-cwd">~/chatgpt/new</span></div>
              <div class="ht-session"><span>Session: </span><span id="ht-session-id">new</span></div>
            </div>
            <div class="ht-info">
              <div class="ht-panel-title">Hermes Agent <span class="muted">v${VERSION} · web harness</span></div>
              <details class="ht-acc" open>
                <summary>Available Tools</summary>
                <div class="ht-acc-body">${toolRows}</div>
              </details>
              <details class="ht-acc">
                <summary>Available Skills <span class="ht-acc-count">(3)</span> <span class="ht-acc-suffix">in 1 category</span></summary>
                <div class="ht-acc-body">${skillRows}</div>
              </details>
              <details class="ht-acc">
                <summary>System Prompt <span class="ht-acc-count">— ${systemText.length.toLocaleString()} chars</span></summary>
                <div class="ht-acc-body"><div class="ht-tool-row"><span class="v">${esc(systemText)}</span></div></div>
              </details>
              <div class="ht-panel-summary">6 tools · 3 skills · <span class="muted">/help for commands</span></div>
            </div>
          </div>
          <div class="ht-messages" id="ht-messages" aria-live="polite"></div>
        </div>
      </div>
      <div class="ht-footer">
        <div class="ht-suggest" id="ht-suggest" hidden role="listbox" aria-label="Command suggestions"></div>
        <div class="ht-status" id="ht-status"></div>
        <div class="ht-composer">
          <span class="ht-prompt" aria-hidden="true">❯</span>
          <textarea id="ht-input" rows="1" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Hermes composer"></textarea>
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
    style.textContent = CSS;
    shadow.appendChild(style);

    const app = document.createElement('div');
    app.className = 'ht-app';
    app.innerHTML = buildStaticMarkup();
    shadow.appendChild(app);

    const returnBtn = document.createElement('button');
    returnBtn.type = 'button';
    returnBtn.className = 'ht-return';
    returnBtn.textContent = '☤ HERMES';
    returnBtn.title = 'Open Hermes TUI (Alt+Shift+H)';
    shadow.appendChild(returnBtn);

    document.documentElement.appendChild(host);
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
    state.messagesEl = app.querySelector('#ht-messages');
    state.overlaysEl = app.querySelector('#ht-overlays');
    state.suggestEl = app.querySelector('#ht-suggest');
    state.inputEl = app.querySelector('#ht-input');
    state.statusEl = app.querySelector('#ht-status');
    state.panelEls.cwd = app.querySelector('#ht-cwd');
    state.panelEls.session = app.querySelector('#ht-session-id');
    state.built = true;

    state.inputEl.placeholder = PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)];
    state.inputEl.addEventListener('keydown', onComposerKeydown);
    state.inputEl.addEventListener('input', onComposerInput);
    state.inputEl.addEventListener('focus', () => hideSuggestions());
    state.scrollEl.addEventListener('scroll', onScroll, { passive: true });
    state.returnBtn.addEventListener('click', () => setEnabled(true));

    state.suggestEl.addEventListener('mousedown', (event) => {
      const row = event.target.closest('.ht-suggest-row');
      if (!row) return;
      event.preventDefault();
      const index = Number(row.dataset.index);
      state.suggestionIndex = index;
      applySuggestion(index);
    });

    document.addEventListener('keydown', onGlobalKeydown, true);

    state.observer = new MutationObserver(() => {
      if (!state.enabled || state.overlay) return;
      if (state.syncTimer) return;
      state.syncTimer = window.setTimeout(() => {
        state.syncTimer = 0;
        refresh();
      }, 260);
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
    if (state.enabled) {
      scheduleRefresh(0);
      if (!silent) window.setTimeout(focusComposer, 30);
    } else {
      closeOverlay();
      state.overlay = null;
    }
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
    const metrics = [state.model || 'ChatGPT', msgCount ? `${msgCount} ${msgCount === 1 ? 'msg' : 'msgs'}` : '', elapsed].filter(Boolean).join(' │ ');
    const title = state.title && state.title !== 'ChatGPT' ? state.title : '';
    const right = title || state.cwd;
    const rightClass = title ? 'ht-right title' : 'ht-right';
    state.statusEl.innerHTML =
      `<span class="ht-rule">─\u00a0</span>` +
      `<span class="ht-status-text${statusClass}">${esc(statusText)}</span>` +
      `<span class="ht-muted"> │ ${esc(metrics)}</span>` +
      `<span class="ht-spacer"></span>` +
      `<span class="ht-rule">\u00a0─\u00a0</span>` +
      `<span class="${rightClass}">${esc(right)}</span>`;
  }

  function renderMessages(force) {
    const signature = JSON.stringify(state.messages.map((m) => [m.role, m.content])) + '|' + JSON.stringify(state.localRows.map((r) => [r.after, r.level, r.text]));
    if (!force && signature === state.signature) return false;
    state.signature = signature;

    const oldTop = state.scrollEl ? state.scrollEl.scrollTop : 0;
    const oldBottomGap = state.scrollEl ? state.scrollEl.scrollHeight - state.scrollEl.scrollTop - state.scrollEl.clientHeight : 0;
    const rows = [];

    const insertLocalAt = (index) => {
      for (const local of state.localRows) {
        if (local.after !== index) continue;
        rows.push(
          `<div class="ht-msg system ${esc(local.level || '')}">` +
            `<span class="ht-glyph">·</span><div class="ht-body">${esc(local.text)}</div>` +
          `</div>`
        );
      }
    };

    let firstUser = true;
    for (let i = 0; i < state.messages.length; i++) {
      insertLocalAt(i);
      const msg = state.messages[i];
      if (msg.role === 'user') {
        if (!firstUser) rows.push('<div class="ht-turn-divider">───</div>');
        firstUser = false;
        rows.push(
          `<div class="ht-msg user"><span class="ht-glyph">❯</span><div class="ht-body">${esc(msg.content)}</div></div>`
        );
      } else {
        rows.push(
          `<div class="ht-msg assistant"><span class="ht-glyph">┊</span><div class="ht-body">${renderMarkdown(msg.content)}</div></div>`
        );
      }
    }
    insertLocalAt(state.messages.length);

    state.messagesEl.innerHTML = rows.join('');

    if (state.scrollEl) {
      if (state.firstRender) {
        state.firstRender = false;
        if (!state.messages.length) state.scrollEl.scrollTop = 0;
        else state.scrollEl.scrollTop = state.scrollEl.scrollHeight;
      } else if (state.follow) {
        state.scrollEl.scrollTop = state.scrollEl.scrollHeight;
      } else {
        state.scrollEl.scrollTop = oldTop;
      }
    }
    return true;
  }

  function refresh(force) {
    if (!state.enabled || !state.built) return;
    const url = location.href;
    if (url !== state.url) {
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

    let messages;
    try {
      messages = collectNativeMessages();
    } catch (err) {
      addLocal('transcript read failed: ' + (err && err.message ? err.message : String(err)), 'error');
      messages = state.messages;
    }
    state.messages = messages;

    const busy = nativeBusy();
    if (busy && !state.busy) state.busySince = Date.now();
    if (!busy) state.busySince = 0;
    state.busy = busy;

    renderMessages(false);
    renderStatus();
    renderPanelSummary();
    if (force) scheduleRefresh(60);
  }

  function renderPanelSummary() {
    // Kept as a hook for a future status line in the panel. The current
    // first pass only needs the session labels updated by refresh().
  }

  function addLocal(text, level) {
    state.localRows.push({ text, level: level || 'info', after: state.messages.length });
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
    state.picker = { title, placeholder, items, onPick, index: 0, inputEl: null, listEl: null };
    const body = `<input class="ht-modal-input" type="text" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off" spellcheck="false"><div class="ht-list"></div><div class="ht-modal-foot"><span>↑↓ move · Enter select · Esc close</span><span>${esc(kind === 'sessions' ? 'from the native sidebar' : 'first pass')}</span></div>`;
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
      `<div class="ht-row ${item.kind === 'session' ? 'sessions' : ''} ${i === picker.index ? 'selected' : ''}" data-index="${i}" role="option">` +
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
      kind: 'palette',
      items: COMMANDS.map((cmd) => ({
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
      meta: new URL(session.href).pathname.replace(/^\/c\//, '').slice(0, 8),
      href: session.href,
      run: () => {
        const anchor = Array.from(document.querySelectorAll('a[href]')).find((a) => a.href === session.href);
        if (anchor) anchor.click(); else location.href = session.href;
      }
    }));
    openPicker({
      title: 'Sessions',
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

  function openNewChat() {
    const candidates = Array.from(document.querySelectorAll('a,button')).filter((el) => {
      const label = norm(el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
      return /^(New chat|新聊天)$/i.test(label) && isShown(el);
    });
    if (candidates.length) {
      candidates[0].click();
      closeOverlay();
      return;
    }
    if (window.__HERMES_TUI_PREVIEW__) {
      window.__HERMES_TUI_PREVIEW__.newChat();
      closeOverlay();
      return;
    }
    location.href = 'https://chatgpt.com/';
  }

  function openModelPicker() {
    setEnabled(false);
    window.setTimeout(() => {
      const button = document.querySelector('button[aria-label="选择 ChatGPT 模型"], button[aria-label*="Choose model"], button[aria-label*="model picker"]');
      if (button) button.click();
    }, 180);
  }

  function stopGeneration() {
    const stop = findStopButton();
    if (!stop) {
      addLocal('no generation to stop', 'warn');
      return;
    }
    stop.click();
  }

  function showHelp() {
    state.overlay = { type: 'help' };
    const text =
`<span class="h">Hermes TUI for ChatGPT — first pass</span>

<span class="a">Keys</span>
  Ctrl+K        command palette
  Ctrl+B        sessions (or Alt+Shift+S)
  Alt+Shift+H   toggle the native ChatGPT UI
  Enter         send / run a command
  Shift+Enter   new line
  Esc           close this overlay

<span class="a">Commands</span>
  /new          start a new conversation
  /sessions     open the chat picker
  /model        open the native model picker
  /native       toggle the native ChatGPT UI
  /stop         interrupt the current answer
  /redraw       re-read the transcript now
  /help         this help
  /quit         hide Hermes and show native ChatGPT

<span class="a">What it is</span>
  A visual and interaction simulation of the Hermes Agent TUI. It reads
  the active ChatGPT conversation and sends through ChatGPT's own composer.
  No separate API key is required.`;
    const body = `<pre class="ht-help">${text}</pre>`;
    state.overlaysEl.innerHTML = modalShell('Help', '', body);
    const overlay = state.overlaysEl.querySelector('.ht-overlay');
    const modal = state.overlaysEl.querySelector('.ht-modal');
    overlay.addEventListener('mousedown', (event) => { if (event.target === overlay) closeOverlay(); });
    if (modal) {
      modal.tabIndex = -1;
      window.setTimeout(() => modal.focus(), 0);
    }
  }

  // ── Command actions ──────────────────────────────────────────────────
  const COMMANDS = [
    { command: '/new', meta: 'start a new conversation', run: openNewChat },
    { command: '/sessions', meta: 'show recent chats', run: openSessions },
    { command: '/model', meta: 'open the native model picker', run: openModelPicker },
    { command: '/native', meta: 'toggle the native ChatGPT UI', run: () => setEnabled(false) },
    { command: '/stop', meta: 'interrupt the current answer', run: stopGeneration },
    { command: '/redraw', meta: 're-read the transcript now', run: () => refresh(true) },
    { command: '/help', meta: 'show keys and commands', run: showHelp },
    { command: '/quit', meta: 'hide Hermes and show native ChatGPT', run: () => setEnabled(false) }
  ];

  function runCommand(text) {
    const cmd = String(text || '').trim().split(/\s+/)[0];
    const found = COMMANDS.find((item) => item.command === cmd);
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
    state.suggestions = COMMANDS.filter((cmd) => cmd.command.toLowerCase().startsWith(query)).slice(0, 8);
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
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, Math.round(window.innerHeight * 0.3)) + 'px';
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
    if (!text.trim()) return;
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
      const ok = await sendToNative(text);
      if (!ok) {
        focusComposer();
        return;
      }
      state.inputEl.value = '';
      autoGrow();
      hideSuggestions();
      state.follow = true;
      window.setTimeout(focusComposer, 0);
      window.setTimeout(() => {
        refresh();
      }, 1100);
    } finally {
      state.sending = false;
    }
  }

  // ── Keyboard and scroll ─────────────────────────────────────────────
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
    if ((ctrl && key === 'b') || (event.altKey && event.shiftKey && !event.ctrlKey && event.code === 'KeyS')) {
      event.preventDefault();
      event.stopPropagation();
      if (!state.overlay) openSessions();
      return;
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
    openPalette,
    openSessions,
    setEnabled: (enabled) => setEnabled(!!enabled),
    version: VERSION
  };
})();
