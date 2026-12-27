// Windows CI: update an installed older build to the latest stable release through the real UI.
const { chromium } = require('playwright-core');
const { spawn, execFileSync } = require('child_process');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const exe = path.join(process.env.LOCALAPPDATA, 'Programs', 'firelauncher', 'FireLauncher.exe');
const expected = process.env.EXPECTED_VERSION;
const id = (name) => `[data-testid="${name}"]`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const powershell = (command) => execFileSync('powershell', ['-NoProfile', '-Command', command]).toString().trim();
const installedVersion = () => powershell(`(Get-Item '${exe}').VersionInfo.ProductVersion`);
const running = () => Number(powershell('@(Get-Process FireLauncher -ErrorAction SilentlyContinue).Count'));
const step = (name) => console.log('PASS', name);

async function open() {
  spawn(exe, ['--remote-debugging-port=9222'], { detached: true, stdio: 'ignore' }).unref();
  for (let attempt = 0; attempt < 40; attempt++) {
    await sleep(1000);
    try {
      const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
      const page = browser.contexts()[0].pages()[0];
      if (page) {
        page.setDefaultTimeout(90000);
        return page;
      }
    } catch {}
  }
  throw new Error('Launcher did not start');
}

(async () => {
  assert(installedVersion().startsWith('0.3.9'), installedVersion());
  let page = await open();
  await page.waitForSelector(id('update-dialog'));
  assert((await page.textContent(`${id('update-dialog')} h2`)).includes(expected));
  await page.screenshot({ path: 'update-1-offer.png' });
  step('new stable version offered with notes');

  await page.click(id('update-later-button'));
  await sleep(8000);
  assert.strictEqual((await page.evaluate(() => window.fire.update.get())).status, 'available');
  step('Later keeps the current version and downloads nothing');

  if (await page.locator(id('login-screen')).isVisible()) {
    await page.fill(id('offline-username-input'), 'Steve');
    await page.click(id('login-offline-button'));
  }
  await page.click(id('update-badge'));
  await page.click(id('update-download-button'));
  await page.waitForSelector(id('update-restart-button'), { timeout: 420000 });
  await page.screenshot({ path: 'update-2-ready.png' });
  step('downloaded after consent');

  await page.click(id('update-later-button'));
  await page.evaluate(() => window.fire.window.control('close')).catch(() => {});
  await sleep(25000);
  assert(installedVersion().startsWith('0.3.9'), installedVersion());
  assert.strictEqual(running(), 0);
  step('closing the launcher does not install without consent');

  page = await open();
  await page.waitForSelector(id('update-download-button'));
  await page.click(id('update-download-button'));
  await page.click(id('update-restart-button'), { timeout: 420000 });
  for (let attempt = 0; attempt < 60 && !(fs.existsSync(exe) && installedVersion().startsWith(expected) && running()); attempt++) await sleep(3000);
  assert(installedVersion().startsWith(expected), installedVersion());
  step(`updated to ${installedVersion()}`);
  await sleep(10000);
  assert(running() > 0);
  step('launcher restarted after the update');

  powershell('Get-Process FireLauncher -ErrorAction SilentlyContinue | Stop-Process -Force');
  await sleep(3000);
  page = await open();
  const { gameDir } = await page.evaluate(() => window.fire.settings.get());
  const jar = path.join(gameDir, 'mods', 'e2e-test.jar');
  fs.mkdirSync(path.dirname(jar), { recursive: true });
  fs.writeFileSync(jar, 'test');
  await page.click(id('nav-tab-mods'));
  await page.click(id('mods-tab-installed'));
  await page.click(id('my-mod-toggle-e2e-test.jar'));
  await page.waitForSelector(id('my-mod-toggle-e2e-test.jar.disabled'));
  assert(fs.existsSync(`${jar}.disabled`) && !fs.existsSync(jar));
  step('mod disabled');
  await page.click(id('my-mod-delete-e2e-test.jar.disabled'));
  await page.click(id('my-mod-confirm-button'));
  await page.waitForSelector(id('my-mods-empty'));
  assert(!fs.existsSync(`${jar}.disabled`));
  await page.screenshot({ path: 'update-3-mods.png' });
  step('mod moved to the recycle bin');

  const options = path.join(gameDir, 'options.txt');
  fs.writeFileSync(options, 'enableVsync:true\nmaxFps:30\n');
  await page.click(id('nav-tab-play'));
  await page.click(id('play-button'));
  const fastJava = () => powershell("(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\DirectX\\UserGpuPreferences' -ErrorAction SilentlyContinue).PSObject.Properties | Where-Object { $_.Value -eq 'GpuPreference=2;' } | ForEach-Object Name");
  const unlocked = () => fs.readFileSync(options, 'utf8').includes('enableVsync:false');
  for (let attempt = 0; attempt < 100 && !(unlocked() && fastJava()); attempt++) await sleep(3000);
  assert(unlocked() && fs.readFileSync(options, 'utf8').includes('maxFps:120'), fs.readFileSync(options, 'utf8'));
  step('VSync off and 30 FPS limit lifted before the game starts');
  assert(/java\.exe/i.test(fastJava()), fastJava());
  step(`high performance GPU set for ${fastJava()}`);
  powershell('Get-Process FireLauncher, java -ErrorAction SilentlyContinue | Stop-Process -Force; exit 0');
  process.exit(0);
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
