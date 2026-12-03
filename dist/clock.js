(() => {
  'use strict';
  const story = document.querySelector('.clock-story');
  if (!story || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const header = document.querySelector('.site-header');
  const stage = story.querySelector('.clock-stage');
  const place = story.querySelector('.clock-place');
  const play = story.querySelector('.clock-play');
  const numbers = [...story.querySelectorAll('.clock-pair')];
  const dots = [...story.querySelectorAll('.clock-colon i')];
  const chat = story.querySelector('.conversation');
  const copy = chat.querySelector('.copy');
  const messages = [...chat.querySelectorAll('.thread li')];
  const avatars = messages.slice(0, 2).map(message => message.querySelector('.avatar'));
  const clamp = value => Math.max(0, Math.min(1, value));
  function ease(progress, start, end) {
    const t = clamp((progress - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  const center = rect => [rect.left + rect.width / 2, rect.top + rect.height / 2];

  window.aroundScenePolicy?.bind(() => {
    if (!CSS.supports('position', 'sticky') || !CSS.supports('overflow', 'clip')) return;
    story.classList.add('is-animated');
    play.hidden = false;
    let width, height, mobile, paths, halfwayTravel, halfwayScale, focusPlayback = false, playback = 0, refreshFrame = 0;
    const state = { progress: 0 };

    function measure() {
      width = stage.clientWidth;
      height = story.querySelector('.clock-face').offsetHeight;
      mobile = matchMedia('(max-width: 767px)').matches;

      // Frame the middle of each numeral pair at its exit edge at the halfway beat.
      numbers.forEach(number => { number.style.transform = 'none'; });
      const bounds = stage.getBoundingClientRect();
      const boxes = numbers.map(number => number.getBoundingClientRect());
      const available = document.documentElement.clientHeight - header.offsetHeight;
      const distances = boxes.map((box, i) => {
        const [x, y] = center(box);
        if (!mobile) return i ? bounds.right - x : x - bounds.left;
        const localY = y - bounds.top;
        return i ? available - localY : localY;
      });
      halfwayScale = 1.12;
      halfwayTravel = distances;
      if (mobile) {
        const limit = document.documentElement.clientHeight * .36;
        // Expand from the inner edge, so even a tall phone gets a visible cut.
        halfwayScale = Math.min(3.15, Math.max(1.35, ...boxes.map((box, i) =>
          1 + 2 * (distances[i] - limit) / box.height)));
        halfwayTravel = boxes.map((box, i) => Math.min(limit, Math.max(0,
          distances[i] - (halfwayScale - 1) * box.height / 2)));
      }
      paths = dots.map((dot, i) => {
        dot.style.transform = 'none';
        const from = dot.getBoundingClientRect();
        const to = avatars[i].getBoundingClientRect();
        const [x, y] = center(from);
        const [tx, ty] = center(to);
        return { dx: tx - x, dy: ty - y, scale: to.width / from.width };
      });
    }

    function paint() {
      const p = state.progress;
      const wind = ease(p, 0, .18) * (1 - ease(p, .20, .44));
      const launch = ease(p, .20, .80);
      const flight = 2 * launch;
      const fade = 1 - ease(p, .54, .70);
      numbers.forEach((number, i) => {
        const sign = i ? 1 : -1;
        const movement = sign * (flight * halfwayTravel[i] - wind * width * .03);
        const angle = sign * (launch * (mobile ? 10 : 16) - wind * 4);
        number.style.transform = 'translate(' + (mobile ? 0 : movement) + 'px,' +
          (mobile ? movement : -Math.sin(launch * Math.PI) * height * .065) +
          'px) rotate(' + angle + 'deg) scale(' + (1 + flight * (halfwayScale - 1) - wind * .04) + ')';
        number.style.opacity = fade;
      });
      place.style.opacity = 1 - ease(p, .08, .33);
      play.style.visibility = p < .09 ? '' : 'hidden';
      chat.style.visibility = p < .34 ? 'hidden' : 'visible';
      chat.style.opacity = ease(p, .34, .68);
      copy.style.opacity = ease(p, .40, .71);
      const land = ease(p, .78, .86);
      for (let i = 0; i < dots.length; i++) {
        const t = ease(p, i ? .31 : .24, i ? .79 : .76);
        const { dx, dy, scale } = paths[i];
        const arc = Math.sin(Math.PI * t);
        const x = dx * t + (i ? 1 : -1) * arc * width * (mobile ? .12 : .065);
        const y = dy * t - arc * Math.min(height * (i ? .06 : .15), 122);
        dots[i].style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (1 + (scale - 1) * t) + ')';
        dots[i].style.opacity = 1 - land;
        avatars[i].style.opacity = land;
      }
      messages.forEach((message, i) => {
        const start = [.61, .66, .80, .85][i];
        message.style.opacity = ease(p, start, start + .13);
      });
    }
    measure();
    const timeline = gsap.timeline({ paused: true }).to(state, { progress: 1, ease: 'none', duration: 1, onUpdate: paint });
    const trigger = ScrollTrigger.create({
      id: 'clock-chat', trigger: story, start: () => 'top top+=' + header.offsetHeight,
      end: () => '+=' + (story.offsetHeight - stage.offsetHeight),
      animation: timeline, scrub: true,
      onRefreshInit: measure, onRefresh: paint
    });
    paint();

    function go(y) {
      window.scrollTo({ top: y, behavior: 'instant' });
      ScrollTrigger.update();
    }
    function stopPlayback() {
      cancelAnimationFrame(playback);
      playback = 0;
      focusPlayback = false;
    }
    function playThrough() {
      stopPlayback();
      focusPlayback = document.activeElement === play;
      const from = window.scrollY;
      const began = performance.now();
      function tick(now) {
        const t = clamp((now - began) / 2350);
        go(from + (trigger.end - from) * t);
        if (t < 1) playback = requestAnimationFrame(tick);
        else {
          if (focusPlayback) copy.querySelector('h2').focus({ preventScroll: true });
          stopPlayback();
        }
      }
      playback = requestAnimationFrame(tick);
    }
    function showChat() {
      stopPlayback();
      go(trigger.end);
    }
    story.chatMotion = {
      showChat,
      showClock() { stopPlayback(); go(trigger.start); },
      get progress() { return state.progress; }
    };
    function openExample() {
      if (location.hash === '#beispiel') {
        showChat();
        copy.querySelector('h2').focus({ preventScroll: true });
      }
    }
    const exampleLink = document.querySelector('a[href="#beispiel"]');
    function readExample(event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (location.hash !== '#beispiel') history.pushState(null, '', '#beispiel');
      openExample();
    }
    exampleLink?.addEventListener('click', readExample);
    window.addEventListener('hashchange', openExample);
    window.addEventListener('pageshow', openExample);
    const exampleFrame = requestAnimationFrame(openExample);
    play.addEventListener('click', playThrough);
    const interrupts = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    for (const type of interrupts) window.addEventListener(type, stopPlayback, { passive: true });
    window.addEventListener('pagehide', stopPlayback);
    function onFocus(event) {
      if (chat.contains(event.target) && state.progress < .99) showChat();
    }
    chat.addEventListener('focusin', onFocus);
    let lastSize = '';
    function refresh() {
      const size = [stage.clientWidth, stage.offsetHeight, header.offsetHeight, chat.offsetHeight,
        ...avatars.map(avatar => avatar.offsetTop)].join('/');
      if (size === lastSize) return;
      lastSize = size;
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => trigger.refresh());
    }
    const observer = window.ResizeObserver && new ResizeObserver(refresh);
    if (observer) [stage, header, chat].forEach(el => observer.observe(el));
    function refreshFontGeometry() {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => trigger.refresh());
    }
    document.fonts?.addEventListener('loadingdone', refreshFontGeometry);
    return () => {
      stopPlayback();
      cancelAnimationFrame(refreshFrame);
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', refreshFontGeometry);
      chat.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(exampleFrame);
      exampleLink?.removeEventListener('click', readExample);
      window.removeEventListener('hashchange', openExample);
      window.removeEventListener('pageshow', openExample);
      play.removeEventListener('click', playThrough);
      for (const type of interrupts) window.removeEventListener(type, stopPlayback);
      window.removeEventListener('pagehide', stopPlayback);
      trigger.kill();
      timeline.kill();
      delete story.chatMotion;
      story.classList.remove('is-animated');
      for (const el of [...numbers, ...dots, ...messages, ...avatars, place, copy, chat, play]) {
        for (const property of ['transform','opacity','visibility']) el.style.removeProperty(property);
      }
      play.hidden = true;
    };
  });
})();
