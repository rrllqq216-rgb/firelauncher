const SAFE_WARNING = 'После отключения Safe Mode в каталоге могут появиться малоизвестные и недостаточно проверенные моды. Некоторые из них могут содержать вредоносный код или иметь проблемы с безопасностью. Выключайте этот режим на свой риск.';
const BETA_WARNING = 'Для этого мода доступна только Beta-версия. Она может содержать ошибки и работать нестабильно. Вы действительно хотите продолжить?';
const STATUS_NAMES = { approved: 'одобрен Modrinth', archived: 'в архиве', unlisted: 'скрыт из списка', rejected: 'отклонён', withheld: 'удержан модерацией', processing: 'на проверке' };

const modsUi = { tab: 'catalog', buildId: null, items: [], next: null, key: '', seq: 0, flow: 0, loading: false };

const compact = (n) => (n === null ? 'нет данных' : new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(n));
const shortDate = (d) => (d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) : 'нет данных');
const modsBuild = () => state.builds.find((b) => b.id === modsUi.buildId) || activeBuild();

function modCard(m) {
  return `<article class="mod-card" data-id="${esc(m.id)}" data-testid="mod-card-${esc(m.slug)}">
    ${m.icon ? `<img class="mod-icon" src="${esc(m.icon)}" alt="" loading="lazy" />` : `<span class="mod-icon">${icon('puzzle')}</span>`}
    <div class="mod-body">
      <div class="mod-title"><strong>${esc(m.title)}</strong><span class="tag">Modrinth</span>${m.installed ? `<span class="tag tag-ok" data-testid="mod-installed-${esc(m.slug)}">Установлен ${esc(m.installed)}</span>` : ''}</div>
      <p>${esc(m.description || 'Описания нет')}</p>
      <small>Автор: ${esc(m.author || 'нет данных')} · Загрузок: ${compact(m.downloads)} · Подписчиков: ${compact(m.followers)} · Обновлён: ${shortDate(m.updated)} · Статус: ${esc(STATUS_NAMES[m.status] || m.status || 'нет данных')}</small>
    </div>
    <div class="mod-actions">
      <button class="btn btn-primary btn-small" data-act="install" data-testid="mod-install-${esc(m.slug)}">${m.installed ? 'Другая версия' : 'Установить'}</button>
      <a class="btn btn-small" href="https://modrinth.com/mod/${encodeURIComponent(m.slug)}" target="_blank" data-testid="mod-page-${esc(m.slug)}">Страница</a>
    </div>
  </article>`;
}

function modsStatus(html) {
  $('mods-status').innerHTML = html;
}

async function loadMods(more = false) {
  const build = modsBuild();
  const seq = ++modsUi.seq;
  if (!more) {
    $('mods-list').innerHTML = '';
    modsUi.items = [];
    modsUi.next = 0;
  }
  if (build.loader !== 'fabric') {
    modsStatus(`<p class="empty" data-testid="mods-vanilla-notice">Сборка «${esc(build.name)}» без загрузчика модов (Vanilla). Выберите сборку с Fabric.</p>`);
    return;
  }
  modsStatus('<p class="empty" data-testid="mods-loading">Ищем на Modrinth</p>');
  try {
    const result = await window.fire.catalog.search(build.id, $('mods-search').value, modsUi.next);
    if (seq !== modsUi.seq) return;
    const fresh = result.items.filter((m) => !modsUi.items.some((old) => old.id === m.id));
    modsUi.items.push(...fresh);
    modsUi.next = result.next;
    $('mods-list').insertAdjacentHTML('beforeend', fresh.map(modCard).join(''));
    const moreButton = result.next === null ? '' : '<button class="btn" data-act="more" data-testid="mods-more-button">Показать ещё</button>';
    modsStatus(modsUi.items.length ? moreButton : `<p class="empty" data-testid="mods-empty">Ничего не найдено.${state.settings.safeMode ? ' Safe Mode скрывает моды с малым числом загрузок.' : ''}</p>${moreButton}`);
  } catch (e) {
    if (seq !== modsUi.seq) return;
    modsUi.key = '';
    modsStatus(`<div class="empty"><p class="error-text" role="alert" data-testid="mods-error">${esc(errorText(e))}</p><button class="btn" data-act="${more ? 'more' : 'retry'}" data-testid="mods-retry-button">Повторить</button></div>`);
  }
}

function renderMods(force = false) {
  if ($('app').dataset.view !== 'mods') return;
  const build = modsBuild();
  modsUi.buildId = build.id;
  $('mods-build').innerHTML = state.builds.map((b) => `<option value="${esc(b.id)}" ${b.id === build.id ? 'selected' : ''}>${esc(b.name)}: ${esc(b.mcVersion)} ${loaderName(b)}</option>`).join('');
  if (modsUi.tab === 'installed') return renderMyMods();
  const { safeMode, safeModeLevel } = state.settings;
  setToggle($('toggle-safe'), safeMode);
  selectIn($('safe-level'), 'level', safeModeLevel);
  $('safe-level').classList.toggle('hidden', !safeMode);
  $('safe-note').textContent = safeMode
    ? 'Скрывает малоизвестные и не прошедшие модерацию проекты. Безопасность модов не гарантирует.'
    : 'Выключен: в выдаче есть любые проекты Modrinth.';
  const key = [build.id, build.mcVersion, build.loader, safeMode, safeModeLevel, $('mods-search').value.trim()].join('|');
  if (!force && key === modsUi.key) return;
  modsUi.key = key;
  loadMods();
}

async function setSafe(partial) {
  await saveSettings(partial);
  renderMods();
}

function confirmSafeOff() {
  const dialog = openDialog(`<h2>Отключить Safe Mode?</h2><p data-testid="safe-off-warning">${SAFE_WARNING}</p>
    <div class="dialog-actions"><button class="btn" data-close data-testid="safe-off-cancel-button">Отмена</button><button class="btn btn-danger" id="safe-off" data-testid="safe-off-confirm-button">Отключить Safe Mode</button></div>`);
  $('safe-off').addEventListener('click', () => {
    dialog.close();
    setSafe({ safeMode: false });
  });
}

function modDialog(mod, body, actions = '') {
  return openDialog(`<h2>${esc(mod.title)}</h2>${body}
    <p class="error-text" id="mod-error" role="alert" data-testid="mod-dialog-error"></p>
    <div class="dialog-actions"><button class="btn" data-close data-testid="mod-cancel-button">Отмена</button>${actions}</div>`);
}

const stale = (flow) => flow !== modsUi.flow || !$('dialog').open;

function showModError(mod, flow, e) {
  if (!stale(flow)) modDialog(mod, `<p class="error-text" data-testid="mod-dialog-failure">${esc(errorText(e))}</p>`);
}

async function startInstall(mod) {
  const flow = ++modsUi.flow;
  const build = modsBuild();
  modDialog(mod, '<p>Ищем подходящие версии</p>');
  try {
    const found = await window.fire.catalog.options(build.id, mod.id);
    if (stale(flow)) return;
    if (found.release && found.beta) return chooseType(mod, build, found, flow);
    if (found.release) return confirmInstall(mod, build, found.release, flow);
    if (found.beta) return confirmInstall(mod, build, found.beta, flow, true);
    modDialog(mod, `<p data-testid="mod-no-version">Нет версии Release или Beta для Minecraft ${esc(found.mc)} с Fabric.</p>`);
  } catch (e) {
    showModError(mod, flow, e);
  }
}

function chooseType(mod, build, found, flow) {
  const option = (type, name, note) => `<button data-type="${type}" data-testid="version-choice-${type}"><span>${name}</span><small>${note}: ${esc(found[type].number)}, ${shortDate(found[type].date)}</small></button>`;
  modDialog(mod, `<p>Какую версию установить?${found.installed ? ` Сейчас установлена ${esc(found.installed)}.` : ''}</p>
    <div class="choice mod-choice">${option('release', 'Release', 'Стабильная версия')}${option('beta', 'Beta', 'Тестовая версия')}</div>`);
  $('dialog').querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => confirmInstall(mod, build, found[b.dataset.type], flow)));
}

function planRow(item) {
  const notes = [item.number, item.dependency ? 'зависимость' : '', `загрузок: ${compact(item.downloads)}`, `${(item.size / 1048576).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} МБ`, item.replaces ? 'заменит установленный файл' : ''];
  return `<li><strong>${esc(item.title)}</strong>${item.type === 'beta' ? '<span class="tag tag-beta">Beta</span>' : ''}<small>${esc(notes.filter(Boolean).join(' · '))}</small></li>`;
}

async function confirmInstall(mod, build, version, flow, betaOnly = false) {
  modDialog(mod, '<p>Проверяем зависимости</p>');
  try {
    const plan = await window.fire.catalog.plan(build.id, mod.id, version.id);
    if (stale(flow)) return;
    const main = plan.items.find((i) => !i.dependency);
    const betaDeps = plan.items.filter((i) => i.dependency && i.type === 'beta').map((i) => i.title);
    const body = `${betaOnly ? `<p class="warn-text" data-testid="beta-only-warning">${BETA_WARNING}</p>` : ''}
      <p>Будет установлено в сборку «${esc(build.name)}»:</p>
      <ul class="plan-list" data-testid="install-plan">${plan.items.map(planRow).join('')}</ul>
      ${plan.present.length ? `<p data-testid="install-present">Уже установлены: ${esc(plan.present.join(', '))}</p>` : ''}
      ${betaDeps.length ? `<p class="warn-text">Только в Beta есть: ${esc(betaDeps.join(', '))}. Она может работать нестабильно.</p>` : ''}
      ${plan.clashes.length ? `<p class="error-text" data-testid="install-clash">Несовместимо с модом: ${esc(plan.clashes.join(', '))}. Установка отменена.</p>` : ''}`;
    const label = main.type === 'beta' ? 'Скачать Beta' : 'Установить';
    modDialog(mod, body, plan.clashes.length ? '' : `<button class="btn btn-primary" id="mod-confirm" data-testid="mod-confirm-button">${label}</button>`);
    $('mod-confirm')?.addEventListener('click', () => runInstall(mod, build, version, flow));
  } catch (e) {
    showModError(mod, flow, e);
  }
}

async function runInstall(mod, build, version, flow) {
  const button = $('mod-confirm');
  button.disabled = true;
  button.textContent = 'Скачиваем';
  $('mod-error').textContent = '';
  try {
    const { installed } = await window.fire.catalog.install(build.id, mod.id, version.id);
    if (!stale(flow)) $('dialog').close();
    toast(`«${mod.title}» установлен в сборку «${build.name}», файлов: ${installed}`);
    await refreshBuilds();
    renderMods(true);
  } catch (e) {
    if (stale(flow)) return toast(errorText(e), 'err');
    $('mod-error').textContent = errorText(e);
    button.disabled = false;
    button.textContent = 'Повторить';
  }
}

function setModProgress({ task, total }) {
  const button = $('mod-confirm');
  if (button) button.textContent = `Скачано ${task} из ${total}`;
}

let modsTimer;
$('mods-search').addEventListener('input', () => {
  clearTimeout(modsTimer);
  modsTimer = setTimeout(renderMods, 400);
});
$('mods-build').addEventListener('change', (e) => {
  modsUi.buildId = e.target.value;
  renderMods();
});
$('toggle-safe').addEventListener('click', () => (state.settings.safeMode ? confirmSafeOff() : setSafe({ safeMode: true })));
$('safe-level').addEventListener('click', (e) => e.target.dataset.level && setSafe({ safeModeLevel: e.target.dataset.level }));
$('view-mods').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'install') startInstall(modsUi.items.find((m) => m.id === e.target.closest('[data-id]').dataset.id));
  if (act === 'more') loadMods(true);
  if (act === 'retry') renderMods(true);
});
