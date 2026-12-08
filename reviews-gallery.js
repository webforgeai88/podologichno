const reviewsTrack = document.querySelector('.reviews-track');
const reviewsSection = reviewsTrack.querySelector('.reviews');
const reviewStage = reviewsSection.querySelector('.review-stories');
const reviewPairs = [...reviewStage.children];
const reviewCards = reviewPairs.map(pair => [...pair.querySelector('.review-pair-cards').children]);
const reviewIndicators = reviewsSection.querySelector('.reviews-indicators');
const reviewDots = [...reviewIndicators.children];
const contactsAnchor = document.getElementById('contacts');
const closingContacts = contactsAnchor.nextElementSibling;
const faqSection = document.getElementById('faq');
const reviewsCinema = matchMedia('(min-width: 900px) and (min-height: 600px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const reviewCarouselControls = reviewsSection.querySelector('.review-carousel-controls');
const reviewSlides = reviewCards.flat();
const desktopReviews = typeof createDesktopCarousel === 'function' ? createDesktopCarousel(
  reviewCarouselControls,
  [0, .1, .4, .6, .9, 1],
  reviewScrollTrack,
  index => `Отзыв ${index + 1} из ${reviewSlides.length}: ${reviewSlides[index].querySelector('.review-author strong').textContent}`,
  current => reviewSlides.forEach((slide, index) => slide.toggleAttribute('data-keyboard-review', index === current)),
) : null;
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

function reviewScrollTrack() {
  const bounds = reviewsTrack.getBoundingClientRect();
  const travel = Math.max(1, bounds.height - reviewsSection.offsetHeight);
  return { start: bounds.top + window.scrollY, travel };
}

function paintReviews() {
  reviewsFrame = 0;
  if (!reviewsTrack.classList.contains('reviews-cinematic')) return;
  const { start, travel } = reviewScrollTrack();
  const progress = Math.min(1, Math.max(0, (window.scrollY - start) / travel));
  const position = progress * (reviewPairs.length - 1);
  const active = Math.round(position);
  const surfaceOpacity = easeReview((.5 - Math.abs(position - active)) / .23);
  const stack = 1 - surfaceOpacity;
  const center = reviewStage.getBoundingClientRect().left + reviewStage.clientWidth / 2;

  reviewPairs.forEach((pair, index) => {
    const current = index === active;
    pair.setAttribute('aria-hidden', String(!current));
    pair.style.setProperty('--review-surface-opacity', current ? surfaceOpacity : 0);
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

  // Keep the front review readable while the two card surfaces stack and fade.
  const [back, front] = reviewCards[active].map(card => card.firstElementChild);
  const gap = front.getBoundingClientRect().left - back.getBoundingClientRect().right;
  const backTextOpacity = stack ? surfaceOpacity * easeReview(gap / 24) : 1;
  reviewPairs[active].style.setProperty('--review-back-text-opacity', backTextOpacity);
  desktopReviews?.updatePosition(progress);
}

function scheduleReviews() {
  if (reviewsTrack.classList.contains('reviews-cinematic') && !reviewsFrame) reviewsFrame = requestAnimationFrame(paintReviews);
}

const reviewEntrance = new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio < .55 || !reviewsTrack.classList.contains('reviews-cinematic')) return;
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
  if (!reviewsTrack.classList.contains('reviews-cinematic') || !reviewsEntrancePending) return;
  prepareReviewEntrance().forEach((transform, index) => {
    reviewCards[0][index].style.transform = transform;
  });
}

function updateReviewsMode() {
  reviewsTrack.classList.toggle('reviews-cinematic', reviewsCinema.matches);
  reviewIndicators.hidden = !reviewsCinema.matches;
  const cinematic = reviewsCinema.matches && reviewsSection.offsetHeight <= innerHeight + 1;
  reviewsTrack.classList.toggle('reviews-cinematic', cinematic);
  desktopReviews?.setEnabled(cinematic);
  reviewIndicators.hidden = !cinematic;
  if (cinematic) {
    paintReviews();
    stackFirstReviewPair();
  } else {
    reviewsEntrance.forEach(animation => animation.cancel());
    reviewPairs.forEach(pair => {
      pair.removeAttribute('aria-hidden');
      pair.style.removeProperty('--review-surface-opacity');
      pair.style.removeProperty('--review-back-text-opacity');
    });
    reviewCards.flat().forEach(card => {
      card.style.transform = '';
      card.firstElementChild.style.transform = '';
    });
  }
}

reviewsTrack.style.setProperty('--reviews-travel', `${(reviewPairs.length - 1) * 60}svh`);
reviewsCinema.addEventListener('change', updateReviewsMode);
document.addEventListener('reading-layout-change', updateReviewsMode);
closingContacts.addEventListener('focusin', event => {
  if (!reviewsTrack.classList.contains('reviews-cinematic') || !event.target.matches(':focus-visible')) return;
  const focused = event.target.getBoundingClientRect();
  const faq = faqSection.getBoundingClientRect();
  if (focused.top >= faq.bottom || focused.bottom <= faq.top) return;

  contactsAnchor.scrollIntoView({ behavior: 'instant' });
  event.target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
});
window.addEventListener('scroll', scheduleReviews, { passive: true });
window.addEventListener('resize', updateReviewsMode);
new ResizeObserver(() => {
  if (reviewsTrack.classList.contains('reviews-cinematic') && reviewsSection.offsetHeight > innerHeight + 1) {
    updateReviewsMode();
  }
}).observe(reviewsSection);
updateReviewsMode();
reviewEntrance.observe(reviewStage);

const mobileReviews = matchMedia('(max-width: 760px)');
const reviewReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const longReviews = reviewSlides.filter(slide => slide.querySelector('.review-text').textContent.trim().length > 300);
const shortReviews = reviewSlides.filter(slide => !longReviews.includes(slide));
const mobileReviewSlides = [...longReviews, ...shortReviews];

mobileReviewSlides.forEach((slide, index) => {
  slide.style.setProperty('--mobile-review-order', index);
});

const collapsibleReviews = longReviews.map((slide, index) => {
  const fullText = slide.querySelector('.review-text');
  const excerpt = document.createElement('p');
  const toggle = document.createElement('button');
  const author = slide.querySelector('.review-author strong').textContent.trim();
  const slideIndex = mobileReviewSlides.indexOf(slide);
  const text = fullText.textContent.trim();
  const excerptEnd = text.lastIndexOf(' ', 260);

  fullText.id = `review-full-text-${index + 1}`;
  excerpt.className = 'review-text review-mobile-excerpt';
  excerpt.textContent = text.slice(0, excerptEnd > 0 ? excerptEnd : 260) + '…';
  toggle.className = 'review-mobile-toggle';
  toggle.type = 'button';
  toggle.tabIndex = -1;
  toggle.setAttribute('aria-controls', fullText.id);
  fullText.after(excerpt, toggle);

  function setExpanded(expanded) {
    fullText.hidden = mobileReviews.matches && !expanded;
    excerpt.hidden = expanded || !mobileReviews.matches;
    toggle.textContent = expanded ? 'Свернуть' : 'Читать полностью';
    toggle.setAttribute('aria-label', `${toggle.textContent} — отзыв: ${author}`);
    toggle.setAttribute('aria-expanded', String(expanded));
  }

  toggle.addEventListener('click', () => setExpanded(fullText.hidden));
  setExpanded(false);
  return { toggle, slideIndex, setExpanded };
});
const reviewCarouselCount = reviewCarouselControls.querySelector('.review-carousel-count');
const [previousReview, nextReview] = reviewCarouselControls.querySelectorAll('button');
let currentReviewSlide = -1;

function updateMobileReviewCarousel() {
  if (!mobileReviews.matches || !reviewStage.clientWidth) return;

  const slide = Math.min(reviewSlides.length - 1, Math.max(0,
    Math.round(reviewStage.scrollLeft / reviewStage.clientWidth)));
  if (currentReviewSlide === slide) return;

  currentReviewSlide = slide;
  collapsibleReviews.forEach(({ toggle, slideIndex, setExpanded }) => {
    const current = slideIndex === slide;
    toggle.tabIndex = current ? 0 : -1;
    if (!current && document.activeElement === toggle) {
      const control = slide > slideIndex ? previousReview : nextReview;
      control.focus({ preventScroll: true });
    }
    setExpanded(false);
  });
  const current = String(slide + 1).padStart(2, '0');
  const total = String(reviewSlides.length).padStart(2, '0');
  reviewCarouselCount.textContent = `${current} / ${total}`;
  reviewCarouselCount.setAttribute('aria-label', `Отзыв ${slide + 1} из ${reviewSlides.length}`);
  previousReview.setAttribute('aria-disabled', String(slide === 0));
  nextReview.setAttribute('aria-disabled', String(slide === reviewSlides.length - 1));
}

function moveReviewCarousel(direction) {
  if (!mobileReviews.matches) return;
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
  currentReviewSlide = -1;
  collapsibleReviews.forEach(({ toggle, setExpanded }) => {
    toggle.tabIndex = -1;
    setExpanded(false);
  });
  updateMobileReviewCarousel();
});
const reviewSlideResize = new ResizeObserver(updateMobileReviewCarousel);
reviewSlides.forEach(slide => reviewSlideResize.observe(slide));
updateMobileReviewCarousel();
