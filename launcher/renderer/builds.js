async function refreshBuilds() {
  const { activeId, items } = await window.fire.instances.list();
  state.builds = items;
  state.activeBuildId = activeId;
  $('nav-builds-count').textContent = items.length;
  renderBuilds();
  renderPlay();
  renderVersions();
  renderFireclient();
  renderMods();
}

async function selectBuild(id) {
  const changed = id !== state.activeBuildId;
  await window.fire.instances.setActive(id);
  await refreshBuilds();
  if (changed) playEnter(document.querySelector('.hero-body'));
}

function buildCard(b) {
  const busy = state.game.state !== 'idle';
  const facts = [lastPlayedText(b), playtimeText(b), b.modCount ? `Модов: ${b.modCount}` : ''].filter(Boolean);
  return `<article class="build-card ${b.id === state.activeBuildId ? 'active' : ''}" data-id="${b.id}" data-testid="build-card-${b.id}">
    <button class="build-main" data-act="select" data-testid="build-select-${b.id}">
      ${blockIcon(b.icon)}
      <span><strong>${esc(b.name)}</strong><span class="build-version">${esc(b.mcVersion)} ${loaderName(b)}</span></span>
    </button>
    <p>${facts.join(' · ')}</p>
    <div class="build-actions">
      <button class="btn btn-primary btn-small" data-act="play" ${busy ? 'disabled' : ''} data-testid="build-play-${b.id}">${icon('play')}Играть</button>
      <button class="btn btn-small btn-icon" data-act="edit" title="Настроить" aria-label="Настроить" data-testid="build-edit-${b.id}">${icon('sliders')}</button>
      <button class="btn btn-small btn-icon" data-act="folder" title="Открыть папку" aria-label="Открыть папку" data-testid="build-folder-${b.id}">${icon('folder')}</button>
      <button class="btn btn-small btn-icon" data-act="share" title="Поделиться" aria-label="Поделиться" data-testid="build-share-${b.id}">${icon('share')}</button>
      ${b.isDefault ? '' : `<button class="btn btn-small btn-icon btn-danger" data-act="remove" title="Удалить" aria-label="Удалить" data-testid="build-delete-${b.id}">${icon('trash')}</button>`}
    </div>
  </article>`;
}

function renderBuilds() {
  const query = $('builds-search').value.trim().toLowerCase();
  const found = state.builds.filter((b) => `${b.name} ${b.mcVersion} ${loaderName(b)}`.toLowerCase().includes(query));
  $('builds-grid').innerHTML = found.map(buildCard).join('') || '<p class="empty">По этому запросу сборок нет.</p>';
}

function confirmRemove(build) {
  const dialog = openDialog(`<h2>Удалить «${esc(build.name)}»?</h2>
    <p>Миры, моды и настройки этой сборки переместятся в корзину.</p>
    <p class="error-text" role="alert"></p>
    <div class="dialog-actions"><button class="btn" data-close data-testid="delete-cancel-button">Отмена</button><button class="btn btn-danger" id="confirm-remove" data-testid="delete-confirm-button">Удалить</button></div>`);
  $('confirm-remove').addEventListener('click', async () => {
    try {
      await window.fire.instances.remove(build.id);
      dialog.close();
      await refreshBuilds();
    } catch (e) {
      dialog.querySelector('.error-text').textContent = errorText(e);
    }
  });
}

function buildFormHtml(draft, isNew) {
  const versions = state.releases.length ? state.releases.map((r) => r.id) : [draft.mcVersion];
  return `<form id="build-form" data-testid="build-form">
    <h2>${isNew ? 'Новая сборка' : 'Настройка сборки'}</h2>
    <label for="bf-name">Название</label>
    <input id="bf-name" type="text" maxlength="40" value="${esc(draft.name)}" placeholder="Моя сборка" autocomplete="off" data-testid="build-name-input" />
    <label>Значок</label>
    <div class="icon-picker" id="bf-icons">${Object.keys(BLOCKS).map((k) => `<button type="button" data-block="${k}" title="${BLOCKS[k][3]}" aria-label="${BLOCKS[k][3]}" data-testid="build-icon-${k}">${blockIcon(k)}</button>`).join('')}</div>
    <div class="form-grid">
      <div><label for="bf-version">Версия Minecraft</label>
        <select id="bf-version" data-testid="build-version-select">${versions.map((v) => `<option ${v === draft.mcVersion ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
      <div><label>Загрузчик</label>
        <div class="segmented" id="bf-loader"><button type="button" data-loader="vanilla" data-testid="build-loader-vanilla">Vanilla</button><button type="button" data-loader="fabric" data-testid="build-loader-fabric">Fabric</button></div></div>
    </div>
    <div id="bf-fabric"><label for="bf-loader-version">Версия Fabric Loader</label><select id="bf-loader-version" data-testid="build-loader-version-select"></select></div>
    <div class="switch-row" id="bf-fc-row"><div><strong>FireClient</strong><small>Доступен для ${FIRECLIENT_MC} Fabric</small></div>
      <button type="button" class="toggle" role="switch" id="bf-fireclient" aria-label="FireClient" data-testid="build-fireclient-toggle"></button></div>
    <p class="error-text" id="bf-error" role="alert" data-testid="build-form-error"></p>
    <div class="dialog-actions"><button type="button" class="btn" data-close data-testid="build-cancel-button">Отмена</button><button class="btn btn-primary" id="bf-submit" data-testid="build-save-button">${isNew ? 'Создать' : 'Сохранить'}</button></div>
  </form>`;
}

async function syncBuildForm(draft) {
  const mcVersion = draft.mcVersion;
  const fabricOk = !state.fabricGames.size || state.fabricGames.has(mcVersion);
  if (!fabricOk) draft.loader = 'vanilla';
  selectIn($('bf-icons'), 'block', draft.icon);
  selectIn($('bf-loader'), 'loader', draft.loader);
  $('bf-loader').querySelector('[data-loader=fabric]').disabled = !fabricOk;
  setToggle($('bf-fireclient'), draft.fireclient && supportsFireclient(draft));
  $('bf-fireclient').disabled = !supportsFireclient(draft);
  $('bf-fabric').classList.toggle('hidden', draft.loader !== 'fabric');
  if (draft.loader !== 'fabric') return;
  const select = $('bf-loader-version');
  select.innerHTML = '<option value="">Последняя</option>';
  try {
    const loaders = await window.fire.versions.fabricLoaders(mcVersion);
    if (draft.mcVersion !== mcVersion || !select.isConnected) return;
    select.innerHTML = '<option value="">Последняя</option>' + loaders.map((l) => `<option>${esc(l.version)}</option>`).join('');
    select.value = loaders.some((l) => l.version === draft.loaderVersion) ? draft.loaderVersion : '';
  } catch {
    $('bf-error').textContent = 'Список версий Fabric не загрузился. Будет выбрана последняя.';
  }
}

function openBuildForm(source = {}) {
  const isNew = !source.id;
  const draft = { name: '', icon: 'lava', mcVersion: state.releases[0]?.id || FIRECLIENT_MC, loader: 'fabric', loaderVersion: '', fireclient: true, ...source };
  const dialog = openDialog(buildFormHtml(draft, isNew));
  syncBuildForm(draft);
  const update = (partial) => {
    Object.assign(draft, partial);
    syncBuildForm(draft);
  };
  $('bf-icons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-block]');
    if (b) update({ icon: b.dataset.block });
  });
  $('bf-loader').addEventListener('click', (e) => e.target.dataset.loader && update({ loader: e.target.dataset.loader }));
  $('bf-version').addEventListener('change', (e) => update({ mcVersion: e.target.value, loaderVersion: '' }));
  $('bf-loader-version').addEventListener('change', (e) => { draft.loaderVersion = e.target.value; });
  $('bf-fireclient').addEventListener('click', () => update({ fireclient: !draft.fireclient }));
  $('build-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    draft.name = $('bf-name').value;
    $('bf-submit').disabled = true;
    try {
      if (isNew) await window.fire.instances.create(draft);
      else await window.fire.instances.update(draft.id, draft);
      dialog.close();
      await refreshBuilds();
      if (isNew) setView('builds');
    } catch (err) {
      $('bf-error').textContent = errorText(err);
      $('bf-submit').disabled = false;
    }
  });
}

$('btn-create-build').addEventListener('click', () => openBuildForm());
$('builds-search').addEventListener('input', renderBuilds);
$('builds-grid').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const build = state.builds.find((b) => b.id === e.target.closest('[data-id]').dataset.id);
  if (act === 'select') selectBuild(build.id).then(() => setView('play'));
  if (act === 'play') launchBuild(build.id);
  if (act === 'edit') openBuildForm(build);
  if (act === 'folder') window.fire.instances.openDir(build.id);
  if (act === 'share') openExport(build);
  if (act === 'remove') confirmRemove(build);
});
