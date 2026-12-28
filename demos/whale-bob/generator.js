// Offline-only prototype generator. Match the production whale's camera,
// lighting, sampling, character ramp and color quantization.
import * as T from 'three';
import { GLTFLoader } from '/deepseek/assets/whale/source/vendor/loaders/GLTFLoader.js';
import { DRACOLoader } from '/deepseek/assets/whale/source/vendor/loaders/DRACOLoader.js';

const cols = 60, gridRows = 60, sx = 2, sy = 4, width = cols * sx, height = gridRows * sy;
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ramp = ':░░▒▒▓▓█';
const levels = [-0.65, -0.325, 0, 0.325, 0.65]; // Character rows, positive is up.
try {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.add(new T.AmbientLight(0xffffff, 2));
  const light = new T.DirectionalLight(0xffffff, 2); light.position.set(2, 4, 5); scene.add(light);
  const fill = new T.DirectionalLight(0xa5c4ff, 1); fill.position.set(-3, 2, -3); scene.add(fill);
  const draco = new DRACOLoader();
  draco.setDecoderPath('/deepseek/assets/whale/source/vendor/draco/');
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const model = (await loader.loadAsync('/deepseek/assets/whale/source/whale.glb')).scene;
  scene.add(model);
  const bounds = new T.Box3().setFromObject(model), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
  scene.remove(model);
  const pivot = new T.Group(); scene.add(pivot); model.position.sub(center); pivot.add(model);
  const aspect = 42 * .60 / 42;
  const cameraHeight = Math.max(size.y * 1.16, Math.hypot(size.x, size.z) * 1.12 / aspect);
  const cameraWidth = cameraHeight * aspect;
  const camera = new T.OrthographicCamera(-cameraWidth / 2, cameraWidth / 2, cameraHeight / 2, -cameraHeight / 2, .01, Math.max(size.length() * 10, 100));
  camera.position.set(0, 0, Math.max(size.length() * 3, 5)); camera.lookAt(0, 0, 0);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  function frame(angle, offset) {
    pivot.rotation.y = angle * Math.PI / 180;
    pivot.position.y = offset * cameraHeight / gridRows;
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, width, height); ctx.drawImage(renderer.domElement, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const rows = [], rgb = [];
    // Production's 42-row image starts at sampling row 9; preserve one extra
    // blank row above and below its shared 32-row crop (source rows 4..37).
    for (let row = 13; row < 47; row++) {
      let text = '', codes = '';
      for (let col = 4; col < 56; col++) {
        let count = 0, r = 0, g = 0, b = 0;
        for (let dy = 0; dy < sy; dy++) for (let dx = 0; dx < sx; dx++) {
          const i = ((row * sy + dy) * width + col * sx + dx) * 4;
          if (pixels[i + 3] < 96) continue;
          count++; r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2];
        }
        if (count < 2) { text += ' '; codes += 'AA'; continue; }
        const lum = (r * .2126 + g * .7152 + b * .0722) / (count * 255);
        text += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
        const q = v => Math.max(0, Math.min(15, Math.round((65 + .82 * v / count) / 17)));
        const code = (q(r) << 8) | (q(g) << 4) | q(b);
        codes += alphabet[code >> 6] + alphabet[code & 63];
      }
      rows.push(text); rgb.push(codes);
    }
    return { color: rows.join('\n'), rgb: rgb.join('\n') };
  }
  window.generateWhaleBob = () => ({ levels, frames: Array.from({ length: 72 }, (_, index) => levels.map(level => frame(index * 5, level))) });
  window.generatorReady = true;
} catch (error) { console.error(error); window.generatorError = String(error); }
