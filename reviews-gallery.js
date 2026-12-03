const reviewsTrack = document.querySelector('.reviews-track');
const reviewsSection = reviewsTrack.querySelector('.reviews');
const reviewStage = reviewsSection.querySelector('.review-stories');
const reviewPairs = [...reviewStage.children];
const reviewCards = reviewPairs.map(pair => [...pair.querySelector('.review-pair-cards').children]);
const reviewIndicators = reviewsSection.querySelector('.reviews-indicators');
const reviewDots = [...reviewIndicators.children];
const contactsAnchor = document.getElementById('contacts');
const closingContacts = contactsAnchor.nextElementSibling;
const reviewsCinema = matchMedia('(min-width: 900px) and (min-height: 600px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let reviewsFrame = 0;
let reviewsEntrance = [];
let reviewsEntrancePending = true;

function prepareReviewEntrance() {
  const center = reviewStage.getBoundingClientRect().left + reviewStage.clientWidth / 2;
  return reviewCards[0].map((card, index) => {
    card.style.transform = '';
    const box = card.getBoundingClientRect();
    const offset = center - box.left - box.width / 2;
    return `translateX(${offset}px) rotate(${index ? 5 : -5}deg)`;
  });
}

function easeReview(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function paintReviews() {
  reviewsFrame = 0;
  if (!reviewsCinema.matches) return;
  const bounds = reviewsTrack.getBoundingClientRect();
  const travel = Math.max(1, bounds.height - reviewsSection.offsetHeight);
  const position = Math.min(1, Math.max(0, -bounds.top / travel)) * (reviewPairs.length - 1);
  const active = Math.round(position);
  const opacity = easeReview((.5 - Math.abs(position - active)) / .23);
  const stack = 1 - opacity;
  const center = reviewStage.getBoundingClientRect().left + reviewStage.clientWidth / 2;

  reviewPairs.forEach((pair, index) => {
    const current = index === active;
    pair.setAttribute('aria-hidden', String(!current));
    pair.style.setProperty('--review-opacity', current ? opacity : 0);
    reviewDots[index].classList.toggle('is-current', current);
  });
  reviewCards[active].forEach((card, index) => {
    const box = card.getBoundingClientRect();
    const offset = (center - box.left - box.width / 2) * stack;
    const angle = (index ? 5 : -5) * stack;
    card.firstElementChild.style.transform = stack
      ? `translateX(${offset}px) rotate(${angle}deg)`
      : '';
  });
}

function scheduleReviews() {
  if (reviewsCinema.matches && !reviewsFrame) reviewsFrame = requestAnimationFrame(paintReviews);
}

const reviewEntrance = new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio < .55 || !reviewsCinema.matches) return;
  reviewEntrance.disconnect();
  reviewsEntrancePending = false;
  const stacked = prepareReviewEntrance();
  if (reviewPairs[0].getAttribute('aria-hidden') === 'true') return;

  reviewsEntrance = reviewCards[0].map((card, index) => {
    return card.animate([
      { transform: stacked[index] },
      { transform: 'none' },
    ], { duration: 1200, easing: 'cubic-bezier(.19,.7,.26,1)' });
  });
}, { threshold: .55 });

function stackFirstReviewPair() {
  if (!reviewsCinema.matches || !reviewsEntrancePending) return;
  prepareReviewEntrance().forEach((transform, index) => {
    reviewCards[0][index].style.transform = transform;
  });
}

function updateReviewsMode() {
  reviewsTrack.classList.toggle('reviews-cinematic', reviewsCinema.matches);
  reviewIndicators.hidden = !reviewsCinema.matches;
  if (reviewsCinema.matches) {
    paintReviews();
    stackFirstReviewPair();
  } else {
    reviewsEntrance.forEach(animation => animation.cancel());
    reviewPairs.forEach(pair => {
      pair.removeAttribute('aria-hidden');
      pair.style.removeProperty('--review-opacity');
    });
    reviewCards.flat().forEach(card => {
      card.style.transform = '';
      card.firstElementChild.style.transform = '';
    });
  }
}

reviewsTrack.style.setProperty('--reviews-travel', `${(reviewPairs.length - 1) * 60}svh`);
reviewsCinema.addEventListener('change', updateReviewsMode);
closingContacts.addEventListener('focusin', event => {
  if (reviewsCinema.matches && event.target.matches(':focus-visible') &&
      event.target.getBoundingClientRect().top < reviewsTrack.getBoundingClientRect().bottom) {
    contactsAnchor.scrollIntoView({ behavior: 'instant' });
  }
});
window.addEventListener('scroll', scheduleReviews, { passive: true });
window.addEventListener('resize', () => {
  stackFirstReviewPair();
  scheduleReviews();
});
updateReviewsMode();
reviewEntrance.observe(reviewStage);
