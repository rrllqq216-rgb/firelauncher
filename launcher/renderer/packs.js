let importing = false;

function openExport(build) {
  const dialog = openDialog(`<form id="export-form"><h2>Поделиться сборкой «${esc(build.name)}»</h2>
    <p>Получится файл .firepack. Друг откроет его в FireLauncher, и моды скачаются с Modrinth. Миры в файл не входят.</p>
    <label class="check"><input type="checkbox" name="config" checked data-testid="export-config-checkbox" />Настройки игры и модов</label>
    <label class="check"><input type="checkbox" name="resources" checked data-testid="export-resources-checkbox" />Ресурспаки и шейдеры</label>
    <label class="check"><input type="checkbox" name="background" checked data-testid="export-background-checkbox" />Фон сборки</label>
    <p class="error-text" role="alert" data-testid="export-error"></p>
    <div class="dialog-actions"><button type="button" class="btn" data-close data-testid="export-cancel-button">Отмена</button>
    <button class="btn btn-primary" id="export-submit" data-testid="export-save-button">Сохранить файл</button></div></form>`);
  $('export-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { config, resources, background } = e.target.elements;
    $('export-submit').disabled = true;
    try {
      const result = await window.fire.packs.export(build.id, { config: config.checked, resources: resources.checked, background: background.checked });
      if (result) {
        dialog.close();
        toast(`Файл готов. С Modrinth: ${result.modrinth}${result.bundled.length ? `, внутри файла: ${result.bundled.length}` : ''}`);
        return;
      }
    } catch (err) {
      dialog.querySelector('.error-text').textContent = errorText(err);
    }
    $('export-submit').disabled = false;
  });
}

function importHtml(pack) {
  return `<h2>Импорт сборки</h2>
    <div class="pack-head">${blockIcon(pack.icon)}<div><strong data-testid="import-name">${esc(pack.name)}</strong><span class="build-version">${esc(pack.mcVersion)} ${loaderName(pack)}</span></div></div>
    <p data-testid="import-summary">${pack.downloads ? `С Modrinth скачается файлов: ${pack.downloads}, всего ${Math.max(1, pack.sizeMb)} МБ.` : 'Скачивать с Modrinth ничего не нужно.'}</p>
    ${pack.bundled.length ? `<div class="pack-warning" data-testid="import-warning">Этих модов нет на Modrinth, они лежат внутри файла. Ставьте их, только если доверяете отправителю: ${pack.bundled.map(esc).join(', ')}</div>` : ''}
    <div class="pack-progress hidden" id="import-progress" data-testid="import-progress"><i></i></div>
    <p class="error-text" role="alert" data-testid="import-error"></p>
    <div class="dialog-actions"><button class="btn" id="import-cancel" data-close data-testid="import-cancel-button">Отмена</button>
    <button class="btn btn-primary" id="import-submit" data-testid="import-confirm-button">Установить</button></div>`;
}

async function runImport(dialog) {
  importing = true;
  $('import-submit').disabled = true;
  $('import-cancel').disabled = true;
  $('import-submit').textContent = 'Устанавливаем';
  $('import-progress').classList.remove('hidden');
  dialog.querySelector('.error-text').textContent = '';
  try {
    const build = await window.fire.packs.import();
    dialog.close();
    toast(`Сборка «${build.name}» установлена`);
    setView('builds');
  } catch (e) {
    dialog.querySelector('.error-text').textContent = errorText(e);
    $('import-submit').disabled = false;
    $('import-cancel').disabled = false;
    $('import-submit').textContent = 'Повторить';
  }
  importing = false;
  await refreshBuilds();
}

async function openImport(file) {
  if (importing) return;
  try {
    const pack = await window.fire.packs.open(file);
    if (!pack) return;
    const dialog = openDialog(importHtml(pack));
    $('import-submit').addEventListener('click', () => runImport(dialog));
  } catch (e) {
    toast(errorText(e), 'err');
  }
}

function setImportProgress({ task, total }) {
  const bar = $('import-progress')?.firstElementChild;
  if (bar) bar.style.transform = `scaleX(${task / total})`;
}

$('dialog').addEventListener('cancel', (e) => {
  if (importing) e.preventDefault();
});
$('btn-import').addEventListener('click', () => openImport());

const hasFiles = (e) => e.dataTransfer.types.includes('Files');
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  $('drop-hint').classList.toggle('hidden', !hasFiles(e));
});
document.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('drop-hint').classList.add('hidden');
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('drop-hint').classList.add('hidden');
  if (e.dataTransfer.files[0]) openImport(window.fire.packs.pathOf(e.dataTransfer.files[0]));
});
