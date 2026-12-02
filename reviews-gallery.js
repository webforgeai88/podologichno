const gallery = document.querySelector('.reviews');
const stage = gallery.querySelector('.review-stories');
const pairs = [...stage.children];
const cardsByPair = pairs.map(pair => [...pair.querySelector('.review-pair-cards').children]);
const arrows = gallery.querySelector('.reviews-nav');
const indicators = gallery.querySelector('.reviews-indicators');
const dots = [...indicators.querySelectorAll('button')];
const status = gallery.querySelector('.reviews-status');
const mobile = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pairIndex = 0;
let cardIndex = 0;
let switching = false;
let animations = [];
let touchStart;

function render() {
  pairs.forEach((pair, index) => {
    pair.setAttribute('aria-hidden', String(index !== pairIndex));
    dots[index].setAttribute('aria-current', String(index === pairIndex));
    cardsByPair[index].forEach((card, side) => {
      card.setAttribute('aria-hidden', String(mobile.matches && side !== cardIndex));
    });
  });
  status.textContent = mobile.matches
    ? `Отзыв ${pairIndex * 2 + cardIndex + 1} из ${pairs.length * 2}`
    : `Пара ${pairIndex + 1} из ${pairs.length}`;
}

function stopAnimations() {
  animations.forEach(animation => animation.cancel());
}

async function animateCards({ opening, duration, first = false }) {
  if (reducedMotion.matches) return;

  const cards = cardsByPair[pairIndex];
  const area = stage.getBoundingClientRect();
  animations = (mobile.matches ? [cards[cardIndex]] : cards).map((card, index) => {
    const box = card.getBoundingClientRect();
    const offset = mobile.matches ? 0 : area.left + area.width / 2 - box.left - box.width / 2;
    const rotation = mobile.matches ? 0 : index === 0 ? -5 : 5;
    const stacked = {
      transform: `translate(${offset}px, ${mobile.matches ? 12 : 0}px) rotate(${rotation}deg)`,
      opacity: first ? 1 : 0,
    };
    const settled = { transform: 'none', opacity: 1 };
    return card.animate(opening ? [stacked, settled] : [settled, stacked], {
      duration,
      easing: opening ? 'cubic-bezier(.19,.7,.26,1)' : 'cubic-bezier(.55,0,.8,.45)',
      fill: 'forwards',
    });
  });
  await Promise.allSettled(animations.map(animation => animation.finished));
}

async function show(nextPair, nextCard = 0) {
  if (switching || (nextPair === pairIndex && nextCard === cardIndex)) return;
  switching = true;
  entrance.disconnect();
  stopAnimations();
  await animateCards({ opening: false, duration: 360 });
  pairIndex = nextPair;
  cardIndex = nextCard;
  render();
  stopAnimations();
  if (mobile.matches && stage.getBoundingClientRect().bottom > 0 &&
      cardsByPair[pairIndex][cardIndex].getBoundingClientRect().bottom < 80) {
    stage.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  await animateCards({ opening: true, duration: 540 });
  stopAnimations();
  switching = false;
}

function step(direction) {
  if (mobile.matches) {
    const total = pairs.length * 2;
    const next = (pairIndex * 2 + cardIndex + direction + total) % total;
    show(Math.floor(next / 2), next % 2);
  } else {
    show((pairIndex + direction + pairs.length) % pairs.length);
  }
}

arrows.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => step(Number(button.dataset.direction)));
});
dots.forEach((dot, index) => {
  dot.addEventListener('click', () => show(index));
});
gallery.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  step(event.key === 'ArrowLeft' ? -1 : 1);
});

stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
stage.addEventListener('touchend', event => {
  if (!touchStart || !mobile.matches || event.touches.length) return;
  const touch = event.changedTouches[0];
  const distance = touch.clientX - touchStart.clientX;
  const vertical = touch.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(distance) >= 45 && Math.abs(distance) > Math.abs(vertical) * 1.4) {
    step(distance < 0 ? 1 : -1);
  }
}, { passive: true });

mobile.addEventListener('change', () => {
  stopAnimations();
  cardIndex = 0;
  render();
});
reducedMotion.addEventListener('change', stopAnimations);

const entrance = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  entrance.disconnect();
  if (mobile.matches || reducedMotion.matches) return;
  await animateCards({ opening: true, duration: 1200, first: true });
  if (!switching) stopAnimations();
}, { rootMargin: '0px 0px -15% 0px' });

render();
gallery.classList.add('reviews-enhanced');
arrows.hidden = false;
indicators.hidden = false;
entrance.observe(stage);
