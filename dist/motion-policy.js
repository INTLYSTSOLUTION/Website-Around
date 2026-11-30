(() => {
  'use strict';
  // A rem-sized probe picks up text-only resizing even without a window resize.
  const probe = document.createElement('i');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:1rem;height:0;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const media = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 480px)');
  const listeners = new Set();
  let enabled;
  function update() {
    const large = probe.getBoundingClientRect().width >= 32;
    document.documentElement.classList.toggle('large-reading-type', large);
    const next = media.matches && !large;
    if (next === enabled) return;
    enabled = next;
    for (const listener of listeners) listener(enabled);
  }
  function listen(fn) { listeners.add(fn); fn(enabled); }
  update();
  media.addEventListener('change', update);
  if (window.ResizeObserver) new ResizeObserver(update).observe(probe);
  else window.addEventListener('resize', update);
  window.aroundScenePolicy = {
    get enabled() { return enabled; },
    listen,
    bind(setup) {
      let context;
      listen(on => {
        if (on) context = gsap.context(setup);
        else if (context) { context.revert(); context = null; }
      });
    }
  };
})();
