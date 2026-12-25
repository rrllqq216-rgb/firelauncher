const versionsUi = { filter: 'all', group: null, error: '' };

function groupOf(id) {
  return id.split('.').slice(0, 2).join('.');
}

async function loadVersions() {
  versionsUi.error = '';
  renderVersions();
  try {
    const [releases, fabric] = await Promise.all([window.fire.versions.releases(), window.fire.versions.fabricGames()]);
    state.releases = releases;
    state.fabricGames = new Set(fabric);
  } catch {
    versionsUi.error = 'Список версий не загрузился. Проверьте интернет.';
  }
  renderVersions();
}

async function refreshInstalled() {
  state.installed = new Set(await window.fire.versions.installed());
  renderVersions();
}

function filteredVersions() {
  const query = $('versions-search').value.trim();
  return state.releases.filter((r) =>
    r.id.includes(query) &&
    (versionsUi.filter !== 'fabric' || state.fabricGames.has(r.id)) &&
    (versionsUi.filter !== 'installed' || state.installed.has(r.id)));
}

function versionRow(r) {
  const build = state.builds.find((b) => b.mcVersion === r.id);
  const date = new Date(r.releaseTime).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  return `<div class="version-row" data-version="${esc(r.id)}" data-testid="version-row-${esc(r.id)}">
    <strong>${esc(r.id)}</strong><span class="version-date">${date}</span>
    <span class="version-tags">${state.fabricGames.has(r.id) ? '<span class="tag">Fabric</span>' : ''}${state.installed.has(r.id) ? '<span class="tag tag-ok">Скачана</span>' : ''}</span>
    ${build ? `<button class="btn btn-small" data-act="play" data-build="${build.id}" ${state.game.state === 'idle' ? '' : 'disabled'} title="Сборка «${esc(build.name)}»" data-testid="version-play-${esc(r.id)}">${icon('play')}Играть</button>` : ''}
    <button class="btn btn-small" data-act="create" data-testid="version-create-${esc(r.id)}">${icon('plus')}Создать сборку</button>
  </div>`;
}

function renderVersions() {
  const list = $('versions-list');
  if (versionsUi.error) {
    $('versions-groups').innerHTML = '';
    list.innerHTML = `<div class="empty"><p>${versionsUi.error}</p><button class="btn" data-act="retry" data-testid="versions-retry-button">Повторить</button></div>`;
    return;
  }
  if (!state.releases.length) {
    list.innerHTML = '<p class="empty">Загружаем список версий</p>';
    return;
  }
  const found = filteredVersions();
  const counts = new Map();
  for (const r of found) counts.set(groupOf(r.id), (counts.get(groupOf(r.id)) || 0) + 1);
  if (!counts.has(versionsUi.group)) versionsUi.group = counts.keys().next().value;
  const searching = Boolean($('versions-search').value.trim());
  $('versions-groups').innerHTML = searching ? '' : [...counts].map(([g, n]) =>
    `<button data-group="${esc(g)}" class="${g === versionsUi.group ? 'active' : ''}" data-testid="version-group-${esc(g)}">${esc(g)}<em>${n}</em></button>`).join('');
  const rows = searching ? found : found.filter((r) => groupOf(r.id) === versionsUi.group);
  const emptyText = versionsUi.filter === 'installed' && !searching ? 'Скачанных версий пока нет. Версия появится здесь после первого запуска.' : 'Такой версии нет.';
  list.innerHTML = rows.map(versionRow).join('') || `<p class="empty">${emptyText}</p>`;
}

$('versions-search').addEventListener('input', renderVersions);
$('versions-filter').addEventListener('click', (e) => {
  if (!e.target.dataset.filter) return;
  versionsUi.filter = e.target.dataset.filter;
  selectIn($('versions-filter'), 'filter', versionsUi.filter);
  renderVersions();
});
$('versions-groups').addEventListener('click', (e) => {
  const button = e.target.closest('[data-group]');
  if (!button) return;
  versionsUi.group = button.dataset.group;
  renderVersions();
  $('versions-list').scrollTop = 0;
  playEnter($('versions-list'));
});
$('versions-list').addEventListener('click', (e) => {
  const button = e.target.closest('[data-act]');
  if (!button) return;
  if (button.dataset.act === 'retry') return loadVersions();
  if (button.dataset.act === 'play') return launchBuild(button.dataset.build);
  const mcVersion = button.closest('[data-version]').dataset.version;
  openBuildForm({ mcVersion, name: `Minecraft ${mcVersion}`, icon: 'grass', loader: state.fabricGames.has(mcVersion) ? 'fabric' : 'vanilla' });
});
