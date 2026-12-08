const readingHeader = document.querySelector('.hero .header');
const headerEye = readingHeader.querySelector('.reading-eye');
const floatingEye = document.querySelector('.reading-eye--floating');
const readingPanel = document.getElementById('reading-settings');
const siteNavigation = document.getElementById('site-navigation');
const headerMenu = readingHeader.querySelector('.header-menu-button');
const mobileNavigation = matchMedia('(max-width: 760px)');
const readingRoot = document.documentElement;
const readingSizes = [...readingPanel.querySelectorAll('[name="reading-size"]')];
const readingContrast = document.getElementById('reading-contrast');
const readingDefaults = { size: 100, contrast: false };
const readingStorageKey = 'podologichno-reading-settings';
const scalableText = [...document.querySelectorAll(
  'main :is(h1, h2, h3, p, a, button, summary, span, strong, em, dt, dd, figcaption, address), ' +
  '.legal-strip :is(p, span, a), .floating-booking, .floating-booking span, ' +
  '.reading-panel :is(h2, legend, span, .reading-reset)'
)].filter(element => element instanceof HTMLElement);
scalableText.forEach(element => element.classList.add('reading-scalable'));
let readingSettings = readSavedReadingSettings();
let readingScaleFrame = 0;
let readingEyeFrame = 0;
let readingEyeReturn = 0;

function readSavedReadingSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(readingStorageKey));
    const settings = {
      size: saved?.size === 200 ? 150 : [100, 125, 150].includes(saved?.size) ? saved.size : 100,
      contrast: saved?.contrast === true,
    };
    if (saved?.size === 200 || Object.hasOwn(saved ?? {}, 'spacing')) {
      try { localStorage.setItem(readingStorageKey, JSON.stringify(settings)); } catch {}
    }
    return settings;
  } catch {
    return { ...readingDefaults };
  }
}

function measureReadingText() {
  delete readingRoot.dataset.readingScale;
  if (readingSettings.size === 100) return;

  const sizes = scalableText.map(element => getComputedStyle(element).fontSize);
  scalableText.forEach((element, index) => element.style.setProperty('--reading-base-size', sizes[index]));
  readingRoot.style.setProperty('--reading-scale', readingSettings.size / 100);
  readingRoot.dataset.readingScale = String(readingSettings.size);
}

function applyReadingSettings(save = false) {
  const typographyChanged = readingSettings.size !== Number(readingRoot.dataset.readingScale ?? 100);
  readingSizes.forEach(input => { input.checked = Number(input.value) === readingSettings.size; });
  readingContrast.checked = readingSettings.contrast;
  readingRoot.toggleAttribute('data-reading-contrast', readingSettings.contrast);
  readingRoot.toggleAttribute('data-reading-room', readingSettings.size > 100);
  measureReadingText();
  if (typographyChanged) document.dispatchEvent(new Event('reading-layout-change'));
  scheduleReadingEye();
  if (save) {
    try { localStorage.setItem(readingStorageKey, JSON.stringify(readingSettings)); } catch {}
  }
}

readingPanel.addEventListener('change', () => {
  readingSettings = {
    size: Number(readingSizes.find(input => input.checked).value),
    contrast: readingContrast.checked,
  };
  applyReadingSettings(true);
});
readingPanel.querySelector('.reading-reset').addEventListener('click', () => {
  readingSettings = { ...readingDefaults };
  applyReadingSettings(true);
});
window.addEventListener('resize', () => {
  if (!readingRoot.hasAttribute('data-reading-room') || readingScaleFrame) return;
  readingScaleFrame = requestAnimationFrame(() => {
    readingScaleFrame = 0;
    measureReadingText();
    document.dispatchEvent(new Event('reading-layout-change'));
  });
});
document.fonts.ready.then(() => {
  if (readingRoot.hasAttribute('data-reading-room')) {
    document.dispatchEvent(new Event('reading-layout-change'));
  }
});

function setHeaderMenu(open) {
  headerMenu.setAttribute('aria-expanded', String(open));
  siteNavigation.classList.toggle('is-open', open);
  siteNavigation.inert = mobileNavigation.matches && !open;
}

headerMenu.addEventListener('click', () => {
  setHeaderMenu(headerMenu.getAttribute('aria-expanded') !== 'true');
});
siteNavigation.addEventListener('click', event => {
  if (mobileNavigation.matches && event.target.closest('a')) setHeaderMenu(false);
});
readingHeader.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || headerMenu.getAttribute('aria-expanded') !== 'true') return;
  setHeaderMenu(false);
  headerMenu.focus();
});
mobileNavigation.addEventListener('change', () => setHeaderMenu(false));
setHeaderMenu(false);

function readingIconObstructed() {
  const bounds = floatingEye.getBoundingClientRect();
  return bookingObstructs(bounds, heroCopy) || floatingActions.some(action =>
    !action.inert && bookingIntersection(bounds, action.getBoundingClientRect())
  );
}

function updateReadingEye(restoreFocus = false, allowReturn = false) {
  const headerInView = readingHeader.getBoundingClientRect().bottom > 0;
  const focused = document.activeElement;
  const transferFocus = restoreFocus || focused === (headerInView ? floatingEye : headerEye);

  floatingEye.classList.toggle('is-away-from-header', !headerInView);
  if (headerInView) {
    clearTimeout(readingEyeReturn);
    readingEyeReturn = 0;
    headerEye.inert = false;
    if (transferFocus) {
      headerEye.focus({ preventScroll: true });
      headerEye.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    floatingEye.inert = true;
    return;
  }

  headerEye.inert = true;
  const blocked = !transferFocus && focused !== floatingEye && readingIconObstructed();
  if (blocked) {
    clearTimeout(readingEyeReturn);
    readingEyeReturn = 0;
    floatingEye.inert = true;
  } else if (floatingEye.inert && !transferFocus && !allowReturn && !bookingReducedMotion.matches) {
    if (!readingEyeReturn) {
      readingEyeReturn = setTimeout(() => {
        readingEyeReturn = 0;
        updateReadingEye(false, true);
      }, 110);
    }
  } else {
    clearTimeout(readingEyeReturn);
    readingEyeReturn = 0;
    floatingEye.inert = false;
    if (transferFocus) floatingEye.focus({ preventScroll: true });
  }
}

function scheduleReadingEye() {
  if (readingEyeFrame) return;
  readingEyeFrame = requestAnimationFrame(() => {
    readingEyeFrame = 0;
    updateReadingEye();
  });
}

for (const eye of [headerEye, floatingEye]) {
  eye.addEventListener('click', () => readingPanel.showModal());
  eye.addEventListener('blur', scheduleReadingEye);
}
readingPanel.addEventListener('close', () => updateReadingEye(true));
window.addEventListener('scroll', scheduleReadingEye, { capture: true, passive: true });
window.addEventListener('resize', scheduleReadingEye);
document.addEventListener('toggle', scheduleReadingEye, true);
bookingReducedMotion.addEventListener('change', scheduleReadingEye);
const readingLayout = new ResizeObserver(scheduleReadingEye);
[readingHeader, document.querySelector('main'), ...floatingActions].forEach(element => readingLayout.observe(element));
updateReadingEye(false, true);
applyReadingSettings();
