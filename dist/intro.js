(() => {
  'use strict';

  const intro = document.querySelector('.intro');
  if (!intro || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  const stage = intro.querySelector('.intro-stage');
  const letters = intro.querySelector('.letter-stage');
  const period = intro.querySelector('.period');
  const baseline = period.querySelector('.baseline');
  const elements = [...intro.querySelectorAll('[data-flight]')];
  const city = document.querySelector('.city');
  const canvas = document.createElement('canvas').getContext('2d');
  gsap.registerPlugin(ScrollTrigger);

  // The last word sends a rocking motion backwards through the sentence.
  const choreography = {
    tomorrow:    { delay: 0,    start: .21, end: .855, side:  1, lift: .14, growth: .60 },
    connections: { delay: .018, start: .27, end: .89,  side: -1, lift: .06, growth: .27 },
    today:       { delay: .034, start: .34, end: .91,  side:  1, lift: .12, growth: .34 },
    strangers:   { delay: .042, start: .36, end: .922, side: -1, lift: .07, growth: .24 },
    people:      { delay: .058, start: .43, end: .955, side:  1, lift: .21, growth: .26 },
    city:        { delay: .077, start: .50, end: .99,  side: -1, lift: .36, growth: .30 }
  };
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);

  function measurePeriod(stageRect) {
    const origin = baseline.getBoundingClientRect();
    const style = getComputedStyle(period);
    canvas.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const ink = canvas.measureText('.');
    return {
      x: origin.left - stageRect.left - ink.actualBoundingBoxLeft,
      y: origin.top - stageRect.top - ink.actualBoundingBoxAscent,
      width: ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight,
      height: ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent
    };
  }

  function measureFlights(stageRect, mobile) {
    const em = parseFloat(getComputedStyle(period).fontSize);
    const { width, height } = stageRect;
    return elements.map(element => {
      const key = element.dataset.flight;
      const seat = element.parentElement.getBoundingClientRect();
      const left = seat.left - stageRect.left;
      const { delay, start, end, side, lift, growth } = choreography[key];
      const distance = side > 0 ? width - left : left + element.offsetWidth;
      const x = side * (distance * .74 + element.offsetWidth * .16);
      return {
        element, delay, start, end, x, y: height * lift, side, em,
        tilt: (mobile ? 9.2 : 10.2) - delay * 37,
        growth: growth * (mobile ? .75 : 1)
      };
    });
  }

  function paintWord(p, flight) {
    const { element, delay, start, end, em } = flight;
    // One large anticipation, one counter-swing, then a smaller settling swing.
    const phase = clamp((p - delay) / .34);
    const rock = -Math.sin(phase * 2.65 * Math.PI) * Math.sin(phase * Math.PI) ** 1.35;
    const u = clamp((p - start) / (end - start));
    const glide = smooth(u);
    // First separate the words along their own lines, then lift them in an arc.
    const leadIn = element.dataset.flight === 'tomorrow'
      ? smooth(clamp((p - .20) / .12)) * (1 - smooth(clamp((p - .36) / .16))) : 0;
    const x = -.17 * em * rock + flight.x * glide * (1 - leadIn) - .28 * em * leadIn;
    const y = .11 * em * rock - flight.y * glide * glide;
    const angle = flight.tilt * rock - flight.side * 5 * Math.sin(glide * Math.PI * .64);
    const scale = 1 + flight.growth * glide;
    element.style.transform = p === 0 ? '' :
      'translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + scale + ')';
    const fade = 1 - smooth(clamp((u - .26) / .74));
    // The two upper lines keep their weight while the card title takes the foreground.
    const upper = element.dataset.flight === 'city' || element.dataset.flight === 'people';
    const ink = upper ? 1 : 1 - .76 * interval(p, .35, .52);
    element.style.opacity = p === 0 ? '' : String(fade * ink);
  }

  const interval = (p, start, end) => smooth(clamp((p - start) / (end - start)));
  const mix = (a, b, t) => a + (b - a) * t;
  function blendBox(a, b, t) {
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t),
      h: mix(a.h, b.h, t), r: mix(a.r, b.r, t) };
  }

  function createPortal() {
    const feed = city.querySelector('.feed');
    const title = city.querySelector('#feed-title');
    const header = document.querySelector('.site-header');
    const chatJump = city.querySelector('.chat-jump');
    const menu = header.querySelector('.mobile-menu');
    let dot, label, wide, full, shiftX, shiftY;
    function measure(point, mobile, viewportHeight) {
      // Clear only our translation while measuring the final card in its real layout.
      feed.style.transform = 'none';
      const layer = city.getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(title);
      const ink = text.getBoundingClientRect();
      const bx = ink.left - layer.left, by = ink.top - layer.top;
      const px = mobile ? 8 : 16, py = mobile ? 6 : 12;
      const w = ink.width + 2 * px, h = ink.height + 2 * py;
      const inset = Math.min(12, Math.max(0, (layer.width - w) / 2));
      const x = Math.max(inset, Math.min(point.x + point.width - w, layer.width - inset - w));
      const y = Math.max(py, Math.min(viewportHeight - py - h, point.y + point.height / 2 - h / 2));
      dot = { x: point.x, y: point.y, w: point.width, h: point.height, r: point.height / 2 };
      label = { x, y, w, h, r: mobile ? 10 : 16 };
      shiftX = x + px - bx;
      shiftY = y + py - by;
      wide = { x: .025 * layer.width, y: .045 * viewportHeight, w: .93 * layer.width,
        h: .755 * viewportHeight, r: mobile ? 18 : 32 };
      full = { x: 0, y: 0, w: layer.width, h: layer.height, r: 0 };
      feed.style.removeProperty('transform');
    }

    function render(p) {
      // Both sides of the handoff change in the same scroll update.
      const open = p >= .35;
      city.style.visibility = open ? 'visible' : 'hidden';
      period.style.opacity = open ? '0' : '';
      let box;
      if (p <= .56) box = blendBox(dot, label, interval(p, .35, .50));
      else if (p <= .80) box = blendBox(label, wide, interval(p, .56, .80));
      else box = blendBox(wide, full, interval(p, .80, 1));
      const right = Math.max(0, full.w - box.x - box.w);
      const bottom = Math.max(0, full.h - box.y - box.h);
      city.style.clipPath = p === 1 ? 'none' :
        'inset(' + box.y + 'px ' + right + 'px ' + bottom + 'px ' + box.x + 'px round ' + box.r + 'px)';
      const offset = 1 - interval(p, .56, .80);
      const headline = interval(p, .60, .76);
      const controls = interval(p, .86, 1);
      const values = {
        '--dot-ink': 1 - interval(p, .353, .398),
        '--card-x': shiftX * offset + 'px', '--card-y': shiftY * offset + 'px',
        '--title-alpha': interval(p, .377, .485), '--details': interval(p, .57, .76),
        '--headline': headline, '--headline-y': (1 - headline) * 8 + 'px',
        '--copy': interval(p, .67, .86), '--controls': controls
      };
      for (const [key, value] of Object.entries(values)) city.style.setProperty(key, value);
      header.style.opacity = controls;
      header.style.visibility = controls === 0 ? 'hidden' : 'visible';
      header.inert = controls === 0;
      chatJump.inert = controls === 0;
      feed.inert = p < .76;
      if (header.inert && menu.open) menu.open = false;
    }
    function reset() {
      city.style.removeProperty('visibility');
      city.style.removeProperty('clip-path');
      for (const key of ['dot-ink','card-x','card-y','title-alpha','details','headline','headline-y','copy','controls']) {
        city.style.removeProperty('--' + key);
      }
      header.inert = false;
      chatJump.inert = false;
      feed.inert = false;
      header.style.removeProperty('opacity');
      header.style.removeProperty('visibility');
      period.style.removeProperty('opacity');
    }
    return {measure, render, reset};
  }

  window.aroundScenePolicy?.bind(() => {
    if (!canvas || !CSS.supports('position', 'sticky') || !CSS.supports('height', '100svh') || !CSS.supports('clip-path', 'inset(1px round 1px)')) return;
    intro.classList.add('is-moving');
    document.body.classList.add('has-intro-motion');
    const playhead = { value: 0 };
    const portal = createPortal();
    let flights, point;
    let checkedWriting = false;
    function measure() {
      const rect = letters.getBoundingClientRect();
      const mobile = matchMedia('(max-width: 767px)').matches;
      flights = measureFlights(rect, mobile);
      point = measurePeriod(rect);
      portal.measure(point, mobile, rect.height);
    }
    function paint() {
      const p = playhead.value;
      if (p > .015 && !checkedWriting) {
        checkedWriting = true;
        // If the visitor scrolls immediately, the remaining letters catch up.
        for (const animation of stage.getAnimations({ subtree: true })) {
          if (animation.animationName === 'write-letter') animation.updatePlaybackRate(3);
        }
      }
      for (const flight of flights) paintWord(p, flight);
      portal.render(p);
    }
    measure();
    const timeline = gsap.timeline({ paused: true });
    timeline.to(playhead, { value: 1, duration: 1, ease: 'none', onUpdate: paint });
    const trigger = ScrollTrigger.create({
      trigger: intro, start: 'top top', end: () => '+=' + (intro.offsetHeight - stage.offsetHeight),
      animation: timeline, scrub: true,
      onRefreshInit: measure, onRefresh: paint
    });
    // The ink rectangle is in CSS pixels relative to the pinned viewport.
    function showMeeting() {
      window.scrollTo({ top: trigger.end, behavior: 'instant' });
      ScrollTrigger.update();
    }
    intro.aroundMotion = { timeline, showMeeting, get progress() { return playhead.value; },
      get pointAnchor() { return { ...point }; } };
    function revealFocusedLink() {
      if (playhead.value < 1) showMeeting();
    }
    city.addEventListener('focusin', revealFocusedLink);
    paint();
    return () => {
      city.removeEventListener('focusin', revealFocusedLink);
      trigger.kill();
      timeline.kill();
      for (const element of elements) {
        element.style.removeProperty('transform');
        element.style.removeProperty('opacity');
      }
      portal.reset();
      intro.classList.remove('is-moving');
      document.body.classList.remove('has-intro-motion');
      delete intro.aroundMotion;
    };
  });
})();
