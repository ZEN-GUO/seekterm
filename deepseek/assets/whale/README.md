# Rotating whale artwork

`caduceus.txt` preserves the previous Hermes caduceus unchanged.
`frames.json` contains 72 pre-rendered angles for two styles. `bob-frames.json`
contains four additional 3D heights per angle; the base frame supplies the
middle height. ANSI Block Art
uses a 42 × 30 character grid; color uses 60 × 42 to retain
more detail within the same panel. The original grids remain unchanged in this
file. The build removes empty outer rows and columns with one shared symmetric
crop window per style across all angles and heights, keeping every angle at its source rotation
center and cropping color codes to the same boundaries as their glyphs. Resting
frames reserve a blank row on each side; all frames share a fixed display area.
`npm run build` inlines the resulting frames; the browser does not load these
files separately.

The source GLB and the Three.js/Draco generation dependencies are under
`source/`. They come from [banipest/deepseek-chan-3d](https://github.com/banipest/deepseek-chan-3d)
commit `37f99bf16377a1a25cc6bcf35662be366e030a56`. SHA-256 of `whale.glb`:
`e2dc3ef7779e13c0c6fc80c593c3df3208818e842669df153f5ba431300ade8b`.
Upstream's MIT license is saved as `source/MODEL-LICENSE.txt`; the included
libraries retain their own licenses. One indentation-only whitespace fix was
applied to `three.core.js`. The underlying community character may
have separate attribution and use requirements; see `THIRD_PARTY_NOTICES.md`.

To regenerate, install the project's npm dependencies, start `npm run serve`,
then in another terminal run:

```sh
node scripts/generate-whale-frames.mjs
node scripts/generate-whale-frames.mjs --bob
npm run build
```

Set `WHALE_GENERATOR_URL` for a different local port, or `CHROME_PATH` for a
nonstandard Chrome location. Generation uses Chrome WebGL and software rendering;
the exact rasterized result may vary by browser version. The regular userscript
build needs no WebGL and uses the checked-in `frames.json`.
