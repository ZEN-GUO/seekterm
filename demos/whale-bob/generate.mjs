import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error(error));
  await page.goto(process.env.WHALE_BOB_GENERATOR_URL || 'http://127.0.0.1:4347/demos/whale-bob/generator.html');
  await page.waitForFunction(() => window.generatorReady || window.generatorError, null, {timeout: 30000});
  const error = await page.evaluate(() => window.generatorError);
  if (error) throw new Error(error);
  const result = await page.evaluate(() => window.generateWhaleBob());
  await writeFile(new URL('./frames-3d.json', import.meta.url), JSON.stringify(result));
  console.log(`Generated ${result.frames.length} angles × ${result.levels.length} heights`);
} finally { await browser.close(); }
