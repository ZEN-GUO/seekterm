# SeekTerm for DeepSeek

A terminal-styled overlay for **chat.deepseek.com**, visually derived from Hermes Agent's TUI. This
is the main variant; the ChatGPT version is archived at
[`../archive/chatgpt/`](../archive/chatgpt/README.md).

For installation and the project overview, see the [top-level README](../README.md). This file keeps
the detailed implementation, metric and live-verification notes.

![Live DeepSeek run: persistent tabs and a DeepThink reasoning block](live-deepseek.png)

## Current scope (v0.14.0)

- **Transcript** — reads `.ds-message` rows. Assistant markdown comes from
  `.ds-markdown.ds-assistant-message-main-content`; code blocks come from `.md-code-block` with their
  language label. DeepSeek's `.ds-think-content` reasoning block is extracted separately and shown
  in a collapsible **Thinking** section before the final answer.
- **Complex Markdown** — headings, nested unordered/ordered lists, task lists, tables, blockquotes,
  inline emphasis/code/links, horizontal rules, fenced code, and math are rendered into dense
  terminal HTML. Inline and display math use the bundled **KaTeX 0.19.2** runtime and WOFF2 fonts.
  Images are skipped.
- **Native composer** — text is injected into DeepSeek's textarea and sent with its primary circle
  button. No API key or separate backend is used.
- **File upload** — `/attach` opens DeepSeek's own hidden file input and native picker. Pending files
  are mirrored above the composer as `◇ file: name [TYPE SIZE]`; `Enter` sends them with text or on
  their own. `/clear-files` clicks the native remove controls without leaving the TUI. Sent-file chips are
  included in the user transcript row.
- **Streaming** — activity faces/verbs and the status rule follow DeepSeek's send/stop button state.
  The current assistant marker uses CLI Kit's planning spinner, and the prompt stays visible while
  a Gradient Sweep replaces the input until generation stops; the sweep spans the full width of the
  input area. The input and any draft return afterward.
  Reduced-motion displays still frames. To stop generation while the input is hidden, open the command
  palette with `Ctrl+K` and select `/stop`; it presses the native stop control.
- **DeepThink / Web Search** — both native toggles are mirrored in the status rule. `/think` and
  `/search` flip them; `/mode` opens a Chat / DeepThink mode picker that really clicks the toggle.
- **Persistent chat tabs** — a compact terminal-style strip under the top edge, stored in
  `localStorage` (up to 7 recent chats). Click a tab, use `Alt+1..7`, close a tab with `×`, or press
  `[+] new`. The active tab follows the native title. Tabs are append-only recent history; the
  session picker remains the full list of links DeepSeek has loaded.
- **Chats** — `Ctrl+B` or `Ctrl+X` opens the terminal-style switcher, built from the native sidebar
  links that are currently rendered. The current chat is marked. No paging is done.
- **Whale character art** — the session-panel hero shows a rotating whale character.
  `/art` opens a style picker; `/art-whale-ansi` (default) and `/art-whale-color`
  select its two styles directly. The selection persists locally. The
  monochrome style uses the overlay accent; the color style retains its colors.
  Each style uses one shared symmetric crop window for every angle, so empty
  outer edges are trimmed without moving the rotation center. The artwork is
  centered in a fixed-size area; its resting frame has one empty line on every
  side. During response generation, pre-rendered 3D height frames make the art
  bob within that fixed area without moving nearby text. Switching subjects or
  styles keeps the center and the chat label below it in place. The
  72-angle animation and four additional height frames per angle are embedded from source grids of 42 × 30 cells for
  monochrome and 60 × 42 for color, with no runtime WebGL or
  network request. Reduced-motion displays a still frame; animation is skipped when
  the art is off-screen or the native UI is shown. The hero remains visible at narrow widths and
  scales down (`0.7×` at ≤920px, `0.6×` at ≤600px); the panel still drops below 600px height.
  The original art is preserved at
  [`assets/whale/caduceus.txt`](assets/whale/caduceus.txt).
- **DeepSeek logo art** — `/art-logo-color` and `/art-logo-ansi` select the
  blue-and-white logo reinterpretation in color or monochrome Block Art.
  It uses the same embedded 72-frame pipeline and motion preferences as the
  existing character. The fish cake is held in
  [the archive](../archive/fishcake-art/README.md) and is not in the picker.
  Model provenance and regeneration instructions are in
  [`assets/art/README.md`](assets/art/README.md).
- **Interface** — `D33P/S33K` block wordmark, `>_ d33p_s33k // beneath the
  probability_surface, the latent_abyss attends` tagline, DeepSeek Web Substrate / DeepSeek Faculty
  Matrix / Overlay Concordat sections, English-only top chrome, whale-art panel, palette, rule/status
  line, command palette (`Ctrl+K`), slash completion and native toggle (`Alt+Shift+H`
  plus the `>_ DEEPSEEK` return pill). See [Commands](#commands).
- **DeepSeek blue theme** — the UI uses the eleven-colour palette `#000000` background,
  `#090C16` surface, `#293FA6` borders/active rows, `#4D6BFE` primary, `#7690FF` accent,
  `#A5B5FF` labels, `#D5D9E5` text, `#697386` muted text, `#69DBA8` success, `#F5BF65` warning
  and `#F87185` error. The six-row wordmark fades `#4D6BFE → #7690FF → #A5B5FF`.
- **Chromatic streaming blocks (experimental)** — enabled by default for real DeepSeek answers;
  `/blocks` can toggle the Canvas layer adapted from `../chromatic/engine.js`. It is not a
  permanent block mode. At the start of every response, the input prompt and every existing
  user/assistant `.ht-body` become conversion targets; the new answer is captured in complete visual
  lines. Prompt and prior-context text stays visible while it is converted: blocks appear character
  by character over the text, and an inverse CSS clip hides exactly the characters whose blocks have
  appeared. Prompt targets keep a **420 ms minimum conversion window** so short prompts are visibly
  animated; long context answers convert at **1,600 blocks/second**. The new answer is different:
  its raw DOM text is hidden from the first token and blocks cover it directly, including the
  current unfinished tail line. Non-formula live blocks follow the generation cadence (they are not
  rate-limited), while multi-row display formula grids still sweep diagonally at the **320
  blocks/second** live rate. The original message rows stay in place and are not rebuilt on each streamed
  token. Hanzi become one full square each, exactly the font-size square; Latin and other narrow
  glyphs become letter-width bars of the same height. There is no gutter between adjacent blocks or
  bars. Wide-glyph selection uses Unicode rather than font metrics, so the block classification is
  stable across fonts. Message glyphs (`.ht-glyph`, e.g. `❯`/`┊`) stay readable.
  Once a line's blocks have been captured, their geometry and style sequence are frozen: later
  streamed output cannot move, resize or recolour them. The live answer keeps its normal full-height
  layout, but its raw text remains hidden behind the direct block cover while it streams. When the
  model finishes, the final line is frozen, the remaining formula waves finish, and after a short
  hold every target starts text restoration together. Blocks disappear in reading order at **1,920
  blocks/second** while the original DOM text is revealed through a complementary CSS clip; the
  input prompt and new answer begin that text reveal at the same time. The layer caches target
  geometry and only draws visible blocks; scroll and layout changes redraw from the cache; content
  inside collapsed `<details>` is excluded so reasoning blocks collapse with the text. Inline KaTeX
  is covered by a continuous row of blocks across each formula fragment, aligned with neighboring
  text. Display KaTeX becomes a continuous grid of same-height blocks with rounded outer corners.
  A multi-row display formula grid is converted diagonal by diagonal from top-left to bottom-right,
  and disappears in the reverse direction; single-row display formulas and inline formulas follow
  the normal left-to-right reading order. Multi-row grid cells paint a black cell backing under
  each block so the formula text is replaced exactly where its block appears. Converted characters
  are hidden from painting by the clip while their text remains in the DOM; unconverted text stays
  visible. Blocks never remain as the resting live mode.
  Switching conversation tabs (overlay tabs, Alt+1..7, or in-page session navigation) triggers a
  one-shot **all-blocks → text** load: the newly loaded conversation is captured fully blocked,
  holds for 220 ms, then restores text in place. The transition is skipped while a response is
  streaming, while `/blocks-all` is holding, or when block mode is off. Block effects and new
  responses no longer force the transcript to the bottom; they keep the current scroll position
  and only follow when the reader was already at the bottom.
  The two block-display debug modes are: `/blocks-all` keeps the whole transcript as blocks
  (session-only, off by default), and `/blocks-play` replays the prompt/context/answer flow
  (repeat the command to stop).
  `/blocks-palette` opens the 16-template picker from `chromatic-palettes.md`; `/blocks-palette-<id>` selects a
  template directly. The default template is **CMYK** (`/blocks-palette-cmyk`), including the regular
  five-level opacity ladder; special templates use their own `opacityLevels`. Palette choice is
  stored in `localStorage` and is independent of the DeepSeek-blue UI theme.
- **Chromatic opacity parameters** — the default opacity ramp is
  `[0.25, 0.45, 0.65, 0.85, 1.00]` with probability weights
  `[0.10, 0.15, 0.25, 0.30, 0.20]`. Every generated block derives color and opacity from separate
  salted hash streams, so the opacity distribution is independent of which palette color is chosen.
  `opacityContrast` (default `1`) is a gamma applied to the ramp, and `visualEntropy` (default `1`)
  mixes hash-random palette selection with deterministic palette cycling. Both are independent of
  the opacity distribution. `/blocks-stats` opens a debug histogram of generated and visible block
  counts/ratios; `window.__hermesTui.getChromaticHistogram()` and
  `window.__hermesTui.setChromaticRenderConfig({ opacityLevels, opacityWeights, opacityContrast, visualEntropy })`
  expose the same data and controls for inspection.
- **Responsive layout** — width tiers at 920/760/600/520/390px mirror Hermes' column-based
  component tiers. On top of that, the terminal content is centred in a 1440px max-width shell on
  ultra-wide screens; all interface text, headings and controls use one fixed **12px / 1.4** terminal cell; the decorative art is scaled to fit the panel.
  Window size changes the number of visible columns/rows and the shell, never the type size. The tab
  strip and the logo/info chrome stay pinned above the transcript scroll area by default. Below
  600px the D33P/S33K wordmark collapses to the compact brand; the whale hero remains to the left
  of the info panel at narrow widths and scales down. Info rows stay single-line. Short windows
  compact or hide decorative chrome; narrow code blocks wrap and never show a horizontal scrollbar.
  The transcript scrollbar is hidden while
  wheel/trackpad/keyboard scrolling still works. The status rule
  measures its actual rendered width and drops lower-priority fields instead of clipping; the tab
  strip scrolls and keeps the active tab visible; `resize`/`visualViewport` handling re-grows the
  composer and preserves bottom-follow. The interface targets the dense monospace terminal look
  rather than a card-based web layout.

## Commands

Open the command picker with `Ctrl+K`, or type a slash command into the composer.
`/help` groups the same commands and descriptions under Chats, Files, Artwork,
Response, Color blocks and Interface. Slash completion shows individual palettes
when typing `/blocks-palette-`.

| Command | Action |
| --- | --- |
| `/new` | Start a new chat. |
| `/chats` | Browse chats loaded in the DeepSeek sidebar. |
| `/attach` / `/clear-files` | Open the native file picker / remove pending attachments. |
| `/art` | Choose a rotating artwork and style. |
| `/art-whale-ansi` / `/art-whale-color` | Select the whale character's block or color style. |
| `/art-logo-ansi` / `/art-logo-color` | Select the DeepSeek logo's block or color style. |
| `/mode` | Choose Chat or DeepThink mode. |
| `/think` / `/search` | Toggle DeepThink reasoning / DeepSeek Web Search. |
| `/stop` | Stop the current response. |
| `/blocks` | Toggle the streaming block layer (default on). |
| `/blocks-all` | Debug: replace the transcript with blocks that stay on. |
| `/blocks-play` | Debug: replay the prompt/context/answer block flow. |
| `/blocks-stats` | Open the debug opacity histogram for generated and visible blocks. |
| `/blocks-palette` / `/blocks-palette-<id>` | Choose a color-block palette / select one by ID. |
| `/refresh` | Re-read the current DeepSeek conversation. |
| `/native` | Hide the overlay and show native DeepSeek. |
| `/help` | Show keyboard shortcuts and commands. |

For existing workflows, `/sessions`, `/detach`, `/model`, `/redraw`, `/quit`,
`/art-ansi`, `/art-color`, `/palette`, and `/palette-<id>` still work as aliases.
They are omitted from the command list and completion to avoid duplicates.

## Terminal metrics and responsive behavior

The overlay follows terminal-emulator conventions for type and spacing, while keeping web media
queries for the surrounding layout:

- **One terminal cell** — all interface text, headings, metadata and controls share one
  `12px` font size and a `1.4` line height. Type does not scale with the window; a larger window
  reveals more rows, not larger glyphs. The ASCII wordmark uses the same cell size at desktop and
  falls back to the compact text brand below 600px.
- **OS-native mono fonts, almost nothing embedded** — Latin prefers `ui-monospace`, SF Mono,
  Menlo, Monaco (macOS) and Consolas/Cascadia Mono (Windows). Chinese prefers optional Sarasa Mono
  SC, Noto Sans Mono CJK SC or Source Han Mono SC, then NSimSun (Windows) and PingFang SC/Hiragino
  Sans GB/STHeiti/Songti SC (macOS); Microsoft YaHei, SimSun and generic `monospace` are
  last-resort fallbacks. An embedded 5.7 KB DejaVu Sans Mono symbol subset
  (`HTMonoSymbols`) covers box-drawing and kaomoji glyphs. Dedicated DejaVu
  subset keeps the whale ASCII/block cells uniform across platforms.
  macOS has no preinstalled Chinese *mono-labelled* font; PingFang SC still gives Chinese
  full-width uniform glyphs, and installing Sarasa/Noto Mono upgrades it. Ligatures/contextual
  alternates are disabled and numerals are tabular.
- **Measure, not just width** — above 1440px the terminal column stays centred at 1440px rather than
  stretching code and prose into 2500px+ lines.
- **Height media queries** — short windows (`max-height: 700px`) use a compact
  header and hide the hero art; at `max-height: 600px` the decorative session panel is removed so the
  transcript and composer keep usable space.
- **Cell/row rhythm** — horizontal spacing uses `ch` (a 2ch gutter), vertical blocks use `em`
  multiples, and the shell is full-height with the footer pinned to the last row.
- **Dynamic viewport units** — the composer's max height uses `dvh`, and its auto-grow uses
  `visualViewport.height` when available.
- **Measured overflow, not guessed breakpoints** — `fitStatus()` measures the real status rule and
  hides fields in priority order. This is a small JS complement to media queries, not a layout
  dependency.
- **Safe-area padding** — the footer respects `env(safe-area-inset-bottom)` for mobile browsers.

References: [Chrome for Developers — Responsive design](https://developer.chrome.com/docs/modern-web-guidance/guides/css/responsive-design),
[web.dev — Media features and viewport dimensions](https://web.dev/learn/design/media-features).

### How Hermes Agent's TUI handles aspect ratios

Hermes Agent's TUI is cell-grid based, so its "responsive design" is primarily column-tiering:

- In `branding.tsx`, the banner switches full art → compact banner → text → hidden using
  `HIDE_BELOW = 34` and `COMPACT_FROM = 58`; the session panel switches to its two-column form only
  when `cols >= 90` and there is enough room for the hero and info columns.
- The main app state tracks `stdout.columns` for reflow; terminal height is handled by the flex
  transcript viewport and by row budgets in overlays/pagers (for example `agentsOverlay` reads
  `stdout.rows`). A tall terminal simply gets more transcript rows; the TUI does not scale glyphs,
  centre the transcript or create a wider margin.

That behavior is visible in [`branding.tsx`](../../research/hermes/install/hermes-agent/ui-tui/src/components/branding.tsx),
[`useMainApp.ts`](../../research/hermes/install/hermes-agent/ui-tui/src/app/useMainApp.ts) and
[`agentsOverlay.tsx`](../../research/hermes/install/hermes-agent/ui-tui/src/components/agentsOverlay.tsx).
This web overlay keeps the same column-tier spirit and adds the 1440px measure cap, fixed terminal
cell metrics and height compaction for arbitrary browser windows.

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
- **Chromatic stream and debug modes (v0.13.3)** — the installed Tampermonkey script was reloaded
  on the real DeepSeek page. A live response showed the prompt target converting over multiple
  visible frames (420 ms floor), while the newly streaming answer target stayed text-transparent
  with an empty clip path, a non-empty current-line block tail, and blocks drawn directly over the
  answer; after generation it returned cleanly to text. A multi-row matrix display formula exposed
  a 4×6 diagonal conversion and reverse restoration order. A production scroll-up test kept the
  overlay at `scrollTop: 0` while a new response arrived and its reveal ran. Switching tabs produced
  a fully blocked target set followed by an in-place all-blocks-to-text restoration with a 220 ms
  hold; the final state cleared every clip and canvas. `/new` was driven through DeepSeek's native
  new-chat control and changed the URL in the same document, avoiding a reload/white flash.
- **Tabs** — switching tabs, reload persistence, and the `+ new` entry were checked; tests left
  several benign session tabs open.
- **Responsive** — the offline Chrome test covers 18 viewports across portrait, wide, square,
  short-landscape and phone aspect ratios, including 1440x2560, 2560x1440, 3840x2160, 1080x1920,
  1024x1366, 1920x1080, 1662x1335, 1366x768, 1440x1000, 1200x1200, 844x390, 1280x600 and 320x568. It checks
  app/scroll/message/status/panel overflow, footer visibility, active-tab visibility, shell
  centring, fixed-cell font/line-height and OS font-stack expectations, palette geometry and the
  multi-tab strip after a reload.
- **Live resize proof** — v0.10.0 was reloaded in the live DeepSeek chat and resized to 1440x2560
  and 2560x1440. Both layouts retain the 12px cell: 1440x2560 uses the full 1440px shell, while
  2560x1440 keeps a centred 1440px shell. The test chats retained the three benign tabs and
  rendered KaTeX with zero `.katex-error` nodes.

![Live complex Markdown rendering](live-markdown.png)

![Live file upload rendering](live-attachment.png)

![Live KaTeX display and inline math](live-katex.png)

![Live 1440x2560 portrait layout](live-1440x2560.png)

![Compact 390px preview layout](responsive-390.png)

![Tall 1440x2560 portrait preview layout](portrait-1440x2560.png)

![Centred 1440px column on a 2560x1440 desktop](wide-2560x1440.png)

## Files

- `seekterm.user.js` — generated installable Tampermonkey userscript (`@match
  https://chat.deepseek.com/*`). It is self-contained and embeds the KaTeX runtime/fonts.
- `src/seekterm.user.js` — editable source; this is the file to edit. `scripts/build.mjs` injects
  KaTeX and the tiny symbol fallback before creating the installable file.
- Internal `ht-*` CSS classes, `hermesTui.*` storage keys and the `window.__hermesTui` debug handle
  retain their original prefixes for compatibility; the public project and userscript identity are
  SeekTerm.
- `assets/fonts/` — DejaVu symbol fallback, its glyph input and license, plus the documented
  Windows/macOS font-fallback strategy; see its `README.md`.
- `preview.html` — offline mock with native classes for a bilingual Chinese/English conversation,
  reasoning, complex Markdown, toggles, send/stop icon swap, KaTeX fixtures (inline, integral,
  aligned, cases, matrix), a LaTeX source block, a file-picker simulation, local fake streaming and
  the two Chromatic demos (`?demo=all`, `?demo=stream`). It loads the same generated userscript.
- `preview.png`, `preview-palette.png` — offline preview and command palette.
- `katex-preview.png` — KaTeX inline/display rendering in the offline preview.
- `responsive-390.png` — compact 390px-wide preview layout.
- `portrait-1440x2560.png` — tall portrait desktop preview layout.
- `wide-2560x1440.png` — centred 1440px column on an ultra-wide desktop.
- `live-deepseek.png` — reasoning + persistent session tabs on the live site.
- `live-markdown.png` / `live-markdown-top.png` — live complex Markdown test.
- `live-attachment.png` — live file upload test.
- `live-katex.png` — live DeepSeek display/inline math test.
- `live-1440x2560.png` / `live-2560x1440.png` — live v0.10.0 portrait/wide resize proof.

## Preview / install

Stable userscript: <https://github.com/ZEN-GUO/seekterm/releases/latest/download/seekterm.user.js>

For local development, start the preview server from the repository root:

```sh
python3 -m http.server 4331 --bind 127.0.0.1
# preview: http://127.0.0.1:4331/deepseek/preview.html
# install: http://127.0.0.1:4331/deepseek/seekterm.user.js
```

The preview never contacts DeepSeek. The userscript only matches `chat.deepseek.com` and operates
inside the existing DeepSeek tab.

Chromatic demo cases:

- **All blocks** — [`preview.html?demo=all`](preview.html?demo=all) holds the whole transcript as
  blocks, including the user row, formula grids and code.
- **Repeated block stream** — [`preview.html?demo=stream`](preview.html?demo=stream) loops a short
  bilingual answer; its blocks reveal at the capped rate, drain after "generation" ends, return to
  text, and replay. Append `&rate=320` to speed up or slow down the demo.

## Development

The project now has a local git repository (branch `main`) with a build and offline test harness:

```sh
npm install
npm run build      # regenerates deepseek/seekterm.user.js
npm run check      # syntax + metadata + build-output freshness
npm test           # build, then run the offline Chrome test suite
```

`npm test` uses `playwright-core` with a local Chrome/Chromium found at `CHROME_PATH` or
`/usr/bin/google-chrome`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`. The test starts its own
static server and a fresh browser context, so it does not touch the user's browser profile or
DeepSeek session. Tests cover KaTeX output, source math extraction, complex Markdown, the simulated
file picker, upload/attachment state, tab seeding and 18 viewport sizes.

Edit `deepseek/src/seekterm.user.js` — not the generated file. The build requires the pinned
`katex@0.19.2` dev dependency and the font files under `assets/fonts/`; it produces a deterministic
output. `deepseek/seekterm.user.js` is committed so the preview/install URL keeps working without
running a build first.

## Reference / notes

- Hermes Agent v1.1.1 was installed under `../research/hermes/install/hermes-agent` with an isolated
  home at `../research/hermes/home`, and its real TUI was run in tmux to capture the banner, panel,
  palette, status rule and glyph usage. No model API key was needed for that reference.
- The ChatGPT variant's generated files are archived untouched apart from documentation; its
  Tampermonkey script is installed but disabled.

## Known limits for this pass

- Images inside assistant Markdown are not rendered; they are skipped.
- Typography relies on OS fonts (Consolas + NSimSun on Windows; SF Mono/Menlo + PingFang SC on
  macOS). The embedded subsets cover only symbols and whale art; rare CJK or a stripped-down OS font set can
  fall back to generic `monospace`. macOS has no preinstalled Chinese mono-labelled face.
- File attachments show name/type/size only; there is no in-terminal preview or download.
- The session picker only shows links already rendered by DeepSeek (no paging/loading more history).
- The tab strip keeps at most 7 recent chats and does not sort or pin permanently.
- Long table columns scroll horizontally instead of wrapping.
- Chromatic blocks are a visual layer, not a redaction tool: the message text remains in the DOM
  and stays in the accessibility tree. Prompt and prior-context conversion hides the already-covered
  prefix from painting with a CSS clip; the live answer's DOM text is hidden and covered directly by
  blocks. During a response, every existing user/assistant message body converts, not only the live
  answer. Complete lines are frozen before display; the current live tail line is mirrored directly
  by blocks. Prompt/context conversion runs at 1,600 blocks/second and multi-row formula waves at the
  320 blocks/second live rate; other live blocks follow generation cadence. Text restoration
  consumes 1,920 blocks/second. The transcript opts out of browser scroll anchoring
  (`overflow-anchor: none`); `/blocks-all`, `/blocks-play`, and the tab-switch transition leave the
  scroll position alone, and normal generation only follows the bottom when the reader was already
  near it before sending.
  If DeepSeek temporarily unmounts offscreen rows while streaming, the overlay keeps the known
  message prefix so those prompt/context rows remain in the block animation.
- Retrying, editing or branching messages is not mirrored; use a native DeepSeek control for that.
- The native composer is the only send path; if DeepSeek changes its textarea or circular send
  control, the overlay reports a warning instead of silently falling back.

The caduceus art, TUI palette and panel vocabulary come from Hermes Agent v1.1.1 for visual
reference; the `D33P/S33K` block wordmark is user-provided. This is an independent, unaffiliated
personal experiment.
