const visitSection = document.querySelector('.first-visit');
const visitReduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visitReveal = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    visitSection.classList.add('is-visible');
  } else if (entry.boundingClientRect.top >= window.innerHeight) {
    visitSection.classList.remove('is-visible');
  }
}, { rootMargin: '0px 0px -8% 0px' });

function updateVisitMotion() {
  visitReveal.disconnect();
  const animate = !visitReduceMotion.matches;
  visitSection.classList.toggle('visit-motion', animate);
  if (animate) visitReveal.observe(visitSection);
}

visitReduceMotion.addEventListener('change', updateVisitMotion);
updateVisitMotion();
