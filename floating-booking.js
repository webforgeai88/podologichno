const floatingActions = [...document.querySelectorAll('.floating-booking')];
const floatingCall = document.querySelector('.floating-booking--call');
const heroBooking = document.querySelector('.hero-booking a');
const heroIntro = document.querySelector('.hero .intro');
const heroCopy = [...heroIntro.querySelectorAll('.subtitle, .hero-location, .hero-messengers > p')];
const protectedControls = [...document.querySelectorAll('main :is(a[href], button, .faq-icon), .legal-links a[href]')];
const protectedCopy = [...document.querySelectorAll(
  'main :is(h1, h2, h3, summary, address, dt, dd), .faq-answer, .visit-summary, .visit-consultation p, .senior-price'
)];
const bookingReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let bookingFrame = 0;
let bookingReturnTimer = 0;
let hiddenHoverBounds = null;
let callLift = 0;
let callLowerTimer = 0;
let callPlacementInitialized = false;

function bookingIntersection(button, target) {
  const left = Math.max(button.left, target.left);
  const right = Math.min(button.right, target.right);
  const top = Math.max(button.top, target.top);
  const bottom = Math.min(button.bottom, target.bottom);
  return right > left && bottom > top ? { left, right, top, bottom } : null;
}

function bookingCovers(button, target, rect) {
  const overlap = bookingIntersection(button, rect);
  if (!overlap) return false;

  const y = (overlap.top + overlap.bottom) / 2;
  const radius = Math.min(button.right - button.left, button.bottom - button.top) / 2;
  return [.2, .5, .8].some(fraction => {
    const x = overlap.left + (overlap.right - overlap.left) * fraction;
    const centerX = Math.max(button.left + radius, Math.min(x, button.right - radius));
    if (Math.hypot(x - centerX, y - (button.top + button.bottom) / 2) > radius) return false;

    const underneath = document.elementsFromPoint(x, y)
      .find(element => !element.closest('.floating-booking, .reading-eye--floating'));
    return underneath && target.contains(underneath);
  });
}

function bookingTargetIsVisible(element, protectHero) {
  return !element.closest('[aria-hidden="true"]') &&
    (element.checkVisibility?.({
      visibilityProperty: true,
      opacityProperty: !protectHero || !element.closest('.hero'),
    }) ?? true);
}

function bookingObstructs(bounds, extraCopy = []) {
  const protectHero = extraCopy.length > 0;
  if (protectedControls.some(control => {
    const target = control.closest('summary') ?? control;
    const rect = control.getBoundingClientRect();
    // The FAQ plus is drawn with a rotated pseudo-element outside its 1px row.
    const iconPad = target === control ? 0 : Math.max(0, (11 - rect.height) / 2);
    const area = { left: rect.left, right: rect.right, top: rect.top - iconPad, bottom: rect.bottom + iconPad };
    return bookingIntersection(bounds, area) && bookingTargetIsVisible(target, protectHero) &&
      bookingCovers(bounds, target, area);
  })) return true;

  const range = document.createRange();
  return [...protectedCopy, ...extraCopy].some(element => {
    if (!bookingIntersection(bounds, element.getBoundingClientRect()) ||
        !bookingTargetIsVisible(element, protectHero)) return false;

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!node.textContent.trim() || !bookingTargetIsVisible(parent, protectHero)) continue;

      range.selectNodeContents(node);
      if ([...range.getClientRects()].some(rect => bookingCovers(bounds, parent, rect))) return true;
    }
    return false;
  });
}

function shiftBookingBounds(rect, amount) {
  return { left: rect.left, right: rect.right, top: rect.top + amount, bottom: rect.bottom + amount };
}

function setCallLift(lift, animate = false) {
  callLift = lift;
  hiddenHoverBounds = null;
  floatingCall.classList.toggle('is-lowering', animate);
  floatingCall.style.setProperty('--call-lift', `${lift}px`);
}

function homeCallBounds(rect) {
  const transform = getComputedStyle(floatingCall).transform;
  const shift = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
  return shiftBookingBounds(rect, -shift);
}

function placeFloatingCall(rect, allowLower = false) {
  const home = homeCallBounds(rect);
  const inline = heroBooking.getBoundingClientRect();
  const homeBlocked = bookingObstructs(home, heroCopy);
  if (homeBlocked) {
    clearTimeout(callLowerTimer);
    callLowerTimer = 0;
    if (callLift && heroIntro.getBoundingClientRect().bottom < rect.top) {
      if (bookingReducedMotion.matches || getComputedStyle(floatingCall).opacity === '0') setCallLift(0);
      return home;
    }
    if (callLift || !bookingCovers(home, heroBooking, inline)) return rect;

    const minimum = Math.ceil(home.bottom - inline.top + 12);
    const maximum = home.top - Math.max(12, heroIntro.getBoundingClientRect().top);
    for (let lift = minimum; lift <= maximum; lift += 4) {
      const candidate = shiftBookingBounds(home, -lift);
      const clearance = {
        left: candidate.left - 4,
        right: candidate.right + 4,
        top: candidate.top - 4,
        bottom: candidate.bottom + 4,
      };
      if (bookingObstructs(clearance, heroCopy)) continue;
      // On the way back to the hero, move only after the blocked button fades out.
      if (callPlacementInitialized && !bookingReducedMotion.matches &&
          getComputedStyle(floatingCall).opacity !== '0') return rect;
      setCallLift(lift);
      return candidate;
    }
    return rect;
  }

  if (!callLift) return rect;
  if (bookingReducedMotion.matches || (floatingCall.inert && getComputedStyle(floatingCall).opacity === '0')) {
    setCallLift(0);
    return home;
  }

  // Keep a fixed raised position until the return path stays clear.
  const pathBlocked = Array.from({ length: Math.ceil(callLift / 8) }, (_, index) => index * 8)
    .some(offset => bookingObstructs(shiftBookingBounds(home, -offset), heroCopy));
  if (pathBlocked || bookingObstructs(rect, heroCopy)) {
    clearTimeout(callLowerTimer);
    callLowerTimer = 0;
  } else if (allowLower) {
    setCallLift(0, true);
  } else if (!callLowerTimer) {
    callLowerTimer = setTimeout(() => {
      callLowerTimer = 0;
      updateFloatingBooking(false, true);
    }, 130);
  }
  return rect;
}

function updateFloatingBooking(allowReturn = false, allowLower = false) {
  const action = floatingActions.find(button => button.getClientRects().length);
  if (!action) return;

  const focused = document.activeElement === action;
  let rect = action.getBoundingClientRect();
  if (action === floatingCall && !focused) {
    rect = placeFloatingCall(rect, allowLower);
    callPlacementInitialized = true;
  } else if (action !== floatingCall) {
    callPlacementInitialized = false;
    if (callLift) setCallLift(0);
  }

  const hoverRect = hiddenHoverBounds?.action === action ? hiddenHoverBounds.rect : null;
  const blocked = !focused && bookingObstructs(hoverRect ?? rect, action === floatingCall ? heroCopy : []);
  if (blocked) {
    clearTimeout(bookingReturnTimer);
    bookingReturnTimer = 0;
    // Keep the expanded hit area until the pointer moves away, so hover cannot
    // cause a cycle of hiding, collapsing, returning and expanding again.
    if (!action.inert && action.matches(':hover')) hiddenHoverBounds = { action, rect };
    action.inert = true;
  } else if (action.inert && !allowReturn && !bookingReducedMotion.matches) {
    if (!bookingReturnTimer) {
      bookingReturnTimer = setTimeout(() => {
        bookingReturnTimer = 0;
        updateFloatingBooking(true);
      }, 110);
    }
  } else {
    clearTimeout(bookingReturnTimer);
    bookingReturnTimer = 0;
    hiddenHoverBounds = null;
    action.inert = false;
  }
}

function scheduleFloatingBooking() {
  if (bookingFrame) return;
  bookingFrame = requestAnimationFrame(() => {
    bookingFrame = 0;
    updateFloatingBooking();
  });
}

window.addEventListener('scroll', scheduleFloatingBooking, { capture: true, passive: true });
window.addEventListener('resize', () => {
  hiddenHoverBounds = null;
  scheduleFloatingBooking();
});
window.addEventListener('pointermove', event => {
  if (!hiddenHoverBounds) return;
  const { left, right, top, bottom } = hiddenHoverBounds.rect;
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    hiddenHoverBounds = null;
    scheduleFloatingBooking();
  }
}, { passive: true });
document.addEventListener('focus', () => updateFloatingBooking(), true);
floatingActions.forEach(action => {
  action.addEventListener('blur', () => queueMicrotask(() => updateFloatingBooking()));
});
document.addEventListener('toggle', scheduleFloatingBooking, true);
bookingReducedMotion.addEventListener('change', scheduleFloatingBooking);
floatingCall.addEventListener('transitionend', scheduleFloatingBooking);
const bookingLayout = new ResizeObserver(scheduleFloatingBooking);
[...floatingActions, document.querySelector('main'), document.querySelector('.legal-strip')]
  .forEach(element => bookingLayout.observe(element));
scheduleFloatingBooking();
