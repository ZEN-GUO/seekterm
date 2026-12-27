# Rotating whale artwork

`caduceus.txt` preserves the previous Hermes caduceus unchanged.
`frames.json` contains 72 pre-rendered angles for four styles. The three
monochrome styles use a 42 × 30 character grid; color uses 60 × 42 to retain
more detail within the same panel. The display removes three of the four empty rows at each edge of the
monochrome frames and four of the five empty rows at each edge of the color
frames, leaving one blank row above and below. The build verifies those areas
contain no artwork. `npm run build`
inlines it; the browser does not load these files separately.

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
npm run build
```

Set `WHALE_GENERATOR_URL` for a different local port, or `CHROME_PATH` for a
nonstandard Chrome location. Generation uses Chrome WebGL and software rendering;
the exact rasterized result may vary by browser version. The regular userscript
build needs no WebGL and uses the checked-in `frames.json`.
