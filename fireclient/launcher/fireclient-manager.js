const fs = require('fs');
const path = require('path');

const SUPPORTED_MC = '1.21.11';
const JAR_PREFIX = 'fireclient-';
const FABRIC_API_MARKER = '.fireclient-fabric-api';

function isSupported({ loader, mcVersion }) {
  return String(loader).toLowerCase() === 'fabric' && mcVersion === SUPPORTED_MC;
}

function removeFireClient(modsDir) {
  if (!fs.existsSync(modsDir)) return;
  for (const file of fs.readdirSync(modsDir)) {
    if (file.startsWith(JAR_PREFIX) && file.endsWith('.jar')) fs.unlinkSync(path.join(modsDir, file));
  }
}

function hasFabricApi(modsDir) {
  return fs.readdirSync(modsDir).some((f) => /^fabric-api.*\.jar$/i.test(f));
}

async function downloadFabricApi(modsDir, mcVersion) {
  const url = `https://api.modrinth.com/v2/project/fabric-api/version?loaders=${encodeURIComponent('["fabric"]')}&game_versions=${encodeURIComponent(`["${mcVersion}"]`)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'FireLauncher' } });
  if (!res.ok) throw new Error(`Modrinth ответил ${res.status}`);
  const versions = await res.json();
  const version = versions.find((v) => v.version_type === 'release') || versions[0];
  if (!version) throw new Error('Fabric API для этой версии не найден');
  const file = version.files.find((f) => f.primary) || version.files[0];
  const jar = await fetch(file.url);
  if (!jar.ok) throw new Error(`Не удалось скачать Fabric API: ${jar.status}`);
  fs.writeFileSync(path.join(modsDir, file.filename), Buffer.from(await jar.arrayBuffer()));
  fs.writeFileSync(path.join(modsDir, FABRIC_API_MARKER), file.filename);
}

function removeOurFabricApi(modsDir) {
  const marker = path.join(modsDir, FABRIC_API_MARKER);
  if (!fs.existsSync(marker)) return;
  const jar = path.join(modsDir, fs.readFileSync(marker, 'utf8').trim());
  if (fs.existsSync(jar)) fs.unlinkSync(jar);
  fs.unlinkSync(marker);
}

// Вызывать перед каждым запуском сборки.
async function syncFireClient({ modsDir, enabled, loader, mcVersion, bundledJar }) {
  fs.mkdirSync(modsDir, { recursive: true });
  removeFireClient(modsDir);
  if (!enabled || !isSupported({ loader, mcVersion })) {
    removeOurFabricApi(modsDir);
    return { installed: false };
  }
  fs.copyFileSync(bundledJar, path.join(modsDir, path.basename(bundledJar)));
  if (!hasFabricApi(modsDir)) await downloadFabricApi(modsDir, mcVersion);
  return { installed: true };
}

module.exports = { isSupported, syncFireClient, SUPPORTED_MC };
