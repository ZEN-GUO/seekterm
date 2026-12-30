# Changelog

## 0.14.0 — 2026-12-29

- Rename the project to **SeekTerm**. The GitHub repository, userscript identity, generated file
  and documentation now use the SeekTerm name; internal storage keys and `ht-*` identifiers are
  retained for compatibility. Existing installs should remove the old "Hermes TUI for DeepSeek"
  userscript before installing SeekTerm.
- Rewrite the top-level README as a public project overview with installation, features, usage,
  limits, development and credits sections.

## 0.13.4 — 2026-12-28

- First public release.
- Extend the Gradient Sweep progress bar to fill the entire composer input width instead of
  stopping at 60 characters.

## 0.13.3 — 2026-12-28

- Render newly generated answer text directly as blocks: the live DOM text is hidden from the first
  token, completed lines and the current in-progress tail line are covered immediately, and
  non-formula blocks follow the generation cadence instead of a fixed reveal rate. Multi-row display
  formula grids still reveal diagonally, and restoration starts only after the full block structure
  (including formula waves) is ready.
- Use DeepSeek's native new-chat SPA control for `/new`, avoiding the full page reload and white
  flash.

## 0.13.2 — 2026-12-27

- Animate the active response marker with the CLI Kit planning spinner.
- Replace the composer input with a fast Gradient Sweep while generating;
  retain the prompt marker and restore the input and its draft afterward.
- Keep both effects still when the system requests reduced motion.

## 0.13.1 — 2026-12-27

- Animate all four artworks during response generation with pre-rendered 3D
  height frames while keeping their character grids and surrounding layout fixed.
- Play a one-shot all-blocks-to-text restore whenever the overlay switches
  conversation tabs, so a newly selected chat briefly loads as a full block
  transcript before revealing its text.
- Stop block effects from forcing the transcript to the bottom: new responses
  preserve the current scroll position, `/blocks-all` holds its anchor, and
  `/blocks-play` no longer auto-scrolls.

## 0.13.0 — 2026-12-27

- Give prompt targets a 420 ms minimum conversion window so short input prompts visibly animate
  instead of finishing in a single frame.
- Convert multi-row display KaTeX grids diagonal by diagonal (top-left to bottom-right) and remove
  them in the reverse order; keep inline and single-row display formulas in ordinary left-to-right
  order. Multi-row cells paint a black backing so the formula text is replaced where each block
  lands.
- Allow a complete display formula at the live frontier to enter the block queue atomically while
  preserving the unconverted trailing text line.
- Disable browser scroll anchoring on the transcript and verify `/blocks-all` toggles no longer
  nudge the scroll position; normal generation has no global text hiding or height clipping.

## 0.12.2 — 2026-12-27

- Convert visible text to blocks in place: characters stay on screen until their blocks appear, then
  are hidden with an inverse CSS clip. Prompt/context and the live answer now use this same
  text-to-block conversion instead of hiding the whole target before the block queue starts.
- Keep the live answer at full height while converting, so its unconverted text (including the
  current streaming line) remains visible; restoration uses the complementary clip to reveal text
  as blocks disappear.

## 0.12.1 — 2026-12-27

- Reveal frozen block rows as complete visual lines (with the first line of a target available
  immediately), while keeping the new-answer/context/text-restore rate hierarchy.
- Preserve the overlay's known message prefix when DeepSeek temporarily unmounts offscreen rows, so
  prompt and prior-answer context remain part of every block phase and are restored together.

## 0.12.0 — 2026-12-27

- At the start of every response, blockify the input prompt and the existing context answers, then
  restore every block target to original text character by character once the answer and its block
  queue are complete. The prompt and answer start their text restoration together.
- Keep every block's colour and geometry fixed once it appears; the chat rows and their block bodies
  are now preserved during streaming, and new live content is captured in complete visual lines.
- Raise the block rate to 320 blocks/second for the new answer, 1,600 for prior context, and 1,920
  for block removal, with `/blocks-play` replaying the full prompt/context/answer flow.

## 0.11.5 — 2026-12-27

- Trim shared empty art edges without moving each angle's rotation center, add
  one line of equal padding on all sides, and keep both artworks centered in the
  same stable display area.
- Align mixed text and inline math to their visual rows, snap block edges to
  device pixels, and render formulas continuously with rounded outer corners on
  display formulas.
- Keep Chromatic blocks streaming-only by default, returning the original text when an answer
  finishes. Keep `/blocks-all` as a session-only persistent-block debug mode and add
  `/blocks-play` for an auto-scrolling replay of the latest answer's block flow.

## 0.11.4 — 2026-12-26

- Add rotating DeepSeek logo artwork in color and ANSI Block Art.
- Keep the whale character's color and ANSI Block Art styles; archive the fish
  cake model and frames for later use.
- Group and clarify commands and their descriptions, with compatibility aliases
  for previous names and a scrollable help view.

## 0.11.3 — 2026-12-26

- Keep one blank character row above and below every whale-art style while
  maintaining the same panel size and label position between styles.

## 0.11.2 — 2026-12-26

- Trim the universally empty top and bottom rows from all whale-art styles,
  bringing the chat label upward while keeping its position stable.

## 0.11.1 — 2026-12-26

- Keep the whale-art area and the chat label stationary when switching styles,
  while sizing and centering all four artworks consistently.

## 0.11.0 — 2026-12-26

- Replace the session-panel caduceus with a rotating whale character; ANSI Block
  Art is the default. Switch with `/art`, `/art-ansi`, `/art-inverted`,
  `/art-braille`, or `/art-color`. The choice is saved in browser localStorage.
- Pre-render 72 frames per style into the installable userscript, so the live
  overlay needs neither WebGL nor a network connection to show the art. Respect
  reduced-motion and skip animation while the artwork or overlay is hidden.
- Save the original caduceus separately, and embed a small Braille font subset
  so its cells line up across platforms. Add browser coverage for each option.

## 0.10.0 — 2026-12-26

- Drop the large embedded Latin and CJK fonts. Typography now prefers fonts
  that ship with Windows and macOS: SF Mono/Menlo/Monaco plus Consolas/Cascadia
  Mono for Latin, and optional Sarasa/Noto/Source Han Mono followed by NSimSun
  (Windows) or PingFang SC/Hiragino/STHeiti/Songti (macOS) for Chinese.
- Keep only a 5.7 KB DejaVu Sans Mono symbol subset embedded for
  Braille/box/kaomoji fallback; the built userscript returns to roughly 740 KB.
- Replace the wordmark with the user-supplied D33P/S33K block art, and move
  the compact-brand breakpoint from 920px to 600px to match the narrower art.
- Update tests to assert the OS font stack, the single embedded symbol face,
  the small build size and the new wordmark.
## 0.9.0 — 2026-12-26

- Embed terminal fonts in the userscript so rendering does not depend on local
  installation or network: JetBrains Mono NL Regular/Bold (Latin),
  Noto Sans Mono CJK SC Regular/Bold (GB2312 plus overlay-symbol subset), and
  a DejaVu Sans Mono symbol subset for Braille/box/kaomoji fallback.
- Inject the five document-level `@font-face` rules from the build; keep the
  system mono stack as the fallback for rare CJK characters outside GB2312.
- Add font asset provenance, subset charset files and OFL/Bitstream Vera
  license copies under `deepseek/assets/fonts/`.
- Extend tests to force-load and verify all five embedded font faces.

## 0.8.0 — 2026-12-26

- Replace the fluid viewport font scale with terminal-emulator cell metrics:
  one fixed 12px font, 1.4 line height, 2ch gutter and `ch`/`em` spacing
  throughout the chrome and transcript. The wordmark uses the same cell at
  desktop and collapses to the compact brand below 920px.
- Set an explicit mono font stack: JetBrains Mono NL for Latin and Noto Sans
  Mono CJK SC (with Source Han/Sarasa/WenQuanYi fallbacks) for Chinese.
  Disable ligatures/contextual alternates/kerning and use tabular numerals.
- Remove all smaller web-style meta sizes from thinking, code headers,
  attachments, modal hints and modal footers, and normalize line heights.
- Update tests to assert the fixed 12px/16.8px cell across sampled UI
  elements, the Latinate/CJK font stack and the new spacing.

## 0.7.0 — 2026-12-26

- Replace the top wordmark with option A (`D33P/SEEK_AGENT`) from
  `research/deepseek-ascii-lab/index.html`; make the wordmark width-responsive.
- Remove all Chinese from the top TUI chrome and use an English-only, more
  oblique tagline: `>_ d33p_s33k // beneath the probability_surface, the
  latent_abyss attends`.
- Rename the top panel vocabulary to DeepSeek Web Substrate / DeepSeek Faculty
  Matrix / Overlay Concordat and rewrite the tool, capability and contract
  copy in a more technical, subterranean register.
- Allow the Overlay Concordat text to wrap instead of clipping; add tests for
  the option-A label, English-only chrome, wordmark fitting and the new labels.

## 0.6.0 — 2026-12-26

- Rebrand the overlay chrome for DeepSeek: 3-D slash-art DEEPSEEK wordmark,
  `>_ deepseek_web` tagline, DeepSeek Web Surface / DeepSeek Capabilities /
  Overlay Contract panel vocabulary, DeepSeek chat labels and return pill.
- Tighten the terminal density: 12px base type (fluid 12–14px, 15px cap for
  tall portrait windows), smaller logo cap, and a hidden transcript scrollbar
  while keeping wheel/keyboard scrolling.
- Update help overlay and preview copy to DeepSeek terminology and add Figlet
  3-D font attribution for the wordmark.
- Extend tests with branding assertions, hidden-scrollbar checks, density
  assertions and the 1662x1335 desktop viewport (18 viewport sizes total).

## 0.5.0 — 2026-12-25

- Fix tall/portrait and ultra-wide browser layouts: centre the terminal in a
  1440px max-width shell, use a fluid type scale driven by both viewport axes,
  and use a taller type scale for portrait aspect ratios (including
  1440x2560) so the interface uses the available height instead of staying at
  a small desktop size.
- Add height-aware responsive chrome: compact banner/hero below 700px height
  and hide the decorative session panel below 600px height. Uses `dvh`/safe
  area fallbacks and a visualViewport-aware composer.
- Add measured status-rule fitting so scaled type cannot clip the status line.
- Extend the offline test suite from 8 to 17 viewports, including 1440x2560,
  2560x1440, 3840x2160, 1080x1920, 1024x1366, 1200x1200 and 844x390, and
  assert shell centring, max width, type-scale tiers and height compaction.

## 0.4.0 — 2026-12-25

- Bundle KaTeX 0.19.2 (runtime, CSS and WOFF2 fonts) into the self-contained
  userscript. Inline and display math from DeepSeek's native `.katex` markup
  now render with KaTeX instead of TeX source.
- Add responsive chrome: fluid breakpoints for the banner, panel, status line,
  session tabs, composer and modal dialogs; hidden lower-priority status
  metrics on narrow screens; automatic reflow/scroll anchoring on resize.
- Split the editable source into `deepseek/src/hermes-tui.user.js`; the
  installable artifact is generated at `deepseek/hermes-tui.user.js`.
- Add reproducible npm build, metadata/version checks, offline browser tests
  (Playwright), third-party notices and a local git repository.

## 0.3.0 — 2026-12-25

- Add native file upload via `/attach` and `/detach`; mirror pending files in
  the composer and include sent files in user transcript rows.
- Render DeepThink reasoning from `.ds-think-content` as a collapsible
  `Thinking` section.
- Add persistent session tabs (max 7, `localStorage`, click/close/`+ new`,
  `Alt+1..7`) and a current-session marker in the picker.
- Improve complex Markdown rendering: nested lists, task lists, tables,
  blockquotes, horizontal rules and KaTeX-source extraction.
- Add `/detach`, `Ctrl+X` session shortcut, and a Hermes-style tmux-like tab
  strip.

## 0.2.0 — 2026-12-25

- First DeepSeek variant: native transcript/composer bridge, DeepThink and
  Smart Search toggles, Model picker, session picker, command palette, and
  native UI toggle.

## 0.1.3 — archived

- ChatGPT variant, preserved under `archive/chatgpt/` and disabled in
  Tampermonkey.
