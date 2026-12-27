# Embedded terminal fonts

These WOFF2 files are inlined into the built userscript by `scripts/build.mjs`
as `data:` URIs, so the terminal overlay does not need the fonts installed or
network access. The source userscript keeps only a marker and the build adds
the five `@font-face` rules.

| File | Family in CSS | Source | Coverage |
| --- | --- | --- | --- |
| `jetbrains-mono-nl-regular.woff2` | `HTMonoLatin` 400 | JetBrains Mono NL 2.304 Regular | full Latin/symbol face |
| `jetbrains-mono-nl-bold.woff2` | `HTMonoLatin` 700 | JetBrains Mono NL 2.304 Bold | full Latin/symbol face |
| `noto-sans-mono-cjk-sc-regular.woff2` | `HTMonoCJK` 400 | Noto Sans Mono CJK SC 2.004 Regular | GB2312 + UI symbols |
| `noto-sans-mono-cjk-sc-bold.woff2` | `HTMonoCJK` 700 | Noto Sans Mono CJK SC 2.004 Bold | GB2312 + UI symbols |
| `dejavu-sans-mono-symbols.woff2` | `HTMonoSymbols` 400 | DejaVu Sans Mono | UI symbols, Braille, kaomoji fallback |

The CJK subsets include the 7,445 GB2312 characters plus the non-ASCII
characters used by the overlay. Rare CJK characters outside that set fall
back through the documented system font stack (`Noto Sans Mono CJK SC`,
`Source Han Mono SC`, `Sarasa Mono SC`, `WenQuanYi Zen Hei Mono`, and similar).

## Regeneration

Created with `fonttools` 4.69.1 and `brotli`:

```sh
python3 -m venv .venv-fonts
.venv-fonts/bin/pip install fonttools brotli

# JetBrains Mono NL: static TTF -> WOFF2
.venv-fonts/bin/python - <<'PY'
from fontTools.ttLib import TTFont
for src, dst in [
    ('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMonoNL-Regular.ttf', 'jetbrains-mono-nl-regular.woff2'),
    ('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMonoNL-Bold.ttf', 'jetbrains-mono-nl-bold.woff2'),
]:
    font = TTFont(src)
    font.flavor = 'woff2'
    font.save(dst)
PY

# Noto Sans Mono CJK SC (TTC face 7) subsets
.venv-fonts/bin/pyftsubset /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc \
  --font-number=7 --text-file=subset-chars.txt --layout-features='' --no-hinting \
  --flavor=woff2 --output-file=noto-sans-mono-cjk-sc-regular.woff2
.venv-fonts/bin/pyftsubset /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc \
  --font-number=7 --text-file=subset-chars.txt --layout-features='' --no-hinting \
  --flavor=woff2 --output-file=noto-sans-mono-cjk-sc-bold.woff2

# DejaVu Sans Mono UI-symbol fallback
.venv-fonts/bin/pyftsubset /usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf \
  --text-file=symbol-chars.txt --layout-features='' \
  --flavor=woff2 --output-file=dejavu-sans-mono-symbols.woff2
```

Font licenses are in `licenses/`. The generated files are included in the
project so `npm run build` needs neither Python nor the source fonts.
