const FIRECLIENT_MC = '1.21.11';

const state = {
  settings: null,
  accounts: [],
  activeAccountId: null,
  builds: [],
  activeBuildId: null,
  releases: [],
  fabricGames: new Set(),
  installed: new Set(),
  game: { state: 'idle', instanceId: null }
};

const $ = (id) => document.getElementById(id);

const ICON_PATHS = {
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  boxes: '<rect x="3" y="3" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  terminal: '<path d="m5 7 5 5-5 5"/><path d="M12.5 18H19"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  puzzle: '<path d="M10 4.5a2 2 0 0 1 4 0V6h4v4h1.5a2 2 0 0 1 0 4H18v5h-5v-1.500a2 2 0 0 0-4 0V19H5v-5h1.500a2 2 0 0 0 0-4H5V6h5z"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M6 12h12"/>',
  square: '<rect x="6.5" y="6.5" width="11" height="11"/>',
  x: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.5h8.4A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 5-4.5 3 2.5 3.500-4 5 5"/>',
  share: '<path d="M12 15V4M8 7.500 12 3.500l4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13"/>',
  download: '<path d="M12 4v11M8 11.500l4 4 4-4M5 19.500h14"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1"/>',
  microsoft: '<path d="M4 4h7.3v7.3H4zM12.7 4H20v7.3h-7.3zM4 12.7h7.3V20H4zM12.7 12.7H20V20h-7.3z" fill="currentColor" stroke="none"/>'
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

const BLOCKS = {
  lava: ['#ff9a3d', '#e2511a', '#9c2c0d', 'Лава'],
  grass: ['#7cbf4b', '#8a6242', '#5f4230', 'Трава'],
  diamond: ['#8ff0e4', '#3fc1b9', '#23817f', 'Алмаз'],
  amethyst: ['#cfa6f5', '#9563c9', '#603c8c', 'Аметист'],
  gold: ['#ffe48a', '#edb92e', '#a8780f', 'Золото'],
  stone: ['#b9bcc2', '#868a92', '#585c64', 'Камень']
};

function blockIcon(name) {
  const [top, left, right] = BLOCKS[name] || BLOCKS.lava;
  return `<svg class="block" viewBox="0 0 64 64" aria-hidden="true" shape-rendering="geometricPrecision">
    <path fill="${top}" d="M32 5 58 18.500 32 32 6 18.500z"/><path fill="${left}" d="M6 18.500 32 32v27L6 45.500z"/><path fill="${right}" d="M58 18.500 32 32v27l26-13.500z"/>
    <path fill="#fff" opacity=".22" d="m32 5 8.700 4.500L32 14l-8.700-4.500zM14.700 14l8.600 4.500-8.600 4.500L6 18.500zM40.700 18.500l8.600 4.500-8.600 4.500-8.700-4.500z"/>
    <path fill="#000" opacity=".16" d="m6 27.500 8.700 4.500v9L6 36.500zM23.300 27.500 32 32v9l-8.700-4.500zM14.700 41l8.600 4.500v9L14.700 50z"/>
    <path fill="#000" opacity=".2" d="m58 27.500-8.700 4.500v9l8.700-4.500zM40.700 45.500 32 50v9l8.700-4.500z"/>
  </svg>`;
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function errorText(e) {
  return String(e.message || e).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '');
}

function toast(text, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = text;
  $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('hidden'), 4500);
  setTimeout(() => el.remove(), 5500);
}

function setToggle(el, on) {
  el.setAttribute('aria-checked', String(on));
}

function selectIn(container, attr, value) {
  container.querySelectorAll(`[data-${attr}]`).forEach((b) => b.classList.toggle('active', b.dataset[attr] === value));
}

function gb(mb) {
  return `${(mb / 1024).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} ГБ`;
}

function loaderName(build) {
  return build.loader === 'fabric' ? 'Fabric' : 'Vanilla';
}

function lastPlayedText(build) {
  if (!build.lastPlayed) return 'Ещё не запускалась';
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(build.lastPlayed).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return 'Сегодня';
  if (days === 1) return 'Вчера';
  return new Date(build.lastPlayed).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

function playtimeText(build) {
  const minutes = Math.floor(build.playtimeMs / 60000);
  if (!minutes) return '';
  return minutes < 60 ? `${minutes} мин в игре` : `${Math.floor(minutes / 60)} ч в игре`;
}

function supportsFireclient(build) {
  return build.loader === 'fabric' && build.mcVersion === FIRECLIENT_MC;
}

function activeBuild() {
  return state.builds.find((b) => b.id === state.activeBuildId) || state.builds[0];
}

function openDialog(html) {
  const dialog = $('dialog');
  dialog.innerHTML = html;
  dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  if (!dialog.open) dialog.showModal();
  return dialog;
}

function setView(view) {
  const changed = $('app').dataset.view !== view;
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('hidden', v.id !== `view-${view}`));
  $('app').dataset.view = view;
  moveNavGlider(view);
  if (changed) playEnter($(`view-${view}`));
  if (view === 'versions') refreshInstalled();
  if (view === 'mods') renderMods(!modsUi.items.length);
  if (view === 'settings') {
    renderMemory();
    loadJavaInfo();
  }
  if (view === 'console') scrollConsole();
}

document.querySelectorAll('[data-icon]').forEach((el) => {
  el.outerHTML = icon(el.dataset.icon);
});
