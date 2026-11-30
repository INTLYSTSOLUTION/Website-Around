(() => {
  'use strict';

  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.mobile-menu');
  const summary = menu.querySelector('summary');
  const desktop = header.querySelector('.desktop-nav');
  const mobileNav = menu.querySelector('nav');
  const isCompact = () => getComputedStyle(menu).display !== 'none';
  let compact = isCompact();

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      menu.open = false;
      summary.focus();
    }
  });
  document.addEventListener('click', event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
  });
  document.addEventListener('focusin', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  // Measure the actual labels so the marker follows text zoom and responsive spacing.
  function positionMarker(nav, link = nav.querySelector('a[aria-current="page"]')) {
    if (!link || !nav.offsetWidth) {
      nav.classList.remove('has-marker');
      return;
    }
    if (nav === desktop) {
      nav.style.setProperty('--marker-offset', link.offsetLeft + 'px');
      nav.style.setProperty('--marker-width', link.offsetWidth + 'px');
    } else {
      nav.style.setProperty('--marker-offset', (link.offsetTop + link.offsetHeight / 2 - 10) + 'px');
    }
    nav.classList.add('has-marker');
  }
  function syncMarkers() {
    positionMarker(desktop);
    positionMarker(mobileNav);
  }
  for (const nav of [desktop, mobileNav]) {
    function pointToLink(event) {
      const link = event.target.closest('a');
      if (link) positionMarker(nav, link);
    }
    nav.addEventListener('pointerover', pointToLink);
    nav.addEventListener('focusin', pointToLink);
    nav.addEventListener('pointerleave', () => positionMarker(nav));
    nav.addEventListener('focusout', event => {
      if (!nav.contains(event.relatedTarget)) positionMarker(nav);
    });
  }
  menu.addEventListener('toggle', () => positionMarker(mobileNav));
  function syncHeader() {
    document.documentElement.style.setProperty('--header-offset', header.offsetHeight + 'px');
    syncMarkers();
    const next = isCompact();
    if (next === compact) return;
    compact = next;
    const focused = document.activeElement;
    menu.open = false;
    if (compact && desktop.contains(focused)) summary.focus({preventScroll: true});
    if (!compact && menu.contains(focused)) {
      const links = [...desktop.querySelectorAll('a')];
      (links.find(link => link.href === focused.href) || links[0]).focus({preventScroll: true});
    }
  }
  syncHeader();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncHeader);
    observer.observe(header);
    observer.observe(desktop);
    for (const link of header.querySelectorAll('nav a')) observer.observe(link);
  } else window.addEventListener('resize', syncHeader);
  window.addEventListener('pagehide', () => { menu.open = false; });

  const intro = document.querySelector('.intro');
  if (!intro) return;
  const meeting = document.getElementById('stadt');
  const chat = document.getElementById('gespraech');
  const story = document.getElementById('treffzeit');
  const headings = new Map([
    ['#stadt', meeting],
    ['#treffzeit', story],
    ['#gespraech', chat]
  ]);
  // A meeting deep link lands on the fully open card at the end of the pinned intro.
  function placeFragment() {
    const target = headings.get(location.hash);
    if (!target) return;
    if (target === meeting && intro.aroundMotion) intro.aroundMotion.showMeeting();
    else if (target === chat && story.chatMotion) story.chatMotion.showChat();
    else if (target === story && story.chatMotion) story.chatMotion.showClock();
    else target.scrollIntoView({ block: 'start', behavior: 'instant' });
    target.focus({preventScroll: true});
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname ||
        link.search !== location.search || !headings.has(link.hash)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.href);
    placeFragment();
  });

  let restore = 0;
  function restoreFragment() {
    cancelAnimationFrame(restore);
    restore = requestAnimationFrame(placeFragment);
  }
  window.addEventListener('hashchange', restoreFragment);
  window.addEventListener('popstate', restoreFragment);
  window.addEventListener('pageshow', restoreFragment);
  restoreFragment();
})();
