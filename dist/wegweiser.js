(() => {
  const guide = document.querySelector('.guide');
  if (!guide) return;
  const choices = guide.querySelector('.guide-choices');
  const tabs = [...choices.querySelectorAll('button')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  function select(index, focus = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (focus) tabs[index].focus();
  }
  choices.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + last) % tabs.length, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    });
  });
  choices.hidden = false;
  guide.classList.add('guide-ready');
  select(0);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      guide.classList.add('guide-in-view');
      observer.disconnect();
    }, { threshold: .12 });
    observer.observe(guide.querySelector('.guide-panels'));
  } else guide.classList.add('guide-in-view');
  // A bookmark from the earlier homepage still opens the first-visit topic.
  function restoreTopic() {
    if (location.hash === '#erster-satz') {
      select(1);
      guide.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', restoreTopic);
  window.addEventListener('pageshow', restoreTopic);
  restoreTopic();

  if (!window.gsap || !window.ScrollTrigger || !window.aroundScenePolicy) return;
  const quote = document.querySelector('.field-quote blockquote');
  window.aroundScenePolicy.bind(() => {
    gsap.from(quote.children, {
      xPercent: i => i === 1 ? 12 : -7, rotation: i => i === 1 ? 3 : -2,
      transformOrigin: 'left bottom', stagger: .13, ease: 'power2.out',
      scrollTrigger: { trigger: quote, start: 'top 97%', end: 'center 67%', scrub: true }
    });
  });
})();
