import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  await page.goto(process.env.ART_GENERATOR_URL||'http://127.0.0.1:4331/scripts/art-generator.html');
  await page.waitForFunction(()=>window.artReady||window.artError,{timeout:30000});
  const error=await page.evaluate(()=>window.artError); if(error) throw Error(error);
  for(const name of ['logo','fishcake']) {
    const data=await page.evaluate(subject=>window.renderArtFrames(subject),name);
    await writeFile(path.join(root,'deepseek/assets/art',`${name}-frames.json`),JSON.stringify(data));
    console.log(`Generated ${data.frames.length} frames for ${name}`);
  }
} finally {await browser.close();}
