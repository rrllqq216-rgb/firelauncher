const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getSettings } = require('./store');
const { getInstance, instanceDir } = require('./instances');
const { FABRIC_API_MARKER, JAR_PREFIX } = require('./fireclient-manager');
const { retry } = require('./retry');

const API = 'https://api.modrinth.com/v2';
const CDN = 'https://cdn.modrinth.com/';
const HEADERS = { 'User-Agent': 'rrllqq216-rgb/firelauncher' };
const FABRIC_API_ID = 'P7dR8mSH';
const PAGE_SIZE = 20;
const SAFE_MIN_DOWNLOADS = { soft: 1000, strict: 100000 };
const PUBLIC_STATUS = ['approved', 'archived'];

async function api(route, params = {}, body) {
  const url = new URL(API + route);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, typeof value === 'object' ? JSON.stringify(value) : value);
  let res;
  try {
    res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: body ? { ...HEADERS, 'Content-Type': 'application/json' } : HEADERS,
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    throw new Error('Нет связи с Modrinth. Проверьте интернет');
  }
  if (!res.ok) throw new Error(`Modrinth ответил ${res.status}. Попробуйте позже`);
  return res.json();
}

function target(instanceId) {
  const instance = getInstance(instanceId);
  if (instance.loader !== 'fabric') throw new Error('Моды работают только в сборках с Fabric');
  return { mc: instance.mcVersion, dir: path.join(instanceDir(instance.id), 'mods') };
}

// Unknown status never hides a mod; only a known non-public one does.
function blocked(status) {
  return getSettings().safeMode && Boolean(status) && status !== 'unknown' && !PUBLIC_STATUS.includes(status);
}

async function projectsById(ids) {
  if (!ids.length) return new Map();
  return new Map((await api('/projects', { ids })).map((p) => [p.id, p]));
}

async function installedMods(dir) {
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.jar') && !n.startsWith(JAR_PREFIX)) : [];
  if (!names.length) return new Map();
  const byHash = Object.fromEntries(names.map((n) => [crypto.createHash('sha1').update(fs.readFileSync(path.join(dir, n))).digest('hex'), n]));
  const known = await api('/version_files', {}, { hashes: Object.keys(byHash), algorithm: 'sha1' });
  return new Map(Object.entries(known).map(([hash, version]) => [version.project_id, { file: byHash[hash], version }]));
}

async function search(instanceId, query, offset = 0) {
  const { mc, dir } = target(instanceId);
  const { safeMode, safeModeLevel } = getSettings();
  const facets = [['project_type:mod'], ['categories:fabric'], [`versions:${mc}`]];
  if (safeMode) facets.push([`downloads>=${SAFE_MIN_DOWNLOADS[safeModeLevel]}`]);
  const text = String(query || '').trim().slice(0, 100);
  const found = await api('/search', { query: text, facets, index: text ? 'relevance' : 'downloads', offset, limit: PAGE_SIZE });
  const [projects, installed] = await Promise.all([
    projectsById(found.hits.map((h) => h.project_id)).catch(() => new Map()),
    installedMods(dir).catch(() => new Map())
  ]);
  const items = found.hits.map((h) => ({
    id: h.project_id,
    slug: h.slug,
    title: h.title,
    description: h.description,
    icon: String(h.icon_url || '').startsWith(CDN) ? h.icon_url : null,
    author: h.author || null,
    downloads: h.downloads ?? null,
    followers: h.follows ?? null,
    updated: h.date_modified || null,
    status: projects.get(h.project_id)?.status || null,
    installed: installed.get(h.project_id)?.version.version_number || null
  })).filter((item) => !blocked(item.status));
  const next = offset + found.hits.length;
  return { items, next: found.hits.length && next < found.total_hits ? next : null };
}

async function compatibleVersions(projectId, mc) {
  const list = await api(`/project/${encodeURIComponent(projectId)}/version`, { loaders: ['fabric'], game_versions: [mc], include_changelog: 'false' });
  list.sort((a, b) => b.date_published.localeCompare(a.date_published));
  return { release: list.find((v) => v.version_type === 'release') || null, beta: list.find((v) => v.version_type === 'beta') || null };
}

async function options(instanceId, projectId) {
  const { mc, dir } = target(instanceId);
  const [versions, installed] = await Promise.all([compatibleVersions(projectId, mc), installedMods(dir)]);
  const brief = (v) => v && { id: v.id, number: v.version_number, date: v.date_published };
  return { mc, release: brief(versions.release), beta: brief(versions.beta), installed: installed.get(projectId)?.version.version_number || null };
}

async function resolve(instanceId, projectId, versionId) {
  const { mc, dir } = target(instanceId);
  const installed = await installedMods(dir);
  const fits = (v) => Boolean(v) && v.version_type !== 'alpha' && v.game_versions.includes(mc) && v.loaders.includes('fabric');
  const chosen = await api(`/version/${encodeURIComponent(versionId)}`);
  if (chosen.project_id !== projectId || !fits(chosen)) throw new Error('Эта версия не подходит сборке');

  const picked = new Map([[projectId, chosen]]);
  const present = new Set();
  const queue = [chosen];
  while (queue.length) {
    for (const dep of queue.shift().dependencies.filter((d) => d.dependency_type === 'required')) {
      let version = dep.version_id ? await api(`/version/${encodeURIComponent(dep.version_id)}`) : null;
      const id = dep.project_id || version?.project_id;
      if (!id) throw new Error(`Зависимости ${dep.file_name || ''} нет на Modrinth. Установка отменена`);
      if (picked.has(id)) continue;
      if (fits(installed.get(id)?.version)) {
        present.add(id);
        continue;
      }
      if (!fits(version)) {
        const found = await compatibleVersions(id, mc);
        version = found.release || found.beta;
      }
      if (!version) {
        const project = await api(`/project/${encodeURIComponent(id)}`);
        throw new Error(`Для зависимости «${project.title}» нет Release или Beta под Minecraft ${mc}. Установка отменена`);
      }
      picked.set(id, version);
      queue.push(version);
    }
  }

  const clashes = new Set();
  const incompatible = (v) => v.dependencies.filter((d) => d.dependency_type === 'incompatible').map((d) => d.project_id);
  for (const version of picked.values()) {
    for (const id of incompatible(version)) if (installed.has(id) || picked.has(id)) clashes.add(id);
  }
  for (const [id, mod] of installed) {
    if (!picked.has(id) && incompatible(mod.version).some((other) => picked.has(other))) clashes.add(id);
  }

  const projects = await projectsById([...picked.keys(), ...present, ...clashes]);
  const titleOf = (id) => projects.get(id)?.title || id;
  for (const id of picked.keys()) {
    if (blocked(projects.get(id)?.status)) throw new Error(`Safe Mode: проект «${titleOf(id)}» не прошёл модерацию Modrinth`);
  }
  const items = [...picked].map(([id, version]) => {
    const file = version.files.find((f) => f.primary) || version.files[0];
    return {
      title: titleOf(id),
      number: version.version_number,
      type: version.version_type,
      downloads: projects.get(id)?.downloads ?? null,
      size: file.size,
      dependency: id !== projectId,
      replaces: installed.get(id)?.file || null,
      file
    };
  });
  return {
    dir,
    items,
    present: [...present].map(titleOf),
    clashes: [...clashes].map(titleOf),
    usesFabricApi: picked.has(FABRIC_API_ID) || present.has(FABRIC_API_ID)
  };
}

async function plan(instanceId, projectId, versionId) {
  const { items, present, clashes } = await resolve(instanceId, projectId, versionId);
  return { items: items.map(({ file, ...item }) => item), present, clashes };
}

async function download(dir, file) {
  const name = path.basename(file.filename);
  if (!file.url.startsWith(CDN) || !name.endsWith('.jar')) throw new Error(`Файл ${name} не похож на мод с Modrinth`);
  const res = await fetch(file.url, { headers: HEADERS, signal: AbortSignal.timeout(180000) });
  if (!res.ok) throw new Error(`Не удалось скачать ${name}: Modrinth ответил ${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (crypto.createHash('sha512').update(data).digest('hex') !== file.hashes.sha512) throw new Error(`Файл ${name} скачался с ошибкой`);
  fs.writeFileSync(path.join(dir, `${name}.part`), data);
  return name;
}

async function install(instanceId, projectId, versionId, onProgress) {
  const { dir, items, clashes, usesFabricApi } = await resolve(instanceId, projectId, versionId);
  if (clashes.length) throw new Error(`Несовместимо с модом: ${clashes.join(', ')}`);
  fs.mkdirSync(dir, { recursive: true });
  const names = [];
  try {
    for (const item of items) {
      names.push(await retry(() => download(dir, item.file)));
      onProgress({ task: names.length, total: items.length });
    }
    for (const item of items) {
      if (item.replaces) fs.rmSync(path.join(dir, item.replaces), { force: true });
    }
    for (const name of names) fs.renameSync(path.join(dir, `${name}.part`), path.join(dir, name));
  } finally {
    for (const item of items) fs.rmSync(path.join(dir, `${path.basename(item.file.filename)}.part`), { force: true });
  }
  // Fabric API now belongs to the user, so turning FireClient off must not delete it.
  if (usesFabricApi) fs.rmSync(path.join(dir, FABRIC_API_MARKER), { force: true });
  return { installed: items.length };
}

module.exports = { search, options, plan, install };
