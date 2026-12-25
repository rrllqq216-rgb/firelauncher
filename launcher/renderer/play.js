async function renderPlay() {
  const build = activeBuild();
  if (!build) return;
  $('hero-name').textContent = build.name;
  $('hero-meta').innerHTML = `<span>Minecraft ${esc(build.mcVersion)}</span><span>${loaderName(build)}</span>`;
  renderPlayButton();
  renderBackground(build.id);

  const supported = supportsFireclient(build);
  setToggle($('toggle-fireclient'), supported && build.fireclient);
  $('toggle-fireclient').disabled = !supported;
  $('play-fireclient-note').textContent = supported ? 'HUD, зум, плащ и буст FPS' : `Нужна сборка ${FIRECLIENT_MC} Fabric`;

  const recent = [...state.builds].sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0)).slice(0, 4);
  $('recent-list').innerHTML = recent.map((b) => `<button class="recent-item ${b.id === build.id ? 'active' : ''}" data-id="${b.id}" data-testid="recent-build-${b.id}">
    ${blockIcon(b.icon)}<span><strong>${esc(b.name)}</strong><small>${esc(b.mcVersion)} ${loaderName(b)}</small></span></button>`).join('');

  const { recommendedMb } = await window.fire.system.ram(build.id);
  const s = state.settings;
  const memory = s.ramMode === 'auto' ? `${gb(recommendedMb)}, рекомендуемая` : `${gb(s.ramMaxMb)}, своя`;
  $('session-facts').innerHTML = `<dt>Память</dt><dd>${memory}</dd><dt>Ускоренный запуск</dt><dd>${s.fastLaunch ? 'Включён' : 'Выключен'}</dd>`;
}

function renderPlayButton() {
  const button = $('btn-play');
  const labels = { idle: `${icon('play')}Играть`, launching: '<i class="spinner"></i>Запускаем', running: `${icon('stop')}Остановить` };
  button.innerHTML = labels[state.game.state];
  button.disabled = state.game.state === 'launching';
  button.classList.toggle('stop', state.game.state === 'running');
}

async function launchBuild(id) {
  if (id !== state.activeBuildId) await selectBuild(id);
  setView('play');
  $('launch-error').textContent = '';
  try {
    await window.fire.game.launch(id);
  } catch (e) {
    const message = errorText(e);
    $('launch-error').textContent = message;
    logLine(`[FireLauncher] Ошибка: ${message}`);
    setDock('Запуск не удался', 'failed');
  }
}

function onGameState({ state: next, instanceId, code }) {
  state.game = { state: next, instanceId };
  const build = state.builds.find((b) => b.id === instanceId);
  if (next === 'launching') {
    $('dock-fill').style.transform = 'scaleX(0)';
    setDock('Подготовка', 'launching');
  } else if (next === 'running') {
    setDock(`${build.name}: игра запущена`, 'running');
  } else if (code === 0) {
    $('dock').classList.add('hidden');
  } else if (code !== undefined) {
    setDock(`Игра закрылась с ошибкой, код ${code}`, 'failed');
  }
  refreshBuilds();
}

$('btn-play').addEventListener('click', () => {
  if (state.game.state === 'running') window.fire.game.stop();
  else launchBuild(activeBuild().id);
});
$('btn-change-build').addEventListener('click', () => setView('builds'));
$('btn-edit-active').addEventListener('click', () => openBuildForm(activeBuild()));
$('recent-list').addEventListener('click', (e) => {
  const item = e.target.closest('[data-id]');
  if (item) selectBuild(item.dataset.id);
});
$('toggle-fireclient').addEventListener('click', async () => {
  const build = activeBuild();
  await window.fire.instances.update(build.id, { fireclient: !build.fireclient });
  await refreshBuilds();
});
