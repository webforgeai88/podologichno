const visitSection = document.querySelector('.first-visit');
const visitRevealItems = visitSection.querySelectorAll('.first-visit-copy > h2, .first-visit-copy > p, .visit-steps li, .visit-photo');
const visitReduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visitVisibleRatio = .55;
const visitReveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= visitVisibleRatio) {
      entry.target.classList.add('is-visible');
    } else if (entry.boundingClientRect.top >= window.innerHeight) {
      entry.target.classList.remove('is-visible');
    }
  }
}, { threshold: [0, visitVisibleRatio] });

function updateVisitMotion() {
  visitReveal.disconnect();
  visitSection.classList.toggle('visit-motion', !visitReduceMotion.matches);
  for (const item of visitRevealItems) {
    item.classList.remove('is-visible');
    if (!visitReduceMotion.matches) visitReveal.observe(item);
  }
}

visitReduceMotion.addEventListener('change', updateVisitMotion);
updateVisitMotion();
