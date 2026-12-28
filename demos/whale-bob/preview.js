const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const background = [8, 13, 20];
const density = { ':': .15, '░': .25, '▒': .50, '▓': .75, '█': 1 };
const blankRow = ' '.repeat(52), blankRgb = 'AA'.repeat(52);
const displays = ['whole', 'model', 'half'].map(id => document.getElementById(id));
const status = document.getElementById('status');
const play = document.getElementById('play'), rotation = document.getElementById('rotation');
let playing = true, locked = false, lockedAngle = 0, elapsed = 0, lastTime = 0, lastKey = '';

function toRows(frame) {
  const chars = frame.color.split('\n'), rgb = frame.rgb.split('\n');
  // 52×34: the production 52×32 crop plus one row on either side.
  return { chars: chars.slice(4, 38).map(row => row.slice(4, 56)),
    rgb: rgb.slice(4, 38).map(row => row.slice(8, 112)) };
}
function moveRows(rows, shift) {
  return { chars: rows.chars.map((_, row) => rows.chars[row - shift] ?? blankRow),
    rgb: rows.rgb.map((_, row) => rows.rgb[row - shift] ?? blankRgb) };
}
function color(code) {
  const n = (alphabet.indexOf(code[0]) << 6) | alphabet.indexOf(code[1]);
  return [(n >> 8) & 15, (n >> 4) & 15, n & 15].map(v => v * 17);
}
function blended(glyph, code) {
  if (glyph === ' ') return null;
  const c = color(code), d = density[glyph] ?? .5;
  return c.map((value, i) => Math.round(background[i] + (value - background[i]) * d));
}
const rgbCss = values => `rgb(${values.join(',')})`;
function renderStandard(rows) {
  return rows.chars.map((row, y) => {
    let html = '', run = '', previous = '';
    const flush = () => { if (run) html += previous ? `<span style="color:${previous}">${run}</span>` : run; run = ''; };
    for (let x = 0; x < row.length; x++) {
      const glyph = row[x], current = glyph === ' ' ? '' : rgbCss(color(rows.rgb[y].slice(x * 2, x * 2 + 2)));
      if (current !== previous) { flush(); previous = current; }
      run += glyph;
    }
    flush(); return html;
  }).join('\n');
}
function renderHalf(rows, shift) {
  // Even half-row offsets can reuse the original glyphs exactly. Odd offsets
  // combine upper/lower source rows in one fixed cell using half-block glyphs.
  if (shift % 2 === 0) return renderStandard(moveRows(rows, shift / 2));
  const cell = (halfY, x) => {
    const y = Math.floor((halfY - shift) / 2);
    if (y < 0 || y >= rows.chars.length) return null;
    return blended(rows.chars[y][x], rows.rgb[y].slice(x * 2, x * 2 + 2));
  };
  const lines = [];
  for (let y = 0; y < rows.chars.length; y++) {
    let html = '', run = '', previous = '';
    const flush = () => { if (run) html += previous ? `<span style="${previous}">${run}</span>` : run; run = ''; };
    for (let x = 0; x < 52; x++) {
      const upper = cell(y * 2, x), lower = cell(y * 2 + 1, x);
      let glyph = ' ', style = '';
      if (upper && lower) { glyph = '▀'; style = `color:${rgbCss(upper)};background-color:${rgbCss(lower)}`; }
      else if (upper) { glyph = '▀'; style = `color:${rgbCss(upper)}`; }
      else if (lower) { glyph = '▄'; style = `color:${rgbCss(lower)}`; }
      if (style !== previous) { flush(); previous = style; }
      run += glyph;
    }
    flush(); lines.push(html);
  }
  return lines.join('\n');
}
async function main() {
  const [baseResponse, modelResponse] = await Promise.all([
    fetch('/deepseek/assets/whale/frames.json'), fetch('./frames-3d.json')
  ]);
  if (!baseResponse.ok || !modelResponse.ok) throw new Error('无法加载字符帧');
  const [base, model] = await Promise.all([baseResponse.json(), modelResponse.json()]);
  const originals = base.frames.map(toRows);
  const cache = new Map();
  function cached(key, create) {
    if (!cache.has(key)) { if (cache.size > 48) cache.clear(); cache.set(key, create()); }
    return cache.get(key);
  }
  function render() {
    const angle = locked ? lockedAngle : Math.floor(elapsed / 12000 * 72) % 72;
    const phase = Math.sin(elapsed / 1400 * Math.PI * 2);
    const wholeShift = Math.round(phase), halfShift = Math.round(phase * 2);
    const height = Math.round((1 - phase) * 2); // positive model height is up
    const key = [angle, wholeShift, height, halfShift].join(':');
    if (key === lastKey) return;
    lastKey = key;
    displays[0].innerHTML = cached(`w:${angle}:${wholeShift}`, () => renderStandard(moveRows(originals[angle], wholeShift)));
    displays[1].innerHTML = cached(`m:${angle}:${height}`, () => renderStandard({chars: model.frames[angle][height].color.split('\n'), rgb: model.frames[angle][height].rgb.split('\n')}));
    displays[2].innerHTML = cached(`h:${angle}:${halfShift}`, () => renderHalf(originals[angle], halfShift));
  }
  function tick(now) {
    if (lastTime && playing) elapsed += Math.min(now - lastTime, 100);
    lastTime = now;
    render(); requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    playing = !playing; play.textContent = playing ? '暂停播放' : '继续播放';
    status.textContent = playing ? '模拟回答生成中' : '已暂停';
  });
  rotation.addEventListener('click', () => {
    if (!locked) lockedAngle = Math.floor(elapsed / 12000 * 72) % 72;
    locked = !locked; rotation.textContent = locked ? '恢复旋转' : '固定旋转角度';
    rotation.setAttribute('aria-pressed', String(locked)); lastKey = '';
  });
  status.textContent = '模拟回答生成中';
  requestAnimationFrame(tick);
}
main().catch(error => { status.textContent = `加载失败：${error.message}`; console.error(error); });
