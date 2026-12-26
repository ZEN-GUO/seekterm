> **ARCHIVED 2026-12-25** — current work moved to DeepSeek. See [`../../deepseek/README.md`](../../deepseek/README.md). This ChatGPT variant is preserved for reference and its Tampermonkey copy is installed but disabled.

# Hermes TUI for ChatGPT

A first-pass browser overlay that makes ChatGPT look and feel like the Hermes Agent terminal UI while
keeping ChatGPT's logged-in conversation and composer as the source of truth.

![Live ChatGPT run](live-chatgpt.png)

## Current scope (v0.1.3)

- Native ChatGPT transcript read from the live DOM (the 2026 turn markup:
  `data-user-message-bubble`, `data-chatgpt-assistant-response`, `data-markdown-text-style`).
- Reads the active conversation and its local/new-chat containers without mixing in cached,
  hidden chats.
- Handles the new ChatGPT CodeMirror `data-code-block` code blocks. Markdown headings, lists,
  inline emphasis and links are preserved; tables/images are still flattened/skipped.
- Native composer bridge: `Enter` injects text into ChatGPT's ProseMirror composer and sends through
  ChatGPT's own send button. No API key or separate backend is used.
- Streaming refresh through a mutation observer plus a slow poll. Activity shows Hermes kaomoji
  faces and rotating verbs in the status rule.
- Hermes Agent v1.1.1 TUI vocabulary and palette: dark navy, gold/copper/cream, `❯` prompt, `┊`
  response glyph, HERMES-AGENT block art, caduceus panel, top status rule and right session title.
- Command palette (`Ctrl+K`), chat/session picker (`Ctrl+B` or `Alt+Shift+S`), slash-command
  completion, `/help`, and native UI toggle (`Alt+Shift+H`, plus a small `☤ HERMES` return pill).
- `/new`, `/sessions`, `/model`, `/native`, `/stop`, `/redraw`, `/quit`. `/model` opens the native
  model picker rather than faking a model switch.
- Turns, elapsed time and the current model label are real/derived state; the "Available Tools" /
  "Available Skills" rows describe what this first pass actually implements.

The UI intentionally has no CRT glow, screen curvature, scanning lines, or amber-monochrome
treatment. The raw/dense terminal look comes from the Hermes TUI palette and full-width monospace
layout.

## Use

- Click the black screen / prompt area and type. `Enter` sends; `Shift+Enter` adds a line.
- `Ctrl+K` opens commands. `Ctrl+B` opens chats. `Alt+Shift+H` hides Hermes and shows the original
  ChatGPT UI; the bottom-right `☤ HERMES` pill or the same chord brings it back.
- Type `/help` for the built-in cheat sheet. Start a line with `/` for completion.
- The overlay reads and sends only through the current ChatGPT tab. It does not store or transmit
  conversation text elsewhere.

## Files

- `hermes-tui.user.js` — installable Tampermonkey userscript (`@match https://chatgpt.com/*`).
- `preview.html` — a self-contained native-DOM mock for offline iteration. It loads the same
  userscript by `<script>` and simulates streaming replies locally.
- `preview.png`, `preview-palette.png` — offline preview captures.
- `live-chatgpt.png` — live run on ChatGPT with a benign, synthetic-looking test prompt.

## Run the preview

```sh
cd /home/zenguo/projects/web-script/hermes-tui
python3 -m http.server 4331 --bind 127.0.0.1
# http://127.0.0.1:4331/archive/chatgpt/preview.html
```

Install the archived userscript from `http://127.0.0.1:4331/archive/chatgpt/hermes-tui.user.js` in Tampermonkey. The
Tampermonkey extension must be enabled and "allow user scripts" on. The old Cgrun CRT script is kept
installed but disabled. The active focus is now DeepSeek.

## Reference / notes

- Hermes Agent v1.1.1 was installed from the official installer under
  `research/hermes/install/hermes-agent` with its own home at `research/hermes/home`, and `hermes
  --tui` was run in a tmux session to read its real banner, panel, status rule and completion
  palette. No model API key was needed for that visual reference.
- Hermes Agent and gpt-skin are third-party projects; this is an independent, unaffiliated
  simulation made for personal evaluation.

## Known limits for this pass

- No persistent conversation tab strip yet; sessions are accessed through the overlay picker,
  which scrapes the native sidebar's currently rendered chat links.
- The session picker does not load more native history on scroll.
- Files/images, ChatGPT's hidden web-search/tool cards, and complex tables are not rendered inside
  the terminal transcript yet.
- The model label is the generic `ChatGPT`; the panel's tool/skill inventory is the harness's own
  feature inventory, not ChatGPT's hidden tool state.
- The native composer is the only send path; if ChatGPT changes its send button or composer DOM, the
  overlay will report a warning instead of falling back to an API.
