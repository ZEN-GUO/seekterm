# SeekTerm

**A terminal-style workspace for [DeepSeek Chat](https://chat.deepseek.com/).**

SeekTerm is a single-file Tampermonkey userscript that adds a dense, keyboard-friendly terminal layer to the DeepSeek Chat website. It keeps DeepSeek's native account, models, DeepThink, Web Search, file picker and conversation history, and replaces the chat presentation with a fixed-cell terminal transcript, persistent tabs, a command palette, rich Markdown and KaTeX, and a Chromatic block-rendering layer.

No API key, extra account or backend is required. Every action is sent through DeepSeek's own composer and controls.

[![Latest release](https://img.shields.io/github/v/release/ZEN-GUO/seekterm?style=flat-square&color=4D6BFE)](https://github.com/ZEN-GUO/seekterm/releases/latest)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-4D6BFE?style=flat-square)](https://www.tampermonkey.net/)
[![Chrome / Chromium](https://img.shields.io/badge/tested-Chrome%20%2F%20Chromium-090C16?style=flat-square)](https://www.google.com/chrome/)

![SeekTerm running the local preview](deepseek/seekterm-preview.png)

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome or Chromium.
2. Open [seekterm.user.js](https://github.com/ZEN-GUO/seekterm/releases/latest/download/seekterm.user.js) and confirm installation.
3. Go to [chat.deepseek.com](https://chat.deepseek.com/), sign in, and start a conversation. SeekTerm loads as the interface; `Alt+Shift+H` switches to the original DeepSeek UI and back.

SeekTerm has a new userscript identity. If you previously installed **Hermes TUI for DeepSeek** (v0.13.x or earlier), remove that userscript from Tampermonkey before installing SeekTerm.

For a local development build, serve the repository and install from `http://127.0.0.1:4331/deepseek/seekterm.user.js`; see [Development](#development).

## Highlights

- **Terminal transcript** — a fixed 12px / 1.4 terminal cell, OS-native mono font stacks, a 1440px measure cap and column/height tiers for narrow, short and ultra-wide windows. The transcript keeps DeepSeek's native message order, including collapsible reasoning blocks.
- **Native DeepSeek workflow** — messages are sent through the real textarea and circular send button; `/stop` presses DeepSeek's stop control. DeepThink and Web Search toggles, pending attachments and drafts are mirrored.
- **Markdown and math** — headings, nested lists, task lists, tables, blockquotes, code blocks and links render as dense terminal HTML. Inline and display math use bundled KaTeX 0.19.2; images are skipped.
- **Chromatic block layer** — on by default. Prompt and prior-context text is replaced character by character by Canvas blocks. The new answer's raw text is hidden and covered directly by blocks as it streams, including the current unfinished line. Multi-row display formulas sweep diagonally; after generation finishes, blocks restore to real text. Conversation tab switches can start from a full-block transcript and resolve in place.
- **Chat workspace** — up to seven persistent chat tabs, a session picker built from DeepSeek's loaded sidebar links, an in-page `/new` action, a `Ctrl+K` command palette and slash completion.
- **Composer** — auto-growing input, planning spinner, full-width Gradient Sweep while generating, and a status rule that drops lower-priority fields instead of clipping.
- **Artwork and motion** — rotating whale and logo art made from pre-rendered block frames, a DeepSeek-blue theme, and reduced-motion versions of the animations.
- **Self-contained** — KaTeX, font subsets, artwork frames and styles are embedded in the generated userscript. At runtime the overlay reads only the page it is installed on.

See [deepseek/README.md](deepseek/README.md) for exact metrics, the full command list, palette parameters and live verification notes.

## Usage

### Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Ctrl+K` | Open the command palette |
| `Ctrl+B`, `Ctrl+X`, or `Alt+Shift+S` | Open the chat picker |
| `Alt+1` … `Alt+7` | Switch persistent chat tabs |
| `Alt+Shift+H` | Toggle the native DeepSeek UI |
| `Enter` | Send a message or run a slash command |
| `Shift+Enter` | Insert a newline |
| `Esc` | Close the command palette or other overlay |

Type `/` in the composer for command suggestions.

### Main commands

| Area | Commands |
| --- | --- |
| Chats | `/new`, `/chats` |
| Files | `/attach`, `/clear-files` |
| Response | `/mode`, `/think`, `/search`, `/stop` |
| Interface | `/refresh`, `/native`, `/help` |
| Chromatic blocks | `/blocks`, `/blocks-palette`, `/blocks-all`, `/blocks-play`, `/blocks-stats` |
| Artwork | `/art`, `/art-whale-ansi`, `/art-whale-color`, `/art-logo-ansi`, `/art-logo-color` |

`/help` lists the same commands inside the overlay. The detailed reference also covers legacy aliases such as `/sessions`, `/detach`, `/model`, `/redraw`, `/quit` and `/palette-<id>`.

## Requirements and limits

- Requires a Chromium-based browser with Tampermonkey and a signed-in DeepSeek Chat session. Chrome/Chromium is the tested target.
- SeekTerm depends on DeepSeek's current DOM. If DeepSeek changes its markup, selectors or send controls, parts of the overlay may stop working until they are updated.
- Images in assistant Markdown are not rendered. Attachment chips show filename, type and size only.
- The chat picker only lists links DeepSeek has already rendered in its sidebar; it does not page through server-side history.
- The persistent tab strip stores up to seven recent chats.
- Block effects and new responses preserve the current scroll position; they only follow the transcript when the reader was already at the bottom.

## Development

Requires Node.js 20+ and Chrome/Chromium.

```sh
npm install
npm run build      # deepseek/src/seekterm.user.js -> deepseek/seekterm.user.js
npm run check      # syntax, metadata and generated-file freshness
npm test           # build + Playwright/Chromium preview tests
npm run serve      # local preview at http://127.0.0.1:4331
```

Preview pages:

- <http://127.0.0.1:4331/deepseek/preview.html>
- <http://127.0.0.1:4331/deepseek/preview.html?demo=all> — persistent all-blocks view
- <http://127.0.0.1:4331/deepseek/preview.html?demo=stream> — looping block stream
- <http://127.0.0.1:4331/deepseek/preview.html?demo=gradient> — planning spinner and Gradient Sweep

The build is deterministic and uses the pinned `katex@0.19.2` plus the font and artwork assets under `deepseek/assets/`. The generated userscript is committed so the local install URL works without a build step. `npm test` uses `/usr/bin/google-chrome` or the executable in `CHROME_PATH`.

### Project layout

| Path | Contents |
| --- | --- |
| `deepseek/src/seekterm.user.js` | Editable userscript source |
| `deepseek/seekterm.user.js` | Generated, self-contained installable userscript |
| `deepseek/preview.html` | Offline preview with native-style fixtures and local streaming simulation |
| `deepseek/assets/` | Embedded fonts, KaTeX source fonts, whale/logo art frames and source grids |
| `deepseek/README.md` | Detailed feature, metric and verification notes |
| `tests/` | Playwright/Chromium preview and UI regression tests |
| `scripts/` | Build and artwork-generation scripts |
| `archive/` | Earlier prototypes, including the archived ChatGPT variant |
| `CHANGELOG.md` | Release history |

## Credits

- The terminal layout, panel vocabulary and status-rule style are inspired by the **Hermes Agent** TUI. SeekTerm is an independent project and is not affiliated with Hermes Agent.
- Math rendering uses **KaTeX 0.19.2** and its fonts. The bundled symbol and presentation font subsets derive from Bitstream Vera / DejaVu.
- Artwork was generated from original source grids and pre-rendered frames. The archived ChatGPT variant and attribution details are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

SeekTerm is not affiliated with DeepSeek. DeepSeek and DeepSeek Chat are names/trademarks of their respective owners.
