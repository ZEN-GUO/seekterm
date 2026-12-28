# Hermes TUI web harness

Current focus: **DeepSeek Chat** → [`deepseek/`](deepseek/README.md)

- Local preview: <http://127.0.0.1:4331/deepseek/preview.html>
- All-blocks Chromatic demo: <http://127.0.0.1:4331/deepseek/preview.html?demo=all>
- Looping block-stream demo: <http://127.0.0.1:4331/deepseek/preview.html?demo=stream>
- Planning spinner and Gradient Sweep demo: <http://127.0.0.1:4331/deepseek/preview.html?demo=gradient>
- Install URL: <http://127.0.0.1:4331/deepseek/hermes-tui.user.js>
- Built userscript: "Hermes TUI for DeepSeek" (v0.13.3)
- Target: `https://chat.deepseek.com/*`
- Live test: direct block cover for newly streaming answers, prompt/prior-context conversion,
  diagonal multi-row display math, one-shot all-blocks-to-text tab switches, and in-page `/new`;
  `/blocks-all` holds its anchor, `/blocks-play` replays in place, and new answers no longer force
  the transcript to the bottom.

The earlier ChatGPT version is preserved in [`archive/chatgpt/`](archive/chatgpt/README.md). Its
Tampermonkey copy ("Hermes TUI for ChatGPT", v0.1.3) remains installed but disabled. The older
Cgrun CRT userscript is also installed and disabled.

The DeepSeek variant now supports native file upload (`/attach`), DeepThink reasoning display,
persistent session tabs, a richer session picker and complex Markdown (tables, nested lists, task
lists, blockquotes, code, bundled KaTeX inline/display math) with responsive width tiers,
height compaction, a fixed 12px terminal cell, a centred max-width shell for ultra-wide windows and
a resize-aware composer, pinned logo/info/tab chrome and a stream-triggered Chromatic block layer.
The UI uses the D33P/S33K block wordmark, English-only top chrome, deep
substrate/faculty/concordat labels, an OS-native mono Latin/CJK font stack (plus a tiny symbol
fallback) and a hidden transcript scrollbar. The rotating whale character and
DeepSeek logo each have color and ANSI Block Art options; the fish cake is archived.
See
[`deepseek/README.md`](deepseek/README.md) for scope, verification and limits.

The interface keeps the Hermes Agent v1.1.1 TUI layout vocabulary (panel, palette
and status rule), but gives the overlay DeepSeek Web branding and labels. It deliberately keeps
visual effects minimal: no glow, curvature, scanlines or CRT amber recolor.

Both variants are independent, unaffiliated implementations for personal evaluation. Hermes Agent,
gpt-skin and Cgrun's CRT shell are third-party projects.

## Development

This directory is a local git worktree with a self-contained build and offline
browser test harness:

```sh
cd /home/zenguo/projects/web-script/hermes-tui
npm install
npm run build   # deepseek/src/hermes-tui.user.js -> deepseek/hermes-tui.user.js
npm run check   # syntax, metadata, generated-file freshness
npm test        # build + Chrome/Playwright preview tests
```

Edit `deepseek/src/hermes-tui.user.js`; the installable file is generated. `npm test` requires a
local Chrome/Chromium (or `CHROME_PATH`). See [`deepseek/README.md`](deepseek/README.md) for the
feature/test details and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for KaTeX/Hermes
attribution.

Serve this directory with:

```sh
cd /home/zenguo/projects/web-script/hermes-tui
python3 -m http.server 4331 --bind 127.0.0.1
```
