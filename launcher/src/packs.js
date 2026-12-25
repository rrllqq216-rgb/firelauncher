const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const { instanceDir, getInstance, createInstance, forgetInstance, clean } = require('./instances');
const { backgroundFile, setBackgroundFromBuffer, removeBackground } = require('./backgrounds');
const { FABRIC_API_MARKER, JAR_PREFIX } = require('./fireclient-manager');
const { retry } = require('./retry');

const FORMAT = 1;
const MANIFEST = 'firepack.json';
const BACKGROUND = 'background.jpg';
const MODRINTH_CDN = 'https://cdn.modrinth.com/';
const MAX_UNPACKED = 1024 ** 3;
const CONTENT = { mods: /\.jar(\.disabled)?$/i, resourcepacks: /\.zip$/i, shaderpacks: /\.zip$/i };
const HEADERS = { 'User-Agent': 'FireLauncher' };

const digest = (algorithm, data) => crypto.createHash(algorithm).update(data).digest('hex');

function contentFiles(root, folders) {
  const markerFile = path.join(root, 'mods', FABRIC_API_MARKER);
  const ownFabricApi = fs.existsSync(markerFile) ? fs.readFileSync(markerFile, 'utf8').trim() : null;
  return folders.flatMap((folder) => {
    const dir = path.join(root, folder);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
      .filter((n) => CONTENT[folder].test(n) && fs.statSync(path.join(dir, n)).isFile())
      .filter((n) => folder !== 'mods' || (!n.startsWith(JAR_PREFIX) && n !== ownFabricApi))
      .map((n) => ({ path: `${folder}/${n}`, file: path.join(dir, n) }));
  });
}

function configFiles(root) {
  const dir = path.join(root, 'config');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true })
    .map((n) => ({ path: `config/${n.split(path.sep).join('/')}`, file: path.join(dir, n) }))
    .filter(({ file }) => fs.statSync(file).isFile());
}

async function lookupModrinth(hashes) {
  if (!hashes.length) return {};
  const res = await fetch('https://api.modrinth.com/v2/version_files', {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ hashes, algorithm: 'sha1' })
  });
  if (!res.ok) throw new Error(`Modrinth ответил ${res.status}. Попробуйте позже`);
  return res.json();
}

async function exportPack(id, target, options) {
  const instance = getInstance(id);
  const root = instanceDir(id);
  const zip = new AdmZip();
  const folders = options.resources ? Object.keys(CONTENT) : ['mods'];
  const items = contentFiles(root, folders).map((i) => {
    const data = fs.readFileSync(i.file);
    return { ...i, data, sha1: digest('sha1', data) };
  });
  const known = await lookupModrinth(items.map((i) => i.sha1));
  const files = [];
  const bundled = [];
  for (const item of items) {
    const remote = known[item.sha1]?.files.find((f) => f.hashes.sha1 === item.sha1);
    if (remote?.url.startsWith(MODRINTH_CDN)) {
      files.push({ path: item.path, url: remote.url, sha512: remote.hashes.sha512, size: remote.size });
    } else {
      bundled.push(item.path);
      zip.addFile(`files/${item.path}`, item.data);
    }
  }
  if (options.config) {
    for (const item of configFiles(root)) zip.addFile(`files/${item.path}`, fs.readFileSync(item.file));
    const optionsFile = path.join(root, 'options.txt');
    if (fs.existsSync(optionsFile)) {
      zip.addFile('files/options.txt', Buffer.from(fs.readFileSync(optionsFile, 'utf8').replace(/^lastServer:.*$/m, 'lastServer:')));
    }
  }
  if (options.background && fs.existsSync(backgroundFile(id))) zip.addFile(BACKGROUND, fs.readFileSync(backgroundFile(id)));
  const { name, icon, mcVersion, loader, loaderVersion, fireclient } = instance;
  zip.addFile(MANIFEST, Buffer.from(JSON.stringify({ format: FORMAT, name, icon, mcVersion, loader, loaderVersion, fireclient, files }, null, 2)));
  await zip.writeZipPromise(target, { overwrite: true });
  return { modrinth: files.length, bundled };
}

function isSafePath(value) {
  if (typeof value !== 'string' || /[\\:\0]/.test(value)) return false;
  const parts = value.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return false;
  if (value === 'options.txt') return true;
  if (parts[0] === 'config') return parts.length > 1;
  return parts.length === 2 && Object.hasOwn(CONTENT, parts[0]) && CONTENT[parts[0]].test(parts[1]);
}

function readPack(file) {
  let zip;
  let manifest;
  try {
    zip = new AdmZip(file);
    manifest = JSON.parse(zip.getEntry(MANIFEST).getData().toString('utf8'));
  } catch {
    throw new Error('Это не файл сборки FireLauncher, или он повреждён');
  }
  if (manifest.format > FORMAT) throw new Error('Файл создан в более новой версии FireLauncher. Обновите лаунчер');
  if (manifest.format !== FORMAT || !Array.isArray(manifest.files)) throw new Error('Файл сборки повреждён');
  const entries = zip.getEntries().filter((e) => !e.isDirectory && e.entryName.startsWith('files/'));
  const validFiles = manifest.files.every((f) =>
    isSafePath(f.path) && String(f.url).startsWith(MODRINTH_CDN) && /^[0-9a-f]{128}$/.test(f.sha512));
  if (!validFiles || !entries.every((e) => isSafePath(e.entryName.slice(6)))) {
    throw new Error('В файле сборки есть недопустимые пути или ссылки. Импорт отменён');
  }
  if (zip.getEntries().reduce((sum, e) => sum + e.header.size, 0) > MAX_UNPACKED) throw new Error('Файл сборки слишком большой');
  return { zip, manifest, entries, instance: clean(manifest) };
}

function previewPack(file) {
  const { manifest, entries, instance } = readPack(file);
  const bundled = entries.map((e) => e.entryName.slice(6)).filter((p) => p.startsWith('mods/')).map((p) => p.slice(5));
  return { ...instance, downloads: manifest.files.length, sizeMb: Math.round(manifest.files.reduce((s, f) => s + (Number(f.size) || 0), 0) / 1048576), bundled };
}

async function downloadFile(root, item) {
  const res = await fetch(item.url, { headers: HEADERS });
  const name = path.posix.basename(item.path);
  if (!res.ok) throw new Error(`Не удалось скачать ${name}: Modrinth ответил ${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (digest('sha512', data) !== item.sha512) throw new Error(`Файл ${name} скачался с ошибкой`);
  await fs.promises.writeFile(path.join(root, item.path), data);
}

async function importPack(file, onProgress) {
  const { zip, manifest, entries, instance } = readPack(file);
  const created = createInstance(instance);
  const root = instanceDir(created.id);
  try {
    for (const folder of Object.keys(CONTENT)) fs.mkdirSync(path.join(root, folder), { recursive: true });
    for (const entry of entries) {
      const target = path.join(root, entry.entryName.slice(6));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, entry.getData());
    }
    const background = zip.getEntry(BACKGROUND);
    if (background) setBackgroundFromBuffer(created.id, background.getData());
    const queue = [...manifest.files];
    let done = 0;
    const worker = async () => {
      while (queue.length) {
        const item = queue.shift();
        await retry(() => downloadFile(root, item));
        onProgress({ task: ++done, total: manifest.files.length });
      }
    };
    const results = await Promise.allSettled(Array.from({ length: 6 }, worker));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) throw failed.reason;
  } catch (e) {
    fs.rmSync(root, { recursive: true, force: true });
    removeBackground(created.id);
    forgetInstance(created.id);
    throw e;
  }
  return created;
}

module.exports = { exportPack, previewPack, importPack };
