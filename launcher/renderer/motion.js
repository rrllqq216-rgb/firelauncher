const enterTimers = new WeakMap();

function applyMotion(mode, speed) {
  const root = document.documentElement;
  root.dataset.motion = mode;
  root.style.setProperty('--k', String(1 / speed));
  document.querySelectorAll('[data-motion-mode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.motionMode === mode);
    b.setAttribute('aria-checked', String(b.dataset.motionMode === mode));
  });
  const input = $('motion-speed');
  input.value = speed;
  input.style.setProperty('--fill', `${((speed - input.min) / (input.max - input.min)) * 100}%`);
  $('motion-speed-out').textContent = `${Number(speed).toLocaleString('ru-RU', { minimumFractionDigits: 1 })}×`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && mode !== 'off';
  $('motion-hint').textContent = mode === 'off'
    ? 'Анимации выключены. Скорость сохранится и начнёт действовать в режимах High и Low.'
    : `Больше значение, быстрее анимации.${reduced ? ' В системе анимации отключены, но лаунчер использует режим, выбранный здесь.' : ''}`;
}

function playEnter(el) {
  clearTimeout(enterTimers.get(el));
  el.classList.remove('entering');
  void el.offsetWidth;
  el.classList.add('entering');
  const k = Number(document.documentElement.style.getPropertyValue('--k')) || 1;
  enterTimers.set(el, setTimeout(() => el.classList.remove('entering'), 900 * k));
}

function moveNavGlider(view) {
  const items = [...document.querySelectorAll('.nav-item')];
  $('nav-glider').style.setProperty('--index', items.findIndex((n) => n.dataset.view === view));
}

document.querySelectorAll('[data-motion-mode]').forEach((b) => b.addEventListener('click', () => {
  applyMotion(b.dataset.motionMode, Number($('motion-speed').value));
  saveSettings({ animationMode: b.dataset.motionMode });
}));
$('motion-speed').addEventListener('input', (e) => applyMotion(document.documentElement.dataset.motion, Number(e.target.value)));
$('motion-speed').addEventListener('change', (e) => saveSettings({ animationSpeed: Number(e.target.value) }));
