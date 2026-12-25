document.querySelectorAll('.nav-item').forEach((n) => n.addEventListener('click', () => setView(n.dataset.view)));
document.querySelectorAll('[data-window]').forEach((b) => b.addEventListener('click', () => window.fire.window.control(b.dataset.window)));

window.fire.onConsoleLine(logLine);
window.fire.onProgress(setProgress);
window.fire.onGameState(onGameState);
window.fire.onPackIncoming(openImport);
window.fire.onPackProgress(setImportProgress);
window.fire.onCatalogProgress(setModProgress);
window.fire.onDeviceCode(showDeviceCode);

async function boot() {
  state.settings = await window.fire.settings.get();
  applySettings();
  await refreshBuilds();
  setView('play');
  applyAccounts(state.settings);
  await loadVersions();
  const pack = await window.fire.packs.startup();
  if (pack) openImport(pack);
}

boot();
