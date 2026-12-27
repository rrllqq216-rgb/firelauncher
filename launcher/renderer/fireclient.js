const FC_MODULES = [
  ['На экране', [
    ['FPS', 'Счётчик кадров в секунду'],
    ['Координаты', 'X, Y, Z и направление взгляда'],
    ['Пинг', 'Задержка до сервера'],
    ['CPS', 'Клики в секунду'],
    ['Нажатия клавиш', 'WASD, мышь и пробел'],
    ['Броня', 'Надетая броня и её прочность']
  ]],
  ['Картинка', [
    ['Анимации удара', 'Боком, прямо, 360 или реалистичный удар'],
    ['Зум', 'Приближение, сила меняется колесом мыши'],
    ['Fullbright', 'Полная яркость в пещерах и ночью'],
    ['Плащ', 'Огненный плащ, пока виден только вам']
  ]],
  ['Производительность', [
    ['Буст FPS', 'Настройки графики для слабых ПК']
  ]]
];

$('fc-modules').innerHTML = FC_MODULES.map(([title, items]) => `<section><h2>${title}</h2><ul>${items
  .map(([name, text]) => `<li><strong>${name}</strong><span>${text}</span></li>`).join('')}</ul></section>`).join('');

function fireclientStatus() {
  const build = activeBuild();
  if (supportsFireclient(build)) {
    return build.fireclient
      ? { title: `Включён в сборке «${build.name}»`, text: 'Мод подключится при следующем запуске.', label: 'Выключить', primary: false, act: () => toggleFor(build) }
      : { title: `Выключен в сборке «${build.name}»`, text: 'Мод и Fabric API добавятся автоматически.', label: 'Включить', primary: true, act: () => toggleFor(build) };
  }
  const other = state.builds.find(supportsFireclient);
  if (other) {
    return { title: `Не подходит для сборки «${build.name}»`, text: `FireClient работает на ${FIRECLIENT_MC} Fabric. Подойдёт сборка «${other.name}».`, label: 'Выбрать её', primary: true, act: () => selectBuild(other.id) };
  }
  return {
    title: 'Нет подходящей сборки',
    text: `FireClient работает на ${FIRECLIENT_MC} Fabric.`,
    label: 'Создать сборку',
    primary: true,
    act: () => openBuildForm({ name: 'FireClient', mcVersion: FIRECLIENT_MC, loader: 'fabric', fireclient: true })
  };
}

async function toggleFor(build) {
  await window.fire.instances.update(build.id, { fireclient: !build.fireclient });
  await refreshBuilds();
}

function renderFireclient() {
  const status = fireclientStatus();
  $('fc-status-title').textContent = status.title;
  $('fc-status-text').textContent = status.text;
  $('fc-action').textContent = status.label;
  $('fc-action').classList.toggle('btn-primary', status.primary);
}

$('fc-action').addEventListener('click', () => fireclientStatus().act());
