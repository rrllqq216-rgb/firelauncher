const { contextBridge, ipcRenderer, webUtils } = require('electron');

function on(channel, fn) {
  const listener = (_e, payload) => fn(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('fire', {
  versions: {
    releases: () => ipcRenderer.invoke('versions:releases'),
    fabricGames: () => ipcRenderer.invoke('versions:fabricGames'),
    installed: () => ipcRenderer.invoke('versions:installed'),
    fabricLoaders: (mcVersion) => ipcRenderer.invoke('versions:fabricLoaders', mcVersion)
  },
  window: {
    control: (action) => ipcRenderer.invoke('window:control', action)
  },
  instances: {
    list: () => ipcRenderer.invoke('instances:list'),
    create: (data) => ipcRenderer.invoke('instances:create', data),
    update: (id, data) => ipcRenderer.invoke('instances:update', id, data),
    setActive: (id) => ipcRenderer.invoke('instances:setActive', id),
    openDir: (id) => ipcRenderer.invoke('instances:openDir', id),
    remove: (id) => ipcRenderer.invoke('instances:remove', id)
  },
  background: {
    get: (id) => ipcRenderer.invoke('background:get', id),
    screenshots: (id) => ipcRenderer.invoke('background:screenshots', id),
    useScreenshot: (id, name) => ipcRenderer.invoke('background:useScreenshot', id, name),
    pick: (id) => ipcRenderer.invoke('background:pick', id),
    reset: (id) => ipcRenderer.invoke('background:reset', id)
  },
  packs: {
    export: (id, options) => ipcRenderer.invoke('pack:export', id, options),
    startup: () => ipcRenderer.invoke('pack:startup'),
    open: (file) => ipcRenderer.invoke('pack:open', file),
    import: () => ipcRenderer.invoke('pack:import'),
    pathOf: (file) => webUtils.getPathForFile(file)
  },
  catalog: {
    search: (instanceId, query, offset) => ipcRenderer.invoke('catalog:search', instanceId, query, offset),
    options: (instanceId, projectId) => ipcRenderer.invoke('catalog:options', instanceId, projectId),
    plan: (instanceId, projectId, versionId) => ipcRenderer.invoke('catalog:plan', instanceId, projectId, versionId),
    install: (instanceId, projectId, versionId) => ipcRenderer.invoke('catalog:install', instanceId, projectId, versionId)
  },
  update: {
    get: () => ipcRenderer.invoke('update:get'),
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.invoke('update:install'),
    onState: (fn) => on('update:state', fn)
  },
  mods: {
    list: (instanceId) => ipcRenderer.invoke('mods:list', instanceId),
    setEnabled: (instanceId, file, enabled) => ipcRenderer.invoke('mods:setEnabled', instanceId, file, enabled),
    remove: (instanceId, file) => ipcRenderer.invoke('mods:remove', instanceId, file)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (partial) => ipcRenderer.invoke('settings:set', partial)
  },
  system: {
    ram: (instanceId) => ipcRenderer.invoke('system:ram', instanceId),
    openGameDir: () => ipcRenderer.invoke('system:openGameDir'),
    java: () => ipcRenderer.invoke('system:java')
  },
  auth: {
    loginOffline: (username) => ipcRenderer.invoke('auth:loginOffline', username),
    loginMicrosoft: () => ipcRenderer.invoke('auth:loginMicrosoft'),
    setActive: (id) => ipcRenderer.invoke('auth:setActive', id),
    removeAccount: (id) => ipcRenderer.invoke('auth:removeAccount', id)
  },
  game: {
    launch: (instanceId) => ipcRenderer.invoke('game:launch', instanceId),
    stop: () => ipcRenderer.invoke('game:stop')
  },
  onPackIncoming: (fn) => on('pack:incoming', fn),
  onPackProgress: (fn) => on('pack:progress', fn),
  onCatalogProgress: (fn) => on('catalog:progress', fn),
  onGameState: (fn) => on('game:state', fn),
  onDeviceCode: (fn) => on('auth:deviceCode', fn),
  onConsoleLine: (fn) => on('console:line', fn),
  onProgress: (fn) => on('launch:progress', fn)
});
