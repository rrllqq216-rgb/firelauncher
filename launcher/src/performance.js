const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const run = promisify(execFile);
const GPU_KEY = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences';

// VSync drops a 60 Hz screen to 30 FPS whenever a frame is late, so it is turned off together with the AFK limit.
function unlockFps(dir) {
  const file = path.join(dir, 'options.txt');
  const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean) : [];
  const set = (key, value) => {
    const i = lines.findIndex((l) => l.startsWith(`${key}:`));
    if (i < 0) lines.push(`${key}:${value}`);
    else lines[i] = `${key}:${value}`;
  };
  set('enableVsync', 'false');
  set('inactivityFpsLimit', '"minimized"');
  const limit = lines.find((l) => l.startsWith('maxFps:'));
  if (limit && Number(limit.split(':')[1]) < 60) set('maxFps', '120');
  fs.writeFileSync(file, `${lines.join('\n')}\n`);
}

// Windows keys the GPU choice by the real java.exe, while "java" on PATH is often a shim.
async function javaExecutable(javaPath, exec = run) {
  if (path.isAbsolute(javaPath) && javaPath.endsWith('.exe')) return javaPath;
  const { stderr } = await exec(javaPath, ['-Dstderr.encoding=UTF-8', '-Dsun.stderr.encoding=UTF-8', '-XshowSettings:properties', '-version'], { windowsHide: true });
  const home = String(stderr).match(/^\s*java\.home = (.+)$/m)?.[1].trim();
  if (!home) throw new Error('не найдена папка Java');
  return path.join(home, 'bin', 'java.exe');
}

// Returns the registry entries created by the launcher, so only those are ever removed.
async function applyGpuPreference({ javaPath, enabled, owned, exec = run }) {
  const reg = (...args) => exec('reg', args, { windowsHide: true });
  if (!enabled) {
    for (const exe of owned) await reg('delete', GPU_KEY, '/v', exe, '/f').catch(() => {});
    return [];
  }
  const exe = await javaExecutable(javaPath, exec);
  const existed = await reg('query', GPU_KEY, '/v', exe).then(() => true, () => false);
  await reg('add', GPU_KEY, '/v', exe, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f');
  return existed || owned.includes(exe) ? owned : [...owned, exe];
}

module.exports = { unlockFps, applyGpuPreference };
