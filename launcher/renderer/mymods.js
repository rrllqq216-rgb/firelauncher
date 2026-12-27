const myMods = { seq: 0, items: [], checked: true, buildId: null };

function myModCard(m, index) {
  const tags = `${m.enabled ? '' : '<span class="tag">Выключен</span>'}${m.managed ? '<span class="tag">Добавляет лаунчер</span>' : ''}`;
  return `<article class="mod-card ${m.enabled ? '' : 'mod-off'}" data-index="${index}" data-testid="my-mod-${esc(m.file)}">
    ${m.icon ? `<img class="mod-icon" src="${esc(m.icon)}" alt="" />` : `<span class="mod-icon">${icon('puzzle')}</span>`}
    <div class="mod-body">
      <div class="mod-title"><strong>${esc(m.title)}</strong>${tags}</div>
      <p>${m.version ? `Версия ${esc(m.version)}` : 'Нет данных с Modrinth'}</p>
      <small>${esc(m.file)}</small>
    </div>
    ${m.managed ? `<p class="mod-managed">Нужен для FireClient</p>` : `<div class="mod-actions">
      <button class="btn btn-small" data-my="toggle" data-testid="my-mod-toggle-${esc(m.file)}">${m.enabled ? 'Выключить' : 'Включить'}</button>
      <button class="btn btn-small btn-danger" data-my="remove" data-testid="my-mod-delete-${esc(m.file)}">${icon('trash')}Удалить</button>
    </div>`}
  </article>`;
}

async function renderMyMods() {
  const build = modsBuild();
  const seq = ++myMods.seq;
  const list = $('mods-installed');
  // Entrance animation only when another build is shown, not after every click.
  list.classList.toggle('still', myMods.buildId === build.id);
  if (myMods.buildId !== build.id) list.innerHTML = '<p class="empty">Читаем папку модов</p>';
  try {
    const result = await window.fire.mods.list(build.id);
    if (seq !== myMods.seq) return;
    Object.assign(myMods, result, { buildId: build.id });
    const note = build.loader === 'fabric' || !result.items.length ? '' : '<p class="warn-text" data-testid="my-mods-vanilla-note">Сборка без Fabric: эти моды не загрузятся.</p>';
    list.innerHTML = note + (result.items.map(myModCard).join('') || `<div class="empty" data-testid="my-mods-empty"><p>В сборке «${esc(build.name)}» пока нет модов.</p><button class="btn" data-my="catalog" data-testid="my-mods-open-catalog">Открыть каталог</button></div>`);
  } catch (e) {
    if (seq !== myMods.seq) return;
    myMods.buildId = null;
    list.innerHTML = `<p class="error-text" role="alert" data-testid="my-mods-error">${esc(errorText(e))}</p>`;
  }
}

async function changeMod(action) {
  try {
    await action();
  } catch (e) {
    toast(errorText(e), 'err');
  }
  modsUi.key = '';
  await refreshBuilds();
}

function confirmModChange(mod, remove) {
  const buildId = myMods.buildId;
  const act = () => changeMod(() => (remove ? window.fire.mods.remove(buildId, mod.file) : window.fire.mods.setEnabled(buildId, mod.file, !mod.enabled)));
  const losing = remove || mod.enabled;
  const needed = losing ? mod.requiredBy : [];
  const unchecked = losing && !myMods.checked;
  if (!remove && !needed.length && !unchecked) return act();
  const verb = remove ? 'Удалить' : 'Выключить';
  const dialog = openDialog(`<h2>${verb} «${esc(mod.title)}»?</h2>
    ${remove ? '<p>Файл мода переместится в корзину.</p>' : ''}
    ${needed.length ? `<p class="warn-text" data-testid="mod-required-warning">От него зависят: ${esc(needed.join(', '))}. Без него игра может не запуститься.</p>` : ''}
    ${unchecked ? '<p class="warn-text">Modrinth недоступен, поэтому зависимости не проверены.</p>' : ''}
    <div class="dialog-actions"><button class="btn" data-close data-testid="my-mod-cancel-button">Отмена</button><button class="btn btn-danger" id="my-mod-confirm" data-testid="my-mod-confirm-button">${verb}</button></div>`);
  $('my-mod-confirm').addEventListener('click', () => {
    dialog.close();
    act();
  });
}

function showModsTab(tab) {
  modsUi.tab = tab;
  selectIn($('mods-tabs'), 'tab', tab);
  $('view-mods').dataset.tab = tab;
  myMods.buildId = null;
  renderMods();
}

$('mods-tabs').addEventListener('click', (e) => e.target.dataset.tab && showModsTab(e.target.dataset.tab));
$('mods-installed').addEventListener('click', (e) => {
  const act = e.target.closest('[data-my]')?.dataset.my;
  if (!act) return;
  if (act === 'catalog') return showModsTab('catalog');
  confirmModChange(myMods.items[e.target.closest('[data-index]').dataset.index], act === 'remove');
});
