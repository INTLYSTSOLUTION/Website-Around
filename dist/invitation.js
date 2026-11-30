(() => {
  'use strict';

  const scene = document.querySelector('.closing');
  const { gsap, ScrollTrigger } = window;
  if (!scene || !gsap || !ScrollTrigger || !window.ResizeObserver) return;
  const stage = scene.querySelector('.end-layout');
  const heading = stage.querySelector('#abschluss');
  const [firstRow, , lastRow] = heading.children;
  const policy = window.aroundScenePolicy;
  if (!policy) return;
  const compact = matchMedia('(max-width: 767px)');
  gsap.registerPlugin(ScrollTrigger);

  function wrap(row) {
    const line = document.createElement('span');
    line.className = 'invitation-line';
    line.append(...row.childNodes);
    row.append(line);
    return line;
  }

  const first = wrap(firstRow);
  const last = wrap(lastRow);
  let animation;
  let mobile;

  function configure() {
    const header = document.querySelector('.site-header');
    const space = parseFloat(getComputedStyle(stage).minHeight);
    const enabled = policy.enabled && stage.offsetHeight <= Math.ceil(space) + 1;
    if (enabled === Boolean(animation) && (!enabled || mobile === compact.matches)) return;

    if (animation) {
      animation.revert();
      animation = null;
      scene.classList.remove('invitation-active');
    }
    if (enabled) {
      mobile = compact.matches;
      scene.classList.add('invitation-active');
      animation = gsap.context(() => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            id: 'invitation', trigger: scene, start: () => 'top ' + header.offsetHeight + 'px',
            end: () => '+=' + (scene.offsetHeight - stage.offsetHeight),
            scrub: true, invalidateOnRefresh: true
          }
        });
        for (const [line, sign, start] of [[first, -1, .08], [last, 1, .16]]) {
          const axis = mobile ? 'y' : 'x';
          const entry = () => {
            // The mask has a small bleed for the ink above and below the baseline.
            const em = parseFloat(getComputedStyle(line).fontSize);
            // At the large desktop size, the final "t" overhangs its advance box.
            const bleed = mobile ? (sign < 0 ? .06 : .19) : .22;
            const distance = mobile ? line.offsetHeight : (sign < 0 ? line.offsetWidth : heading.clientWidth);
            return sign * (distance + bleed * em + 2);
          };
          const middle = () => sign * (mobile ? .5 * line.offsetHeight : .24 * scene.clientWidth);
          const over = () => -sign * (mobile
            ? Math.min(.06 * line.offsetHeight, .015 * scene.clientWidth)
            : .015 * scene.clientWidth);
          timeline.fromTo(line, { [axis]: entry }, {
            [axis]: middle, duration: .50 - start, ease: 'sine.inOut'
          }, start).to(line, {
            [axis]: over, duration: .20, ease: 'power2.out'
          }, .50).to(line, { [axis]: 0, duration: .10, ease: 'sine.inOut' }, .70);
        }
        // Hold the complete invitation for the final fifth of native scroll travel.
        timeline.to({}, { duration: .2 }, .8);
      }, scene);
    }
    ScrollTrigger.refresh();
  }

  policy.listen(configure);
  const observer = new ResizeObserver(configure);
  observer.observe(stage);
  compact.addEventListener('change', configure);

  function showComplete() {
    const trigger = animation && ScrollTrigger.getById('invitation');
    if (trigger && trigger.progress < .8) {
      window.scrollTo({ top: Math.ceil(trigger.end), behavior: 'instant' });
      ScrollTrigger.update();
    }
  }
  scene.addEventListener('focusin', event => {
    if (event.target.matches('a:focus-visible')) showComplete();
  });
  function showLinkedHeading() {
    if (location.hash === '#abschluss') requestAnimationFrame(showComplete);
    if (location.hash === '#einladung') requestAnimationFrame(() => {
      const trigger = animation && ScrollTrigger.getById('invitation');
      if (trigger) {
        window.scrollTo({ top: Math.round(trigger.start), behavior: 'instant' });
        ScrollTrigger.update();
      } else scene.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }
  window.addEventListener('pageshow', showLinkedHeading);
  window.addEventListener('hashchange', showLinkedHeading);
})();
