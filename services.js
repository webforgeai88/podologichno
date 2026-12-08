const servicesSection = document.querySelector('.services');
const serviceTrack = servicesSection.closest('.service-track');
const servicePanels = [...servicesSection.querySelectorAll('.service-panel')];
const serviceTitles = servicePanels.map(panel => panel.querySelector('h3'));
const firstServiceCopy = servicePanels[0].querySelector('.service-copy');
const serviceAnchor = document.getElementById('services');
const serviceIntro = serviceTrack.parentElement.nextElementSibling;
const serviceCinema = matchMedia('(min-width: 1100px) and (min-height: 660px) and (min-aspect-ratio: 6/5) and (max-aspect-ratio: 47/20) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const serviceCarouselControls = servicesSection.querySelector('.service-carousel-controls');
const desktopServices = typeof createDesktopCarousel === 'function' ? createDesktopCarousel(
  serviceCarouselControls,
  servicePanels.map((_, index) => index / (servicePanels.length - 1)),
  serviceScrollTrack,
  index => `Услуга ${index + 1} из ${servicePanels.length}: ${serviceTitles[index].textContent.trim()}`,
) : null;
let serviceFrame = 0;

// Smoothstep and the two overlapping frames follow Rogovo's scroll sequence.
function easeService(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function serviceScrollTrack() {
  const anchor = serviceAnchor.getBoundingClientRect().top;
  const travel = Math.max(1, serviceIntro.getBoundingClientRect().top - anchor - servicesSection.offsetHeight);
  return { start: anchor + window.scrollY, travel };
}

function paintServices() {
  serviceFrame = 0;
  if (!serviceTrack.classList.contains('is-cinematic')) return;

  const { start, travel } = serviceScrollTrack();
  const progress = Math.min(1, Math.max(0, (window.scrollY - start) / travel));
  const position = progress * (servicePanels.length - 1);
  const base = Math.floor(position);
  const step = position - base;
  const active = Math.round(position);
  const blend = easeService((step - .3) / .4);

  servicePanels.forEach((panel, index) => {
    const current = index === active;
    const frameOpacity = index === base ? 1 : index === base + 1 ? blend : 0;
    const copyProgress = index === base
      ? 1 - easeService((step - .3) / .2)
      : index === base + 1 ? easeService((step - .5) / .2) : 0;
    panel.style.setProperty('--frame-visibility', frameOpacity > 0 ? 'visible' : 'hidden');
    panel.style.setProperty('--frame-opacity', frameOpacity);
    panel.style.setProperty('--copy-opacity', current ? 1 : 0);
    panel.style.setProperty('--copy-offset', `${(1 - copyProgress) * 12}px`);
    if (panel.inert === current || !panel.hasAttribute('aria-hidden')) {
      panel.inert = !current;
      panel.setAttribute('aria-hidden', String(!current));
    }
  });
  desktopServices?.updatePosition(progress);
}

function scheduleServices() {
  if (serviceTrack.classList.contains('is-cinematic') && !serviceFrame) serviceFrame = requestAnimationFrame(paintServices);
}

function alignServiceCopy() {
  if (!serviceTrack.classList.contains('is-cinematic')) return;
  const tallestTitle = Math.max(...serviceTitles.map(title => title.offsetHeight));
  serviceTrack.style.setProperty('--service-title-height', `${tallestTitle}px`);
  serviceTrack.style.setProperty('--service-copy-height', `${firstServiceCopy.offsetHeight}px`);
}

function updateServiceMode() {
  serviceTrack.classList.toggle('is-cinematic', serviceCinema.matches);
  if (serviceCinema.matches) {
    alignServiceCopy();
  }
  const cinematic = serviceCinema.matches && servicesSection.scrollHeight <= innerHeight + 1;
  serviceTrack.classList.toggle('is-cinematic', cinematic);
  desktopServices?.setEnabled(cinematic);
  if (cinematic) {
    paintServices();
  } else {
    servicePanels.forEach(panel => {
      panel.removeAttribute('style');
      panel.removeAttribute('aria-hidden');
      panel.inert = false;
    });
  }
}

serviceTrack.style.setProperty('--service-travel', `${(servicePanels.length - 1) * 52}svh`);
serviceCinema.addEventListener('change', updateServiceMode);
document.addEventListener('reading-layout-change', updateServiceMode);
window.addEventListener('scroll', scheduleServices, { passive: true });
window.addEventListener('resize', updateServiceMode);
updateServiceMode();
const serviceCopyResize = new ResizeObserver(alignServiceCopy);
serviceCopyResize.observe(firstServiceCopy);
serviceTitles.forEach(title => serviceCopyResize.observe(title));
new ResizeObserver(() => {
  if (serviceTrack.classList.contains('is-cinematic') && servicesSection.scrollHeight > innerHeight + 1) {
    updateServiceMode();
  }
}).observe(servicesSection);

const serviceCarousel = servicesSection.querySelector('.service-panels');
const serviceCarouselCount = serviceCarouselControls.querySelector('.service-carousel-count');
const [previousService, nextService] = serviceCarouselControls.querySelectorAll('button');
const mobileServices = matchMedia('(max-width: 760px)');
const serviceReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentServiceSlide = 0;

function updateServiceCarousel() {
  if (!mobileServices.matches || !serviceCarousel.clientWidth) return;

  const slide = Math.round(serviceCarousel.scrollLeft / serviceCarousel.clientWidth);
  if (currentServiceSlide === slide) return;

  currentServiceSlide = slide;
  const current = String(slide + 1).padStart(2, '0');
  const total = String(servicePanels.length).padStart(2, '0');
  serviceCarouselCount.textContent = `${current} / ${total}`;
  serviceCarouselCount.setAttribute('aria-label', `Услуга ${slide + 1} из ${servicePanels.length}`);
  previousService.setAttribute('aria-disabled', String(slide === 0));
  nextService.setAttribute('aria-disabled', String(slide === servicePanels.length - 1));
}

function moveServiceCarousel(direction) {
  if (!mobileServices.matches) return;
  const target = currentServiceSlide + direction;
  if (target < 0 || target >= servicePanels.length) return;
  serviceCarousel.scrollTo({
    left: target * serviceCarousel.clientWidth,
    behavior: serviceReducedMotion.matches ? 'instant' : 'smooth',
  });
}

servicesSection.classList.add('has-mobile-carousel');
previousService.addEventListener('click', () => moveServiceCarousel(-1));
nextService.addEventListener('click', () => moveServiceCarousel(1));
serviceCarousel.addEventListener('scroll', updateServiceCarousel, { passive: true });
mobileServices.addEventListener('change', () => {
  currentServiceSlide = -1;
  updateServiceCarousel();
});
new ResizeObserver(updateServiceCarousel).observe(serviceCarousel);
