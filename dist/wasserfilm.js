(() => {
  const stage = document.querySelector('.route-stage');
  if (!stage) return;
  const figure = stage.closest('figure');
  const video = stage.querySelector('video');
  const still = stage.querySelector('img');
  const start = still.getAttribute('src');
  const end = still.dataset.end;
  const openingDescription = still.alt;
  const controls = figure.querySelector('.route-controls');
  const button = controls.querySelector('button');
  const label = button.querySelector('.route-label');
  const clock = controls.querySelector('.route-clock');
  const status = figure.querySelector('.route-error');
  const desktop = matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
  const reducedData = matchMedia('(prefers-reduced-data: reduce)');
  const connection = navigator.connection;
  let wantsAuto = true;
  let manual = false;
  let finished = false;
  let pending = false;
  let visible = 0;
  let request = 0;

  function autoAllowed() {
    return desktop.matches && !reducedData.matches && !connection?.saveData;
  }
  function drawControls() {
    const playing = pending || (!video.paused && !video.ended);
    const duration = video.duration || Number(stage.dataset.duration);
    const progress = finished ? 1 : duration > 0 ? video.currentTime / duration : 0;
    controls.style.setProperty('--film-progress', Math.min(1, progress));
    button.toggleAttribute('data-playing', playing);
    label.textContent = playing ? 'Film pausieren' : finished ? 'Noch einmal abspielen'
      : video.currentTime > 0 ? 'Film fortsetzen' : 'Film abspielen';
    const seconds = Math.floor(finished && duration > 0 ? duration : video.currentTime || 0);
    clock.textContent = '0:' + String(seconds).padStart(2, '0') + ' / 0:' + String(Math.floor(duration)).padStart(2, '0');
  }
  function poster(path) {
    if (still.getAttribute('src') === path) return;
    still.alt = path === start ? openingDescription : 'Zusammen. Jetzt kann ich mitlaufen. Die Linie zeigt den Hin- und Rückweg.';
    still.src = path;
  }
  function pause() {
    request++;
    pending = false;
    video.pause();
    drawControls();
  }
  function startFilm() {
    if (pending || (!video.paused && !video.ended)) return;
    const id = ++request;
    status.textContent = '';
    if (!video.hasAttribute('src') || video.error) {
      video.src = stage.dataset.clip;
      video.load();
    }
    if (finished) video.currentTime = 0;
    finished = false;
    pending = true;
    video.muted = true;
    drawControls();
    video.play().catch(error => {
      if (id !== request) return;
      pending = false;
      wantsAuto = false;
      poster(end);
      stage.classList.remove('show-video');
      if (manual && error.name !== 'AbortError') status.textContent = 'Der Film konnte nicht starten. Versuche es noch einmal.';
      drawControls();
    });
  }
  function observePlayback() {
    if (!autoAllowed() && !manual) {
      if (!video.paused || pending) pause();
      poster(finished ? end : start);
      stage.classList.remove('show-video');
      return;
    }
    if (document.hidden || (manual ? visible === 0 : visible < .6)) {
      if (pending || !video.paused) pause();
    } else if (!manual && wantsAuto && !finished) {
      startFilm();
    }
  }

  button.addEventListener('click', () => {
    manual = true;
    wantsAuto = false;
    if (pending || !video.paused && !video.ended) pause();
    else startFilm();
  });
  video.addEventListener('playing', () => {
    pending = false;
    stage.classList.add('show-video');
    poster(end);
    drawControls();
  });
  video.addEventListener('ended', () => {
    pending = false;
    finished = true;
    wantsAuto = false;
    poster(end);
    // The still and the final decoded frame have identical composition.
    drawControls();
  });
  video.addEventListener('error', () => {
    pending = false;
    wantsAuto = false;
    poster(end);
    stage.classList.remove('show-video');
    status.textContent = 'Der Film konnte nicht geladen werden. Versuche es noch einmal.';
    drawControls();
  });
  for (const event of ['pause', 'timeupdate', 'loadedmetadata']) video.addEventListener(event, drawControls);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting ? entry.intersectionRatio : 0;
      observePlayback();
    }, { threshold: [0, .6] }).observe(stage);
  } else { wantsAuto = false; }
  function preferencesChanged() {
    if (!autoAllowed()) { manual = false; wantsAuto = false; }
    observePlayback();
  }
  desktop.addEventListener('change', preferencesChanged);
  reducedData.addEventListener('change', preferencesChanged);
  connection?.addEventListener?.('change', preferencesChanged);
  document.addEventListener('visibilitychange', observePlayback);
  controls.hidden = false;
  drawControls();
})();
