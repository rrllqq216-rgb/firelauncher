const { spawnSync, execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { promisify } = require('util');
const AdmZip = require('adm-zip');

const { retry } = require('./retry');

const run = promisify(execFile);
const API = 'https://api.adoptium.net/v3/assets/latest';
const OS_NAMES = { win32: 'windows', darwin: 'mac', linux: 'linux' };
const JAVA_BIN = process.platform === 'win32' ? 'java.exe' : 'java';

function detectJava() {
  const candidates = [process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'java') : null, 'java'].filter(Boolean);
  for (const bin of candidates) {
    const res = spawnSync(bin, ['-version'], { windowsHide: true });
    if (res.error || res.status !== 0) continue;
    const text = String(res.stderr);
    const match = text.match(/version "(?:1\.)?(\d+)/);
    return { bin, major: match ? Number(match[1]) : null, is64: text.includes('64-Bit') };
  }
  return null;
}

function runtimeMajor(required) {
  return required === 16 ? 17 : required;
}

function findBin(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const name of fs.readdirSync(dir)) {
    for (const sub of ['bin', path.join('Contents', 'Home', 'bin')]) {
      const bin = path.join(dir, name, sub, JAVA_BIN);
      if (fs.existsSync(bin)) return bin;
    }
  }
  return null;
}

function listManagedJava(gameDir) {
  const root = path.join(gameDir, 'java');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((n) => /^\d+$/.test(n) && findBin(path.join(root, n))).map(Number).sort((a, b) => a - b);
}

async function findPackage(major) {
  const arches = process.arch === 'arm64' ? ['aarch64'] : ['x64'];
  if (process.arch === 'arm64' && process.platform !== 'linux') arches.push('x64');
  for (const arch of arches) {
    const res = await fetch(`${API}/${major}/hotspot?os=${OS_NAMES[process.platform]}&architecture=${arch}&image_type=jre`);
    if (res.status === 404) continue;
    if (!res.ok) throw new Error(`сервер Java ответил ${res.status}`);
    const [asset] = await res.json();
    if (asset) return asset.binary.package;
  }
  throw new Error('для этого компьютера нет готовой сборки');
}

async function downloadPackage(pkg, file, onProgress) {
  const res = await fetch(pkg.link);
  if (!res.ok) throw new Error(`сервер Java ответил ${res.status}`);
  const hash = crypto.createHash('sha256');
  const out = await fs.promises.open(file, 'w');
  let received = 0;
  try {
    for await (const chunk of res.body) {
      hash.update(chunk);
      await out.write(chunk);
      received += chunk.length;
      onProgress({ type: 'java', task: received, total: pkg.size });
    }
  } finally {
    await out.close();
  }
  if (hash.digest('hex') !== pkg.checksum) throw new Error('файл скачался с ошибкой, попробуйте ещё раз');
}

async function installJava(major, target, onProgress) {
  const temp = `${target}.tmp`;
  fs.rmSync(temp, { recursive: true, force: true });
  fs.mkdirSync(temp, { recursive: true });
  try {
    const pkg = await retry(() => findPackage(major));
    const archive = path.join(temp, pkg.name);
    await retry(() => downloadPackage(pkg, archive, onProgress));
    if (pkg.name.endsWith('.zip')) new AdmZip(archive).extractAllTo(temp, true);
    else await run('tar', ['-xzf', archive, '-C', temp]);
    fs.rmSync(archive);
    if (!findBin(temp)) throw new Error('архив повреждён');
    fs.rmSync(target, { recursive: true, force: true });
    fs.renameSync(temp, target);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

async function ensureJava({ required, gameDir, onLine, onProgress }) {
  const major = runtimeMajor(required);
  const target = path.join(gameDir, 'java', String(major));
  const managed = findBin(target);
  if (managed) return managed;
  const system = detectJava();
  if (system?.is64 && system.major === major) return system.bin;
  onLine(`[FireLauncher] Скачиваем Java ${major}...`);
  try {
    await installJava(major, target, onProgress);
  } catch (e) {
    const reason = ['terminated', 'fetch failed'].includes(e.message) ? 'соединение прервалось, проверьте интернет' : e.message;
    throw new Error(`Не удалось установить Java ${major}: ${reason}`);
  }
  onLine(`[FireLauncher] Java ${major} установлена`);
  return findBin(target);
}

function recommendedRamMb(modCount = 0) {
  const totalMb = Math.round(os.totalmem() / 1024 / 1024);
  const wanted = modCount > 100 ? 8192 : modCount > 30 ? 6144 : modCount > 3 ? 4096 : 3072;
  const limit = Math.floor(totalMb / 2 / 512) * 512;
  return { totalMb, recommendedMb: Math.max(1024, Math.min(wanted, limit)) };
}

module.exports = { detectJava, ensureJava, listManagedJava, recommendedRamMb };
