const updateUi = { state: null, offered: false };

function notesText(html) {
  const marked = String(html).replace(/<li[^>]*>/g, '• ').replace(/<\/(li|p|h\d)>|<br\s*\/?>/g, '$&\n');
  return new DOMParser().parseFromString(marked, 'text/html').body.textContent.replace(/\n\s*\n+/g, '\n').trim();
}

function updateDialogBody(s) {
  const later = '<button class="btn" data-close data-testid="update-later-button">Позже</button>';
  const error = s.error ? `<p class="error-text" role="alert" data-testid="update-error">${esc(s.error)}</p>` : '';
  if (s.status === 'downloading') {
    return `<p data-testid="update-progress-text">Скачиваем: ${s.percent}%</p><progress max="100" value="${s.percent}" data-testid="update-progress"></progress>
      <div class="dialog-actions"><button class="btn" data-close data-testid="update-hide-button">Скрыть</button></div>`;
  }
  if (s.status === 'ready') {
    return `<p>Обновление скачано. Лаунчер перезапустится и установит его.</p>${error}
      <div class="dialog-actions">${later}<button class="btn btn-primary" id="update-restart" data-testid="update-restart-button">Перезапустить</button></div>`;
  }
  return `<p>Сейчас установлена ${esc(s.current)}.</p>
    <div class="update-notes" data-testid="update-notes">${esc(notesText(s.notes) || 'Описание изменений не указано.')}</div>${error}
    <div class="dialog-actions">${later}<button class="btn btn-primary" id="update-download" data-testid="update-download-button">${s.error ? 'Повторить' : 'Обновить'}</button></div>`;
}

function openUpdateDialog() {
  const s = updateUi.state;
  openDialog(`<div id="update-dialog" data-testid="update-dialog"><h2>Версия ${esc(s.version)}</h2>${updateDialogBody(s)}</div>`);
  $('update-download')?.addEventListener('click', () => window.fire.update.download());
  $('update-restart')?.addEventListener('click', async () => {
    try {
      await window.fire.update.install();
    } catch (e) {
      updateUi.state = { ...s, error: errorText(e) };
      openUpdateDialog();
    }
  });
}

const UPDATE_HINTS = {
  idle: '', checking: 'Проверяем', none: 'У вас последняя стабильная версия.',
  unsupported: 'Обновления проверяются только в установленном лаунчере.'
};

function renderUpdate(s) {
  const previous = updateUi.state;
  updateUi.state = s;
  const pending = ['available', 'downloading', 'ready'].includes(s.status);
  const label = { available: `Обновление ${s.version}`, downloading: `Скачиваем ${s.percent}%`, ready: 'Перезапустить' }[s.status];
  $('update-badge').classList.toggle('hidden', !pending);
  $('update-badge').innerHTML = pending ? `${icon('download')}${esc(label)}` : '';
  $('update-current').textContent = s.current;
  $('update-hint').textContent = pending ? `Доступна версия ${s.version}.` : (s.error || UPDATE_HINTS[s.status] || '');
  $('btn-check-update').disabled = s.status === 'checking' || s.status === 'unsupported';

  if ($('dialog').open && $('update-dialog')) {
    if (pending) openUpdateDialog();
    return;
  }
  // Offer once per run, without covering another dialog.
  const fresh = s.status === 'available' && previous?.status !== 'available' && !updateUi.offered;
  if (fresh && !$('dialog').open) {
    updateUi.offered = true;
    openUpdateDialog();
  }
}

$('update-badge').addEventListener('click', openUpdateDialog);
$('btn-check-update').addEventListener('click', async () => {
  const s = await window.fire.update.check();
  if (s.status === 'available') openUpdateDialog();
});
window.fire.update.onState(renderUpdate);
window.fire.update.get().then(async (s) => {
  renderUpdate(s);
  renderUpdate(await window.fire.update.check());
});
