const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULTS = {
  accounts: [],
  activeAccountId: null,
  azureClientId: '',
  selectedVersion: '1.21.11',
  selectedLoader: 'fabric',
  fireclientEnabled: true,
  ramMode: 'auto',
  ramMinMb: 2048,
  ramMaxMb: 4096,
  launchArgs: '',
  fastLaunch: true,
  unlockFps: true,
  highPerformanceGpu: true,
  gpuEntries: [],
  animationMode: 'high',
  animationSpeed: 1,
  safeMode: true,
  safeModeLevel: 'soft',
  gameDir: '',
  instances: null,
  activeInstanceId: null
};

function filePath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function load() {
  try {
    const raw = fs.readFileSync(filePath(), 'utf8');
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS, gameDir: path.join(app.getPath('userData'), 'game') };
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(filePath()), { recursive: true });
  fs.writeFileSync(filePath(), JSON.stringify(data, null, 2));
}

let cache = null;

function getSettings() {
  if (!cache) cache = load();
  return cache;
}

function setSettings(partial) {
  cache = { ...getSettings(), ...partial };
  save(cache);
  return cache;
}

module.exports = { getSettings, setSettings, DEFAULTS };
