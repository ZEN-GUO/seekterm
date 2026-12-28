#!/usr/bin/env node
// Generate the self-contained userscript's frames from the credited 3D asset.
// The local preview server is started separately with `npm run serve`.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bob=process.argv.includes('--bob');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();page.on('pageerror',e=>console.error(e));
  await page.goto(process.env.WHALE_GENERATOR_URL||'http://127.0.0.1:4331/scripts/whale-generator.html');
  await page.waitForFunction(()=>window.whaleReady||window.whaleError,{timeout:30000});
  const err=await page.evaluate(()=>window.whaleError);if(err)throw Error(err);
  let frames;
  if (bob) {
    frames=[];
    for(let i=0;i<72;i++) {
      frames.push(await page.evaluate(index=>window.renderWhaleBobAngle(index),i));
      if ((i+1)%12===0) console.log(`whale bob: ${i+1}/72 angles`);
    }
  } else frames=await page.evaluate(()=>window.renderWhaleFrames());
  const data=bob ? {version:1,levels:[-.65,-.325,.325,.65],frames} : {version:1,cols:42,rows:30,colorCols:60,colorRows:42,frames};
  await writeFile(path.join(root,'deepseek/assets/whale',bob?'bob-frames.json':'frames.json'),JSON.stringify(data));
  console.log(`Generated ${frames.length} frames per style`);
} finally {await browser.close();}
