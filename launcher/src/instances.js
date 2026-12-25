const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getSettings, setSettings } = require('./store');

const DEFAULT_ID = 'default';
const ICONS = ['lava', 'grass', 'diamond', 'amethyst', 'gold', 'stone'];

function instanceDir(id) {
  const { gameDir } = getSettings();
  return id === DEFAULT_ID ? gameDir : path.join(gameDir, 'instances', id);
}

function countMods(id) {
  try {
    return fs.readdirSync(path.join(instanceDir(id), 'mods')).filter((f) => f.endsWith('.jar')).length;
  } catch {
    return 0;
  }
}

function ensureDefault() {
  const s = getSettings();
  if (s.instances) return;
  const instance = {
    id: DEFAULT_ID,
    name: 'Основная',
    icon: 'lava',
    mcVersion: s.selectedVersion,
    loader: s.selectedLoader,
    loaderVersion: '',
    fireclient: s.fireclientEnabled,
    lastPlayed: null,
    playtimeMs: 0
  };
  setSettings({ instances: [instance], activeInstanceId: DEFAULT_ID });
}

function listInstances() {
  ensureDefault();
  const s = getSettings();
  return {
    activeId: s.activeInstanceId,
    items: s.instances.map((i) => ({ ...i, modCount: countMods(i.id), isDefault: i.id === DEFAULT_ID }))
  };
}

function getInstance(id) {
  ensureDefault();
  const instance = getSettings().instances.find((i) => i.id === id);
  if (!instance) throw new Error('Сборка не найдена');
  return instance;
}

function clean(data) {
  const name = String(data.name || '').trim().slice(0, 40);
  if (!name) throw new Error('Введите название сборки');
  if (!/^[\w.\- ]+$/.test(String(data.mcVersion || ''))) throw new Error('Выберите версию Minecraft');
  const loader = data.loader === 'fabric' ? 'fabric' : 'vanilla';
  return {
    name,
    icon: ICONS.includes(data.icon) ? data.icon : ICONS[0],
    mcVersion: data.mcVersion,
    loader,
    loaderVersion: loader === 'fabric' ? String(data.loaderVersion || '') : '',
    fireclient: Boolean(data.fireclient)
  };
}

function createInstance(data) {
  ensureDefault();
  const instance = { id: crypto.randomUUID(), ...clean(data), lastPlayed: null, playtimeMs: 0 };
  setSettings({ instances: [...getSettings().instances, instance], activeInstanceId: instance.id });
  fs.mkdirSync(instanceDir(instance.id), { recursive: true });
  return instance;
}

function patchInstance(id, partial) {
  const next = { ...getInstance(id), ...partial };
  setSettings({ instances: getSettings().instances.map((i) => (i.id === id ? next : i)) });
  return next;
}

function updateInstance(id, data) {
  return patchInstance(id, clean({ ...getInstance(id), ...data }));
}

function forgetInstance(id) {
  const s = getSettings();
  const instances = s.instances.filter((i) => i.id !== id);
  setSettings({ instances, activeInstanceId: s.activeInstanceId === id ? DEFAULT_ID : s.activeInstanceId });
}

module.exports = {
  DEFAULT_ID, clean, instanceDir, countMods, listInstances, getInstance,
  createInstance, patchInstance, updateInstance, forgetInstance
};
