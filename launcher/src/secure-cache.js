const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');

function fileFor(cacheName) {
  return path.join(app.getPath('userData'), 'auth', `${cacheName}.bin`);
}

function canEncrypt() {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
}

function cacheFactory({ cacheName }) {
  return {
    async getCached() {
      try {
        const raw = fs.readFileSync(fileFor(cacheName));
        if (canEncrypt()) return JSON.parse(safeStorage.decryptString(raw));
        return JSON.parse(raw.toString('utf8'));
      } catch {
        return {};
      }
    },
    async setCached(value) {
      fs.mkdirSync(path.dirname(fileFor(cacheName)), { recursive: true });
      const json = JSON.stringify(value);
      const buf = canEncrypt() ? safeStorage.encryptString(json) : Buffer.from(json, 'utf8');
      fs.writeFileSync(fileFor(cacheName), buf, { mode: 0o600 });
    },
    async setCachedPartial(partial) {
      const old = await this.getCached();
      await this.setCached({ ...old, ...partial });
    }
  };
}

function removeCache(cacheName) {
  try {
    fs.unlinkSync(fileFor(cacheName));
  } catch {}
}

module.exports = { cacheFactory, removeCache };
