(() => {
  const quote = document.querySelector('.first-line-quote');
  if (!quote || !window.gsap || !window.ScrollTrigger) return;
  window.aroundScenePolicy?.bind(() => {
    const words = quote.querySelectorAll('b');
    gsap.fromTo(words, {
      xPercent: index => index === 1 ? 22 : -18,
      rotation: index => index === 1 ? 4 : -3,
      transformOrigin: 'left center'
    }, {
      xPercent: 0, rotation: 0, stagger: .14, ease: 'power2.out',
      scrollTrigger: { trigger: quote, start: 'top 96%', end: 'center 56%', scrub: true }
    });
  });
})();
