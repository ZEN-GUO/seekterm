# Font strategy

The terminal typography no longer embeds Latin or CJK fonts. It prefers fonts
that ship with Windows and macOS, then falls back to optional mono CJK faces
and finally the browser's generic `monospace`.

The CSS stack is:

```css
ui-monospace, "SF Mono", SFMono-Regular, Menlo, Monaco, Consolas,
"Cascadia Mono", "Lucida Console", "Courier New", "Sarasa Mono SC",
"Noto Sans Mono CJK SC", "Source Han Mono SC", "NSimSun", "PingFang SC",
"Hiragino Sans GB", "STHeiti", "Songti SC", "Microsoft YaHei", "SimSun",
"Noto Sans CJK SC", "WenQuanYi Zen Hei Mono", "DejaVu Sans Mono",
"HTMonoSymbols", monospace
```

Expected defaults:

- Windows: Consolas for Latin, NSimSun for Chinese (Microsoft YaHei/SimSun as
  later fallbacks).
- macOS: SF Mono/Menlo for Latin, PingFang SC for Chinese (Hiragino Sans GB,
  STHeiti, Songti SC as later fallbacks).
- If Sarasa Mono SC, Noto Sans Mono CJK SC or Source Han Mono SC is installed,
  it is preferred over the OS CJK fallback for Chinese.
- macOS has no preinstalled Chinese *mono-labelled* font; PingFang SC still
  gives Chinese full-width, uniform-width glyphs. Install Sarasa Mono SC or
  Noto Sans Mono CJK SC if you want a true mono-labelled Chinese face.

## Embedded fallback

Three small faces are embedded:

| File | Family | Why |
| --- | --- | --- |
| `dejavu-sans-mono-symbols.woff2` | `HTMonoSymbols` | Box-drawing and kaomoji fallback |
| `dejavu-mono-whale.woff2` | `HTWhaleMono` | ASCII and block symbols for the other whale styles |
| `dejavu-sans-braille.woff2` | `HTWhaleBraille` | U+2800–U+28FF, consistent fixed-width Braille cells for the whale art |

`symbol-chars.txt` is the glyph input (the non-ASCII characters referenced by
the userscript). The face is generated with:

```sh
python3 -m venv .venv-fonts
.venv-fonts/bin/pip install fonttools brotli
.venv-fonts/bin/pyftsubset /usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf \
  --text-file=symbol-chars.txt --layout-features='' \
  --flavor=woff2 --output-file=dejavu-sans-mono-symbols.woff2
```

The whale ASCII/block subset comes from DejaVu Sans Mono and can be regenerated
with `--unicodes=U+0020-007E,U+2588,U+2591-2593` and output file
`dejavu-mono-whale.woff2` using the same command.

The dedicated Braille subset comes from DejaVu Sans (not DejaVu Sans Mono, which
contains no Braille glyphs). It includes U+2800–U+28FF and is generated with:

```sh
.venv-fonts/bin/pyftsubset /usr/share/fonts/truetype/dejavu/DejaVuSans.ttf \
  --unicodes=U+2800-28FF --layout-features='' --flavor=woff2 \
  --output-file=dejavu-sans-braille.woff2
```

The generated files are committed; `npm run build` does not need Python or any
system font. Font licensing is in `licenses/`.
