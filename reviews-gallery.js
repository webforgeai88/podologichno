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

const mobileReviews = matchMedia('(max-width: 760px)');
const reviewReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reviewSlides = reviewCards.flat();
const longReviews = reviewSlides.filter(slide => slide.querySelector('.review-text').textContent.trim().length > 300);
const shortReviews = reviewSlides.filter(slide => !longReviews.includes(slide));

[...longReviews, ...shortReviews].forEach((slide, index) => {
  slide.style.setProperty('--mobile-review-order', index);
});

const collapsibleReviews = longReviews.map((slide, index) => {
  const fullText = slide.querySelector('.review-text');
  const excerpt = document.createElement('p');
  const toggle = document.createElement('button');
  const text = fullText.textContent.trim();
  const excerptEnd = text.lastIndexOf(' ', 260);

  fullText.id = `review-full-text-${index + 1}`;
  excerpt.className = 'review-text review-mobile-excerpt';
  excerpt.textContent = text.slice(0, excerptEnd > 0 ? excerptEnd : 260) + '…';
  toggle.className = 'review-mobile-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', fullText.id);
  fullText.after(excerpt, toggle);

  function setExpanded(expanded) {
    fullText.hidden = mobileReviews.matches && !expanded;
    excerpt.hidden = expanded || !mobileReviews.matches;
    toggle.textContent = expanded ? 'Свернуть' : 'Читать полностью';
    toggle.setAttribute('aria-expanded', String(expanded));
  }

  toggle.addEventListener('click', () => setExpanded(fullText.hidden));
  setExpanded(false);
  return setExpanded;
});
const reviewCarouselControls = reviewsSection.querySelector('.review-carousel-controls');
const reviewCarouselCount = reviewCarouselControls.querySelector('.review-carousel-count');
const [previousReview, nextReview] = reviewCarouselControls.querySelectorAll('button');
let currentReviewSlide = -1;

function updateMobileReviewCarousel() {
  if (!mobileReviews.matches || !reviewStage.clientWidth) return;

  const slide = Math.min(reviewSlides.length - 1, Math.max(0,
    Math.round(reviewStage.scrollLeft / reviewStage.clientWidth)));
  if (currentReviewSlide === slide) return;

  currentReviewSlide = slide;
  collapsibleReviews.forEach(setExpanded => setExpanded(false));
  const current = String(slide + 1).padStart(2, '0');
  const total = String(reviewSlides.length).padStart(2, '0');
  reviewCarouselCount.textContent = `${current} / ${total}`;
  reviewCarouselCount.setAttribute('aria-label', `Отзыв ${slide + 1} из ${reviewSlides.length}`);
  previousReview.setAttribute('aria-disabled', String(slide === 0));
  nextReview.setAttribute('aria-disabled', String(slide === reviewSlides.length - 1));
}

function moveReviewCarousel(direction) {
  const target = currentReviewSlide + direction;
  if (target < 0 || target >= reviewSlides.length) return;
  reviewStage.scrollTo({
    left: target * reviewStage.clientWidth,
    behavior: reviewReducedMotion.matches ? 'instant' : 'smooth',
  });
}

reviewsSection.classList.add('has-mobile-review-carousel');
previousReview.addEventListener('click', () => moveReviewCarousel(-1));
nextReview.addEventListener('click', () => moveReviewCarousel(1));
reviewStage.addEventListener('scroll', updateMobileReviewCarousel, { passive: true });
mobileReviews.addEventListener('change', () => {
  collapsibleReviews.forEach(setExpanded => setExpanded(false));
  updateMobileReviewCarousel();
});
const reviewSlideResize = new ResizeObserver(updateMobileReviewCarousel);
reviewSlides.forEach(slide => reviewSlideResize.observe(slide));
updateMobileReviewCarousel();
