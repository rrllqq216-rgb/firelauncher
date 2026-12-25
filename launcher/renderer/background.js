async function renderBackground(id) {
  const url = await window.fire.background.get(id);
  if (activeBuild().id !== id) return;
  const hero = document.querySelector('.hero');
  if (url) hero.style.setProperty('--hero', `url(${url})`);
  else hero.style.removeProperty('--hero');
}

async function openBackgroundDialog() {
  const build = activeBuild();
  const shots = await window.fire.background.screenshots(build.id);
  const dialog = openDialog(`<h2>Фон сборки «${esc(build.name)}»</h2>
    ${shots.length
      ? `<div class="shots" data-testid="background-screenshots">${shots.map((s, i) => `<button data-shot="${i}" title="${esc(s.name)}" aria-label="${esc(s.name)}" data-testid="background-shot-${i}"><img src="${s.thumb}" alt="" /></button>`).join('')}</div>`
      : '<p>В этой сборке пока нет скриншотов. Сделайте снимок в игре клавишей F2 или выберите картинку с компьютера.</p>'}
    <p class="error-text" role="alert" data-testid="background-error"></p>
    <div class="dialog-actions"><button class="btn left" id="bg-reset" data-testid="background-reset-button">Стандартный</button>
    <button class="btn" data-close data-testid="background-cancel-button">Отмена</button>
    <button class="btn btn-primary" id="bg-pick" data-testid="background-pick-button">Выбрать файл</button></div>`);
  const apply = async (change) => {
    try {
      if ((await change()) === false) return;
      dialog.close();
      await renderBackground(build.id);
    } catch (e) {
      dialog.querySelector('.error-text').textContent = errorText(e);
    }
  };
  $('bg-reset').addEventListener('click', () => apply(() => window.fire.background.reset(build.id)));
  $('bg-pick').addEventListener('click', () => apply(() => window.fire.background.pick(build.id)));
  dialog.querySelectorAll('[data-shot]').forEach((b) =>
    b.addEventListener('click', () => apply(() => window.fire.background.useScreenshot(build.id, shots[b.dataset.shot].name))));
}

$('btn-background').addEventListener('click', openBackgroundDialog);
