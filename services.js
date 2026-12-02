const tablist = document.querySelector('.service-tabs');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];

function positionSelection() {
  const active = tablist.querySelector('[aria-selected="true"]');
  tablist.style.setProperty('--selection-top', active.offsetTop + 'px');
  tablist.style.setProperty('--selection-height', active.offsetHeight + 'px');
}

function selectService(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls'))
      .setAttribute('aria-hidden', String(!active));
  }
  positionSelection();
}

for (const tab of tabs) {
  tab.addEventListener('click', () => selectService(tab));
}

tablist.addEventListener('keydown', event => {
  const current = tabs.indexOf(event.target);
  if (current < 0) return;
  const positions = {
    ArrowDown: (current + 1) % tabs.length,
    ArrowUp: (current + tabs.length - 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  if (!Object.hasOwn(positions, event.key)) return;
  event.preventDefault();
  const selected = tabs[positions[event.key]];
  selectService(selected);
  selected.focus();
});

new ResizeObserver(positionSelection).observe(tablist);
positionSelection();
