// The updater only offers stable GitHub releases and never downloads or installs on its own.
function createUpdater({ autoUpdater, currentVersion, supported, onState }) {
  let state = { status: supported ? 'idle' : 'unsupported', current: currentVersion, version: null, notes: '', percent: 0, error: '' };
  const set = (partial) => {
    state = { ...state, ...partial };
    onState(state);
  };

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on('update-available', (info) => set({ status: 'available', version: info.version, notes: typeof info.releaseNotes === 'string' ? info.releaseNotes : '', error: '' }));
  autoUpdater.on('update-not-available', () => set({ status: 'none', error: '' }));
  autoUpdater.on('download-progress', (p) => set({ percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', () => set({ status: 'ready', percent: 100 }));
  autoUpdater.on('error', () => {});

  async function check() {
    if (['unsupported', 'checking', 'downloading', 'ready'].includes(state.status)) return state;
    set({ status: 'checking', error: '' });
    try {
      await autoUpdater.checkForUpdates();
    } catch (e) {
      if (e.code === 'ERR_UPDATER_NO_PUBLISHED_VERSIONS') set({ status: 'none' });
      else set({ status: 'failed', error: 'Не удалось проверить обновления. Проверьте интернет' });
    }
    return state;
  }

  async function download() {
    if (state.status !== 'available') return;
    set({ status: 'downloading', percent: 0, error: '' });
    try {
      await autoUpdater.downloadUpdate();
    } catch {
      set({ status: 'available', error: 'Не удалось скачать обновление. Проверьте интернет и повторите' });
    }
  }

  function install() {
    if (state.status === 'ready') autoUpdater.quitAndInstall(false, true);
  }

  return { get: () => state, check, download, install };
}

module.exports = { createUpdater };
