const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Client } = require('minecraft-launcher-core');
const Handler = require('minecraft-launcher-core/components/handler');
const { getFabricProfile, getVersionDetail, listFabricLoaders } = require('./versions');

const { ensureJava } = require('./java');

const realCheckSum = Handler.prototype.checkSum;
const { syncFireClient } = require('./fireclient-manager');
const { unlockFps } = require('./performance');

async function prepareFabricVersion(gameDir, mcVersion, loaderVersion, vanilla) {
  const customId = `${mcVersion}-fabric-${loaderVersion}`;
  const dir = path.join(gameDir, 'versions', customId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${customId}.json`);
  const fabric = await getFabricProfile(mcVersion, loaderVersion);
  const merged = {
    id: customId,
    inheritsFrom: mcVersion,
    type: vanilla.type,
    time: fabric.time || vanilla.time,
    releaseTime: fabric.releaseTime || vanilla.releaseTime,
    mainClass: fabric.mainClass,
    arguments: vanilla.arguments,
    minecraftArguments: vanilla.minecraftArguments,
    libraries: fabric.libraries,
    assetIndex: vanilla.assetIndex,
    assets: vanilla.assets,
    javaVersion: vanilla.javaVersion
  };
  fs.writeFileSync(file, JSON.stringify(merged, null, 2));
  return customId;
}

function buildAuthorization(account) {
  const clientToken = crypto.randomUUID().replace(/-/g, '');
  if (account.type === 'microsoft') {
    return {
      access_token: account.accessToken,
      client_token: clientToken,
      uuid: account.uuid,
      name: account.username,
      user_properties: '{}',
      meta: { type: 'msa' }
    };
  }
  return {
    access_token: '0',
    client_token: clientToken,
    uuid: account.uuid,
    name: account.username,
    user_properties: '{}',
    meta: { type: 'mojang', demo: false }
  };
}

async function launchGame(options) {
  const { gameDir, instanceDir, mcVersion, loader, fireclientEnabled, fastLaunch, onLine, onProgress, onClose } = options;

  fs.mkdirSync(instanceDir, { recursive: true });
  const detail = await getVersionDetail(mcVersion);
  const required = detail.javaVersion?.majorVersion || 8;
  const javaPath = await ensureJava({ required, gameDir, onLine, onProgress });
  onLine(`[FireLauncher] Java: ${javaPath}`);
  await options.onJava?.(javaPath);
  if (options.unlockFps) {
    unlockFps(instanceDir);
    onLine('[FireLauncher] FPS: VSync и замедление без действий выключены');
  }

  const version = { number: mcVersion, type: 'release' };
  if (loader === 'fabric') {
    onLine('[FireLauncher] Подготовка профиля Fabric...');
    const loaderVersion = options.loaderVersion || (await listFabricLoaders(mcVersion))[0]?.version;
    if (!loaderVersion) throw new Error(`Fabric не поддерживает Minecraft ${mcVersion}`);
    version.custom = await prepareFabricVersion(gameDir, mcVersion, loaderVersion, detail);
  }

  const fc = await syncFireClient({
    modsDir: path.join(instanceDir, 'mods'),
    enabled: fireclientEnabled,
    loader,
    mcVersion,
    bundledJar: options.fireclientJar
  });
  onLine(`[FireLauncher] FireClient: ${fc.installed ? 'подключен' : 'не подключен'}`);

  let failure = '';
  const launcher = new Client();
  const emitLines = (chunk) => String(chunk).split(/\r?\n/).filter(Boolean).forEach(onLine);
  launcher.on('debug', (message) => {
    const text = String(message);
    if (text.includes('Launching with arguments')) return onLine('[FireLauncher] Запуск процесса Java...');
    if (/Failed to start due to|Couldn't start Minecraft/.test(text)) failure = text.replace('[MCLC]: ', '');
    emitLines(text);
  });
  launcher.on('data', emitLines);
  launcher.on('progress', onProgress);
  launcher.on('download-status', (e) => {
    if (e.type === 'version-jar') onProgress({ type: e.type, task: e.current, total: e.total });
  });
  launcher.on('close', onClose);

  const opts = {
    authorization: buildAuthorization(options.account),
    root: gameDir,
    version,
    javaPath,
    memory: { min: `${options.ramMinMb}M`, max: `${options.ramMaxMb}M` },
    overrides: { detached: false, gameDirectory: instanceDir, cwd: instanceDir, maxSockets: 16 }
  };
  if (options.launchArgs?.trim()) opts.customArgs = options.launchArgs.trim().split(/\s+/);

  if (fastLaunch) {
    onLine('[FireLauncher] Ускоренный запуск: проверка файлов по хэшу пропущена');
    Handler.prototype.checkSum = (_hash, file) => fs.existsSync(file);
  }
  try {
    const child = await launcher.launch(opts);
    if (!child) throw new Error(failure || 'Игра не запустилась. Подробности в консоли');
    return child;
  } finally {
    Handler.prototype.checkSum = realCheckSum;
  }
}

module.exports = { launchGame };
