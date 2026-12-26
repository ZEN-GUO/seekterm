# Hermes TUI for DeepSeek

A Hermes Agent TUI-styled overlay for **chat.deepseek.com**. This is the main variant; the ChatGPT
version is archived at [`../archive/chatgpt/`](../archive/chatgpt/README.md).

![Live DeepSeek run: persistent tabs and a DeepThink reasoning block](live-deepseek.png)

## Current scope (v0.4.0)

- **Transcript** — reads `.ds-message` rows. Assistant markdown comes from
  `.ds-markdown.ds-assistant-message-main-content`; code blocks come from `.md-code-block` with their
  language label. DeepSeek's `.ds-think-content` reasoning block is extracted separately and shown
  in a collapsible **Thinking** section before the final answer.
- **Complex Markdown** — headings, nested unordered/ordered lists, task lists, tables, blockquotes,
  inline emphasis/code/links, horizontal rules, fenced code, and math are rendered into Hermes-style
  terminal HTML. Inline and display math use the bundled **KaTeX 0.19.2** runtime and WOFF2 fonts.
  Images are skipped.
- **Native composer** — text is injected into DeepSeek's textarea and sent with its primary circle
  button. No API key or separate backend is used.
- **File upload** — `/attach` opens DeepSeek's own hidden file input and native picker. Pending files
  are mirrored above the composer as `◇ file: name [TYPE SIZE]`; `Enter` sends them with text or on
  their own. `/detach` clicks the native remove controls without leaving the TUI. Sent-file chips are
  included in the user transcript row.
- **Streaming** — activity faces/verbs and the status rule follow DeepSeek's send/stop button state.
  `/stop` presses the native stop control.
- **DeepThink / Smart Search** — both native toggles are mirrored in the status rule. `/think` and
  `/search` flip them; `/model` opens a Chat / DeepThink mode picker that really clicks the toggle.
- **Persistent session tabs** — a compact terminal-style strip under the top edge, stored in
  `localStorage` (up to 7 recent chats). Click a tab, use `Alt+1..7`, close a tab with `×`, or press
  `[+] new`. The active tab follows the native title. Tabs are append-only recent history; the
  session picker remains the full list of links DeepSeek has loaded.
- **Sessions** — `Ctrl+B` or `Ctrl+X` opens the Hermes-style switcher, built from the native sidebar
  links that are currently rendered. The current chat is marked. No paging is done.
- **Interface** — Hermes Agent v1.1.1 banner, caduceus panel, palette, rule/status line, command
  palette (`Ctrl+K`), slash completion, `/new`, `/model`, `/think`, `/search`, `/attach`, `/detach`,
  `/sessions`, `/native`, `/stop`, `/redraw`, `/help`, `/quit`, and native toggle
  (`Alt+Shift+H` plus the `☤ HERMES` return pill).
- **Responsive layout** — the banner/panel, status rule, tab strip, composer and overlays adapt at
  920/760/600/520/390px breakpoints. Lower-priority status metrics (think/search, then model/time,
  and the title) are hidden as space shrinks, the status line never clips, the tab strip scrolls and
  keeps the active tab visible, and a `resize`/`visualViewport` handler re-grows the composer and
  preserves bottom-follow. The interface still targets the dense monospace Hermes look rather than
  a card-based web layout.

The TUI deliberately avoids glow, curvature, scanlines and amber CRT treatment. The tab strip uses
terminal/tmux-like text rather than web cards; it can be removed later if it feels too much like
chrome.

## Verification on the live DeepSeek page

The test chats used for this pass are synthetic and safe to inspect:

- **Reasoning** — a DeepThink answer in the `12*17=204` chat produced
  `We need answer... 7*9=63...`; the overlay showed it as `▾ Thinking · 75 chars`, collapsible, above
  the final answer.
- **File upload** — a small fixture `hermes-upload-test.txt` was picked through `/attach`, shown as
  `◇ file: hermes-upload-test.txt [TXT 29B]`, and sent both with a prompt and on its own. DeepSeek
  received the real file and answered from its contents. `/detach` removed pending files.
- **Complex Markdown** — a generated `Markdown showcase` reply containing H2/H3 headings, bold,
  italic, inline code, nested unordered list, ordered list, task list, blockquote, 3-column table,
  fenced code, link, horizontal rule and a KaTeX formula rendered as table/nested-list/task/quote/code
  blocks with Hermes accent styling. Its formula is now rendered by KaTeX (`KaTeX_Main` fonts loaded,
  zero `.katex-error` nodes).
- **KaTeX display math** — a follow-up in the `12*17=204` chat asked for a display integral and an
  inline `E = mc^2`; the overlay showed both with one `.katex-display`, no fallback and no raw math
  tokens. This was also covered by the offline test with synthetic native `.katex` fixtures.
- **Tabs** — switching tabs, reload persistence, and the `+ new` entry were checked; tests left
  several benign session tabs open.
- **Responsive** — the offline Chrome test resizes from 1920x1080 down to 320x568, checks app/scroll/
  message/status/panel overflow, footer visibility, active-tab visibility, palette geometry, and
  the multi-tab strip after a reload.

![Live complex Markdown rendering](live-markdown.png)

![Live file upload rendering](live-attachment.png)

![Live KaTeX display and inline math](live-katex.png)

![Compact 390px preview layout](responsive-390.png)

## Files

- `hermes-tui.user.js` — generated installable Tampermonkey userscript (`@match
  https://chat.deepseek.com/*`). It is self-contained and embeds KaTeX runtime/fonts.
- `src/hermes-tui.user.js` — editable source; this is the file to edit. `scripts/build.mjs` injects
  KaTeX before creating the installable file.
- `preview.html` — offline mock with native classes for reasoning, complex Markdown, toggles,
  send/stop icon swap, KaTeX fixtures, a file-picker simulation and local fake streaming. It loads
  the same generated userscript.
- `preview.png`, `preview-palette.png` — offline preview and command palette.
- `katex-preview.png` — KaTeX inline/display rendering in the offline preview.
- `responsive-390.png` — compact 390px-wide preview layout.
- `live-deepseek.png` — reasoning + persistent session tabs on the live site.
- `live-markdown.png` / `live-markdown-top.png` — live complex Markdown test.
- `live-attachment.png` — live file upload test.
- `live-katex.png` — live DeepSeek display/inline math test.

## Preview / install

```sh
cd /home/zenguo/projects/web-script/hermes-tui
python3 -m http.server 4331 --bind 127.0.0.1
# preview: http://127.0.0.1:4331/deepseek/preview.html
# install: http://127.0.0.1:4331/deepseek/hermes-tui.user.js
```

The preview never contacts DeepSeek. The userscript only matches `chat.deepseek.com` and operates
inside the existing DeepSeek tab.

## Development

The project now has a local git repository (branch `main`) with a build and offline test harness:

```sh
npm install
npm run build      # regenerates deepseek/hermes-tui.user.js
npm run check      # syntax + metadata + build-output freshness
npm test           # build, then run the offline Chrome test suite
```

`npm test` uses `playwright-core` with a local Chrome/Chromium found at `CHROME_PATH` or
`/usr/bin/google-chrome`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`. The test starts its own
static server and a fresh browser context, so it does not touch the user's browser profile or
DeepSeek session. Tests cover KaTeX output, source math extraction, complex Markdown, the simulated
file picker, upload/attachment state, tab seeding and eight viewport sizes.

Edit `deepseek/src/hermes-tui.user.js` — not the generated file. The build requires the pinned
`katex@0.19.2` dev dependency and produces a deterministic output. `deepseek/hermes-tui.user.js` is
committed so the preview/install URL keeps working without running a build first.

## Reference / notes

- Hermes Agent v1.1.1 was installed under `../research/hermes/install/hermes-agent` with an isolated
  home at `../research/hermes/home`, and its real TUI was run in tmux to capture the banner, panel,
  palette, status rule and glyph usage. No model API key was needed for that reference.
- The ChatGPT variant's generated files are archived untouched apart from documentation; its
  Tampermonkey script is installed but disabled.

## Known limits for this pass

- Images inside assistant Markdown are not rendered; they are skipped.
- KaTeX fonts are embedded, which makes the generated userscript roughly 730 KB; this keeps math
  rendering self-contained and offline.
- File attachments show name/type/size only; there is no in-terminal preview or download.
- The session picker only shows links already rendered by DeepSeek (no paging/loading more history).
- The tab strip keeps at most 7 recent chats and does not sort or pin permanently.
- Long table columns scroll horizontally instead of wrapping.
- Retrying, editing or branching messages is not mirrored; use a native DeepSeek control for that.
- The native composer is the only send path; if DeepSeek changes its textarea or circular send
  control, the overlay reports a warning instead of silently falling back.

HERMES-AGENT banner art, TUI palette and panel vocabulary come from Hermes Agent v1.1.1 for visual
reference. This is an independent, unaffiliated personal experiment.
