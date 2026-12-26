# Hermes TUI web harness

Current focus: **DeepSeek Chat** → [`deepseek/`](deepseek/README.md)

- Live preview: <http://127.0.0.1:4331/deepseek/preview.html>
- Install URL: <http://127.0.0.1:4331/deepseek/hermes-tui.user.js>
- Tampermonkey script: "Hermes TUI for DeepSeek" (v0.3.0, enabled)
- Target: `https://chat.deepseek.com/*`

The earlier ChatGPT version is preserved in [`archive/chatgpt/`](archive/chatgpt/README.md). Its
Tampermonkey copy ("Hermes TUI for ChatGPT", v0.1.3) remains installed but disabled. The older
Cgrun CRT userscript is also installed and disabled.

The DeepSeek variant now supports native file upload (`/attach`), DeepThink reasoning display,
persistent session tabs, a richer session picker and complex Markdown (tables, nested lists, task
lists, blockquotes, code, TeX-source formulas). See [`deepseek/README.md`](deepseek/README.md) for
scope, verification and limits.

The interface is a simulation of the Hermes Agent v1.1.1 TUI look, using that TUI's actual
HERMES-AGENT banner, caduceus session panel, palette and status rule. It deliberately keeps visual
effects minimal: no glow, curvature, scanlines or CRT amber recolor.

Both variants are independent, unaffiliated implementations for personal evaluation. Hermes Agent,
gpt-skin and Cgrun's CRT shell are third-party projects.

Serve this directory with:

```sh
cd /home/zenguo/projects/web-script/hermes-tui
python3 -m http.server 4331 --bind 127.0.0.1
```
