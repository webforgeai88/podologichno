function createDesktopCarousel(controls, stops, getTrack, describe, select) {
  const [previous, next] = controls.querySelectorAll('button');
  const status = controls.querySelector('[role="status"]');
  const scrollTolerance = 3;
  let current = -1;
  let requested = null;
  let enabled = false;

  function updatePosition(progress) {
    if (!enabled) return;
    const index = stops.findIndex((stop, i) =>
      i === stops.length - 1 || progress < (stop + stops[i + 1]) / 2
    );
    if (requested !== null && Math.abs(progress - stops[requested]) * getTrack().travel <= scrollTolerance) {
      requested = null;
    }
    if (index === current) return;

    current = index;
    const number = String(index + 1).padStart(2, '0');
    status.textContent = `${number} / ${String(stops.length).padStart(2, '0')}`;
    status.setAttribute('aria-label', describe(index));
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === stops.length - 1));
    select?.(index);
  }

  function updateFromScroll() {
    const { start, travel } = getTrack();
    updatePosition((window.scrollY - start) / travel);
  }

  function goTo(index) {
    requested = index;
    const { start, travel } = getTrack();
    window.scrollTo({ top: start + stops[index] * travel, behavior: 'smooth' });
  }

  function move(direction) {
    if (!enabled) return;
    updateFromScroll();
    const target = (requested ?? current) + direction;
    if (target >= 0 && target < stops.length) goTo(target);
  }

  controls.addEventListener('focusin', event => {
    if (!enabled || controls.contains(event.relatedTarget)) return;
    status.setAttribute('aria-live', 'polite');
    updateFromScroll();
    const { start, travel } = getTrack();
    if (window.scrollY < start - scrollTolerance || window.scrollY > start + travel + scrollTolerance) {
      goTo(current);
    }
  });
  controls.addEventListener('focusout', event => {
    if (enabled && !controls.contains(event.relatedTarget)) status.setAttribute('aria-live', 'off');
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  window.addEventListener('scrollend', () => { requested = null; });
  window.addEventListener('wheel', () => { requested = null; }, { passive: true });

  return {
    updatePosition,
    setEnabled(value) {
      if (enabled === value) return;
      enabled = value;
      requested = null;
      current = -1;
      controls.classList.toggle('is-desktop-carousel', enabled);
      if (enabled) {
        status.setAttribute('aria-live', 'off');
        updateFromScroll();
      } else {
        status.removeAttribute('aria-live');
      }
    },
  };
}
