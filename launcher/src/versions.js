const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const FABRIC_META = 'https://meta.fabricmc.net/v2/versions';

let manifestCache = null;

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'FireLauncher' } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function listReleases() {
  if (!manifestCache) manifestCache = await fetchJson(MANIFEST_URL);
  return manifestCache.versions.filter((v) => v.type === 'release');
}

async function getVersionDetail(mcVersion) {
  if (!manifestCache) manifestCache = await fetchJson(MANIFEST_URL);
  const entry = manifestCache.versions.find((v) => v.id === mcVersion);
  if (!entry) throw new Error(`Версия ${mcVersion} не найдена`);
  return fetchJson(entry.url);
}

async function listFabricLoaders(mcVersion) {
  const loaders = await fetchJson(`${FABRIC_META}/loader/${mcVersion}`);
  return loaders.map((l) => ({ version: l.loader.version, stable: l.loader.stable }));
}

let fabricGameCache = null;

async function listFabricGameVersions() {
  if (!fabricGameCache) fabricGameCache = (await fetchJson(`${FABRIC_META}/game`)).map((v) => v.version);
  return fabricGameCache;
}

async function getFabricProfile(mcVersion, loaderVersion) {
  return fetchJson(`${FABRIC_META}/loader/${mcVersion}/${loaderVersion}/profile/json`);
}

module.exports = { listReleases, getVersionDetail, listFabricLoaders, listFabricGameVersions, getFabricProfile };
