# Additional rotating artwork

`logo-frames.json` holds 72 pre-rendered angles
in color and monochrome block characters. The build embeds the data; the user
script does not download models or use WebGL at runtime. The monochrome variant
uses Unicode block characters and the current theme color; it does not emit ANSI
terminal escape sequences.

`logo-bob-frames.json` adds four 3D height frames per angle. The build crops only
shared empty edge cells across all angles and heights and keeps color data
aligned, so each frame retains its source rotation center. Resting frames have
one blank row on each side and share a fixed display area with the whale character.

The DeepSeek whale is built by `scripts/art-models/ventus-whale.js`, adapted
from [`meto-ventus/dsh-ventus-whale`](https://github.com/meto-ventus/dsh-ventus-whale),
commit `c439211835930e9876d8130887543b033ae8f327`, MIT License,
Copyright (c) 2026 Ventus. Its license is retained at
`scripts/art-models/VENTUS-LICENSE.txt`. It is a community interpretation of
the logo, not the Meshy model. The script retains its blue and white materials;
DeepSeek branding belongs to its owner.

The fish cake model and frames are preserved separately in
[`archive/fishcake-art`](../../../archive/fishcake-art/README.md), and are
not embedded in this version of the script.

To regenerate, start `npm run serve`, then run
`node scripts/generate-art-frames.mjs`, `node scripts/generate-art-frames.mjs --bob`, and `npm run build`. Set
`ART_GENERATOR_URL` or `CHROME_PATH` if needed. The generation uses Chrome WebGL;
rendering can vary with the browser and graphics driver.
