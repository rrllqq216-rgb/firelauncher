const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getSettings, setSettings } = require('./src/store');
const { loginOffline, loginMicrosoft, forgetMicrosoft } = require('./src/auth');
const { DEFAULT_ID, instanceDir, countMods, listInstances, getInstance, createInstance, patchInstance, updateInstance, forgetInstance } = require('./src/instances');
const { readBackground, removeBackground, screenshotPath, listScreenshots, setBackgroundFromFile } = require('./src/backgrounds');
const { exportPack, previewPack, importPack } = require('./src/packs');
const { detectJava, listManagedJava, recommendedRamMb } = require('./src/java');
const { listReleases, listFabricLoaders, listFabricGameVersions } = require('./src/versions');
const catalog = require('./src/modrinth');
const { autoUpdater } = require('electron-updater');
const { createUpdater } = require('./src/updater');
const { launchGame } = require('./src/launcher-core');
const { applyGpuPreference } = require('./src/performance');

let win;
let gameState = 'idle';
let gameProcess = null;
let pendingPack = null;
let installingMod = false;

const PACK_FILTER = [{ name: 'Сборка FireLauncher', extensions: ['firepack'] }];
const packFromArgs = (args) => args.slice(1).find((a) => a.endsWith('.firepack')) || null;
let startupPack = packFromArgs(process.argv);

function defaultGameDir() {
  return path.join(app.getPath('userData'), 'game');
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 740,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#0f1012',
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (process.env.FIRE_DEBUG) {
    win.webContents.on('console-message', (_e, _level, message, line, sourceId) => {
      console.log(`[renderer] ${message} (${sourceId}:${line})`);
    });
    win.webContents.on('did-fail-load', (_e, code, desc) => console.log('[did-fail-load]', code, desc));
  }
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function receivePack(file) {
  if (!win || win.isDestroyed()) {
    startupPack = file;
    return;
  }
  if (win.isMinimized()) win.restore();
  win.focus();
  send('pack:incoming', file);
}

if (!app.requestSingleInstanceLock()) app.exit();
app.on('second-instance', (_e, argv) => {
  const file = packFromArgs(argv);
  if (file) receivePack(file);
  else if (win) win.focus();
});
app.on('open-file', (e, file) => {
  e.preventDefault();
  receivePack(file);
});

app.whenReady().then(() => {
  const s = getSettings();
  if (!s.gameDir) setSettings({ gameDir: defaultGameDir() });
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('versions:releases', async () => listReleases());
ipcMain.handle('versions:fabricGames', async () => listFabricGameVersions());
ipcMain.handle('versions:installed', () => {
  try {
    return fs.readdirSync(path.join(getSettings().gameDir, 'versions'))
      .filter((id) => fs.existsSync(path.join(getSettings().gameDir, 'versions', id, `${id}.jar`)))
      .map((id) => id.split('-fabric-')[0]);
  } catch {
    return [];
  }
});
ipcMain.handle('versions:fabricLoaders', async (_e, mcVersion) => listFabricLoaders(mcVersion));

ipcMain.handle('settings:get', () => getSettings());
ipcMain.handle('settings:set', (_e, partial) => setSettings(partial));

ipcMain.handle('system:ram', (_e, instanceId) => recommendedRamMb(countMods(instanceId || DEFAULT_ID)));
ipcMain.handle('system:openGameDir', () => shell.openPath(getSettings().gameDir));
ipcMain.handle('system:java', () => ({ system: detectJava(), managed: listManagedJava(getSettings().gameDir) }));

ipcMain.handle('window:control', (_e, action) => {
  if (action === 'minimize') win.minimize();
  else if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});

ipcMain.handle('instances:list', () => listInstances());
ipcMain.handle('instances:create', (_e, data) => createInstance(data));
ipcMain.handle('instances:update', (_e, id, data) => updateInstance(id, data));
ipcMain.handle('instances:setActive', (_e, id) => {
  getInstance(id);
  setSettings({ activeInstanceId: id });
});
ipcMain.handle('instances:openDir', (_e, id) => {
  const dir = instanceDir(getInstance(id).id);
  fs.mkdirSync(dir, { recursive: true });
  return shell.openPath(dir);
});
ipcMain.handle('instances:remove', async (_e, id) => {
  if (id === DEFAULT_ID) throw new Error('Основную сборку удалить нельзя');
  if (gameState !== 'idle') throw new Error('Сначала закройте игру');
  const dir = instanceDir(getInstance(id).id);
  try {
    if (fs.existsSync(dir)) await shell.trashItem(dir);
  } catch {
    throw new Error('Не удалось переместить папку сборки в корзину. Закройте открытые из неё файлы и попробуйте ещё раз');
  }
  removeBackground(id);
  forgetInstance(id);
});

ipcMain.handle('catalog:search', (_e, id, query, offset) => catalog.search(id, query, offset));
ipcMain.handle('catalog:options', (_e, id, projectId) => catalog.options(id, projectId));
ipcMain.handle('catalog:plan', (_e, id, projectId, versionId) => catalog.plan(id, projectId, versionId));
ipcMain.handle('catalog:install', async (_e, id, projectId, versionId) => {
  if (gameState !== 'idle') throw new Error('Сначала закройте игру');
  if (installingMod) throw new Error('Дождитесь окончания другой установки');
  installingMod = true;
  try {
    return await catalog.install(id, projectId, versionId, (p) => send('catalog:progress', p));
  } finally {
    installingMod = false;
  }
});

const updater = createUpdater({
  autoUpdater,
  currentVersion: app.getVersion(),
  supported: app.isPackaged && process.platform === 'win32',
  onState: (state) => send('update:state', state)
});
ipcMain.handle('update:get', () => updater.get());
ipcMain.handle('update:check', () => updater.check());
ipcMain.handle('update:download', () => updater.download());
ipcMain.handle('update:install', () => {
  if (gameState !== 'idle') throw new Error('Сначала закройте игру');
  if (installingMod) throw new Error('Дождитесь окончания установки мода');
  updater.install();
});

function assertModsFree() {
  if (gameState !== 'idle') throw new Error('Сначала закройте игру');
  if (installingMod) throw new Error('Дождитесь окончания установки мода');
}
ipcMain.handle('mods:list', (_e, id) => catalog.list(id));
ipcMain.handle('mods:setEnabled', (_e, id, file, enabled) => {
  assertModsFree();
  catalog.setEnabled(id, file, enabled);
});
ipcMain.handle('mods:remove', async (_e, id, file) => {
  assertModsFree();
  const target = catalog.modPath(id, file);
  try {
    await shell.trashItem(target);
  } catch {
    throw new Error('Не удалось переместить мод в корзину. Закройте программы, которые его используют');
  }
});

ipcMain.handle('background:get', (_e, id) => readBackground(id));
ipcMain.handle('background:screenshots', (_e, id) => listScreenshots(getInstance(id).id));
ipcMain.handle('background:useScreenshot', (_e, id, name) => setBackgroundFromFile(id, screenshotPath(getInstance(id).id, name)));
ipcMain.handle('background:reset', (_e, id) => removeBackground(getInstance(id).id));
ipcMain.handle('background:pick', async (_e, id) => {
  const { filePaths } = await dialog.showOpenDialog(win, {
    title: 'Фон сборки', properties: ['openFile'], filters: [{ name: 'Картинки', extensions: ['png', 'jpg', 'jpeg'] }]
  });
  if (!filePaths[0]) return false;
  setBackgroundFromFile(getInstance(id).id, filePaths[0]);
  return true;
});

ipcMain.handle('pack:export', async (_e, id, options) => {
  const name = getInstance(id).name.replace(/[<>:"/\\|?*]/g, '').trim() || 'Сборка';
  const { filePath } = await dialog.showSaveDialog(win, {
    title: 'Сохранить сборку', defaultPath: path.join(app.getPath('downloads'), `${name}.firepack`), filters: PACK_FILTER
  });
  if (!filePath) return null;
  const result = await exportPack(id, filePath, options);
  shell.showItemInFolder(filePath);
  return result;
});
ipcMain.handle('pack:startup', () => {
  const file = startupPack;
  startupPack = null;
  return file;
});
ipcMain.handle('pack:open', async (_e, file) => {
  if (!file) {
    const { filePaths } = await dialog.showOpenDialog(win, { title: 'Импорт сборки', properties: ['openFile'], filters: PACK_FILTER });
    if (!filePaths[0]) return null;
    file = filePaths[0];
  }
  const preview = previewPack(file);
  pendingPack = file;
  return preview;
});
ipcMain.handle('pack:import', async () => {
  if (!pendingPack) throw new Error('Выберите файл сборки');
  const created = await importPack(pendingPack, (p) => send('pack:progress', p));
  pendingPack = null;
  return created;
});

ipcMain.handle('auth:loginOffline', (_e, username) => {
  const account = loginOffline(username);
  const s = getSettings();
  const accounts = [...s.accounts.filter((a) => a.id !== account.id), account];
  setSettings({ accounts, activeAccountId: account.id });
  return account;
});

ipcMain.handle('auth:loginMicrosoft', async (event) => {
  const s = getSettings();
  const accountId = 'ms:' + crypto.randomUUID();
  const account = await loginMicrosoft(accountId, s.azureClientId, (code) => {
    event.sender.send('auth:deviceCode', code);
    shell.openExternal(code.verificationUri);
  });
  const fresh = getSettings();
  const accounts = [...fresh.accounts, { id: account.id, type: 'microsoft', uuid: account.uuid, username: account.username }];
  setSettings({ accounts, activeAccountId: account.id });
  return { id: account.id, type: 'microsoft', uuid: account.uuid, username: account.username };
});

ipcMain.handle('auth:setActive', (_e, id) => setSettings({ activeAccountId: id }));
ipcMain.handle('auth:removeAccount', (_e, id) => {
  const s = getSettings();
  if (String(id).startsWith('ms:')) forgetMicrosoft(id);
  const accounts = s.accounts.filter((a) => a.id !== id);
  const activeAccountId = s.activeAccountId === id ? (accounts[0]?.id || null) : s.activeAccountId;
  return setSettings({ accounts, activeAccountId });
});

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function setGameState(state, extra = {}) {
  gameState = state;
  send('game:state', { state, ...extra });
}

async function useFastGpu(javaPath) {
  if (process.platform !== 'win32') return;
  const { highPerformanceGpu: enabled, gpuEntries: owned } = getSettings();
  try {
    setSettings({ gpuEntries: await applyGpuPreference({ javaPath, enabled, owned }) });
    if (enabled) send('console:line', '[FireLauncher] Игре назначена мощная видеокарта');
  } catch (e) {
    send('console:line', `[FireLauncher] Не удалось назначить видеокарту: ${e.message}`);
  }
}

ipcMain.handle('game:stop', () => {
  if (gameProcess) gameProcess.kill();
});

ipcMain.handle('game:launch', async (_e, instanceId) => {
  if (gameState !== 'idle') throw new Error('Игра уже запущена');
  const instance = getInstance(instanceId);
  const s = getSettings();
  let account = s.accounts.find((a) => a.id === s.activeAccountId);
  if (!account) throw new Error('Сначала войдите в аккаунт');
  setGameState('launching', { instanceId });
  try {
    if (account.type === 'microsoft') {
      account = await loginMicrosoft(account.id, s.azureClientId, (code) => send('auth:deviceCode', code));
    }
    const ramMaxMb = s.ramMode === 'auto' ? recommendedRamMb(countMods(instanceId)).recommendedMb : s.ramMaxMb;
    const ramMinMb = Math.min(s.ramMode === 'auto' ? 1024 : s.ramMinMb, ramMaxMb);
    let startedAt = Date.now();
    gameProcess = await launchGame({
      gameDir: s.gameDir,
      instanceDir: instanceDir(instanceId),
      mcVersion: instance.mcVersion,
      loader: instance.loader,
      loaderVersion: instance.loaderVersion,
      ramMinMb,
      ramMaxMb,
      launchArgs: s.launchArgs,
      fastLaunch: s.fastLaunch,
      unlockFps: s.unlockFps,
      onJava: useFastGpu,
      account,
      fireclientEnabled: instance.fireclient,
      fireclientJar: path.join(__dirname, 'resources', 'fireclient-0.3.0.jar'),
      onLine: (line) => send('console:line', line),
      onProgress: (p) => send('launch:progress', p),
      onClose: (code) => {
        if (gameState !== 'running') return;
        const played = getInstance(instanceId).playtimeMs + (Date.now() - startedAt);
        patchInstance(instanceId, { playtimeMs: played });
        const stopped = gameProcess?.killed;
        gameProcess = null;
        send('console:line', `[FireLauncher] Игра завершена (код ${code})`);
        setGameState('idle', { instanceId, code: stopped ? 0 : code });
      }
    });
    startedAt = Date.now();
    patchInstance(instanceId, { lastPlayed: startedAt });
    setGameState('running', { instanceId });
  } catch (e) {
    gameProcess = null;
    setGameState('idle', { instanceId });
    throw e;
  }
});
