async function saveSettings(partial) {
  state.settings = await window.fire.settings.set(partial);
  renderPlay();
}

function accountType(acc) {
  return acc.type === 'microsoft' ? 'Microsoft' : 'Офлайн';
}

function applyAccounts(settings) {
  state.accounts = settings.accounts;
  state.activeAccountId = settings.activeAccountId;
  const active = state.accounts.find((a) => a.id === state.activeAccountId);
  $('login-screen').classList.toggle('hidden', Boolean(active));
  $('app').classList.toggle('hidden', !active);
  if (!active) return;
  $('account-avatar').textContent = active.username[0].toUpperCase();
  $('account-name').textContent = active.username;
  $('account-type').textContent = accountType(active);
  $('accounts-list').innerHTML = state.accounts.map((a) => `<div class="account-row" data-id="${esc(a.id)}" data-testid="account-row-${esc(a.id)}">
    <span class="avatar">${esc(a.username[0].toUpperCase())}</span>
    <span class="account-info"><strong>${esc(a.username)}</strong><small>${accountType(a)}</small></span>
    ${a.id === active.id ? '<span class="tag tag-ok">Выбран</span>' : `<button class="btn btn-small" data-act="active" data-testid="account-select-${esc(a.id)}">Выбрать</button>`}
    <button class="btn btn-small btn-icon btn-danger" data-act="remove" title="Удалить" aria-label="Удалить аккаунт" data-testid="account-remove-${esc(a.id)}">${icon('trash')}</button>
  </div>`).join('');
}

async function reloadAccounts() {
  applyAccounts(await window.fire.settings.get());
}

async function loginMicrosoft(onError) {
  try {
    await window.fire.auth.loginMicrosoft();
    if ($('dialog').open) $('dialog').close();
    await reloadAccounts();
  } catch (e) {
    if ($('dialog').open) $('dialog').close();
    onError(errorText(e));
  }
}

function showDeviceCode({ userCode, verificationUri }) {
  openDialog(`<h2>Вход через Microsoft</h2><p>Введите этот код на открывшейся странице.</p>
    <div class="device-code" data-testid="device-code-value">${esc(userCode)}</div>
    <div class="dialog-actions"><button class="btn" data-close data-testid="close-device-code-modal">Закрыть</button>
    <button class="btn" id="copy-code" data-testid="copy-device-code-button">${icon('copy')}Скопировать</button>
    <a class="btn btn-primary" href="${esc(verificationUri)}" target="_blank" data-testid="open-device-code-link">Открыть страницу</a></div>`);
  $('copy-code').addEventListener('click', () => navigator.clipboard.writeText(userCode));
}

function openOfflineDialog() {
  const dialog = openDialog(`<form id="add-offline"><h2>Офлайн-аккаунт</h2><label for="add-offline-name">Ник</label>
    <input id="add-offline-name" type="text" maxlength="16" autocomplete="off" data-testid="add-offline-name-input" />
    <p class="error-text" role="alert"></p>
    <div class="dialog-actions"><button type="button" class="btn" data-close data-testid="add-offline-cancel-button">Отмена</button><button class="btn btn-primary" data-testid="add-offline-submit-button">Добавить</button></div></form>`);
  $('add-offline').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.fire.auth.loginOffline($('add-offline-name').value);
      dialog.close();
      await reloadAccounts();
    } catch (err) {
      dialog.querySelector('.error-text').textContent = errorText(err);
    }
  });
}

async function renderMemory() {
  const build = activeBuild();
  const { totalMb, recommendedMb } = await window.fire.system.ram(build.id);
  const s = state.settings;
  const max = Math.floor(totalMb / 512) * 512;
  $('ram-recommended').textContent = gb(recommendedMb);
  $('ram-reason').textContent = `Для сборки «${build.name}», модов: ${build.modCount}`;
  $('ram-custom-value').textContent = gb(s.ramMaxMb);
  $('ram-total').textContent = `Всего на компьютере ${gb(totalMb)}. Оставьте системе хотя бы 2 ГБ.`;
  document.querySelectorAll('[data-ram-mode]').forEach((b) => b.classList.toggle('active', b.dataset.ramMode === s.ramMode));
  $('ram-custom').classList.toggle('hidden', s.ramMode !== 'custom');
  for (const [key, value] of [['max', s.ramMaxMb], ['min', s.ramMinMb]]) {
    const input = $(`ram-${key}`);
    input.max = max;
    input.value = value;
    paintSlider(key);
  }
}

function paintSlider(key) {
  const input = $(`ram-${key}`);
  input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
  $(`ram-${key}-out`).textContent = gb(Number(input.value));
}

function applySettings() {
  const s = state.settings;
  $('input-azure-client').value = s.azureClientId;
  $('launch-args').value = s.launchArgs;
  $('gamedir-path').textContent = s.gameDir;
  setToggle($('toggle-fast-launch'), s.fastLaunch);
  setToggle($('toggle-unlock-fps'), s.unlockFps);
  setToggle($('toggle-gpu'), s.highPerformanceGpu);
  applyMotion(s.animationMode, s.animationSpeed);
}

async function loadJavaInfo() {
  const { system, managed } = await window.fire.system.java();
  const parts = [];
  if (managed.length) parts.push(`Скачаны лаунчером: ${managed.join(', ')}`);
  if (system) parts.push(`На компьютере: ${system.major}`);
  $('java-info').textContent = parts.join('. ') || 'Пока не установлена';
}

$('settings-tabs').addEventListener('click', (e) => {
  const { tab } = e.target.dataset;
  if (!tab) return;
  selectIn($('settings-tabs'), 'tab', tab);
  document.querySelectorAll('.settings-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== tab));
  playEnter(document.querySelector(`[data-pane=${tab}]`));
});

$('offline-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').textContent = '';
  try {
    await window.fire.auth.loginOffline($('offline-username').value);
    await reloadAccounts();
  } catch (err) {
    $('login-error').textContent = errorText(err);
  }
});
$('btn-login-ms').addEventListener('click', () => loginMicrosoft((text) => { $('login-error').textContent = text; }));
$('settings-add-ms').addEventListener('click', () => loginMicrosoft((text) => toast(text, 'err')));
$('settings-add-offline').addEventListener('click', openOfflineDialog);
$('account-card').addEventListener('click', () => {
  setView('settings');
  $('settings-tabs').querySelector('[data-tab=accounts]').click();
});
$('accounts-list').addEventListener('click', async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const { id } = e.target.closest('[data-id]').dataset;
  applyAccounts(await (act === 'active' ? window.fire.auth.setActive(id) : window.fire.auth.removeAccount(id)));
});

document.querySelectorAll('[data-ram-mode]').forEach((b) => b.addEventListener('click', async () => {
  await saveSettings({ ramMode: b.dataset.ramMode });
  renderMemory();
}));
for (const key of ['max', 'min']) {
  $(`ram-${key}`).addEventListener('input', () => paintSlider(key));
  $(`ram-${key}`).addEventListener('change', async (e) => {
    const value = Number(e.target.value);
    const s = state.settings;
    await saveSettings(key === 'max'
      ? { ramMaxMb: value, ramMinMb: Math.min(s.ramMinMb, value) }
      : { ramMinMb: value, ramMaxMb: Math.max(s.ramMaxMb, value) });
    renderMemory();
  });
}

$('toggle-fast-launch').addEventListener('click', async () => {
  await saveSettings({ fastLaunch: !state.settings.fastLaunch });
  setToggle($('toggle-fast-launch'), state.settings.fastLaunch);
});
for (const [id, key] of [['toggle-unlock-fps', 'unlockFps'], ['toggle-gpu', 'highPerformanceGpu']]) {
  $(id).addEventListener('click', async () => {
    await saveSettings({ [key]: !state.settings[key] });
    setToggle($(id), state.settings[key]);
  });
}
$('btn-save-launch').addEventListener('click', async () => {
  await saveSettings({ launchArgs: $('launch-args').value });
  toast('Параметры запуска сохранены');
});
$('btn-save-azure').addEventListener('click', async () => {
  await saveSettings({ azureClientId: $('input-azure-client').value.trim() });
  toast('Client ID сохранён');
});
$('btn-open-gamedir').addEventListener('click', () => window.fire.system.openGameDir());
