const STAGES = {
  java: 'Загрузка Java',
  natives: 'Распаковка библиотек',
  classes: 'Загрузка библиотек',
  'classes-custom': 'Загрузка Fabric',
  'version-jar': 'Загрузка Minecraft',
  assets: 'Загрузка ресурсов игры',
  'assets-copy': 'Подготовка ресурсов'
};

let dockExpanded = false;

function lineLevel(text) {
  if (/\/(ERROR|FATAL)\]|Exception|Ошибка|Failed to/.test(text)) return 'err';
  if (/\/WARN\]|Внимание|WARNING/.test(text)) return 'warn';
  return text.startsWith('[FireLauncher]') ? 'own' : '';
}

function scrollConsole() {
  $('console-output').scrollTop = $('console-output').scrollHeight;
}

function appendLine(box, text, level, limit) {
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  const line = document.createElement('div');
  line.className = `line ${level}`;
  line.textContent = text;
  box.appendChild(line);
  while (box.childElementCount > limit) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}

function logLine(text) {
  const level = lineLevel(text);
  appendLine($('console-output'), text, level, 2000);
  appendLine($('dock-log'), text, level, 60);
  $('dock-line').textContent = text.replace(/^\[(FireLauncher|MCLC)\]:? ?/, '');
}

function setDock(stage, kind) {
  $('dock').className = `dock ${kind}`;
  $('dock-stage').textContent = stage;
  if (kind !== 'launching') $('dock-percent').textContent = '';
}

function setProgress({ type, task, total }) {
  if (state.game.state !== 'launching') return;
  const pct = total ? Math.min(100, Math.round((task / total) * 100)) : 0;
  $('dock-stage').textContent = STAGES[type] || 'Подготовка';
  $('dock-percent').textContent = `${pct}%`;
  $('dock-fill').style.transform = `scaleX(${pct / 100})`;
}

$('btn-dock-toggle').addEventListener('click', () => {
  dockExpanded = !dockExpanded;
  $('dock-log').classList.toggle('hidden', !dockExpanded);
  $('dock-toggle-label').textContent = dockExpanded ? 'Свернуть' : 'Подробнее';
  $('dock-log').scrollTop = $('dock-log').scrollHeight;
});
$('btn-dock-close').addEventListener('click', () => $('dock').classList.add('hidden'));

$('console-filter').addEventListener('click', (e) => {
  const { level } = e.target.dataset;
  if (!level) return;
  selectIn($('console-filter'), 'level', level);
  $('console-output').dataset.level = level;
  scrollConsole();
});
$('btn-console-clear').addEventListener('click', () => {
  $('console-output').textContent = '';
});
$('btn-console-copy').addEventListener('click', async () => {
  const lines = [...$('console-output').children].map((l) => l.textContent);
  await navigator.clipboard.writeText(lines.join('\n'));
  toast('Журнал скопирован');
});
