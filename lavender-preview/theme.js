const themePanel = document.getElementById('theme-preview-panel');
const themeToggle = document.querySelector('.theme-preview-toggle');
const paletteOptions = themePanel.querySelector('.palette-options');
const visitPaletteOptions = themePanel.querySelector('.visit-palette-options');

function applyPreviewPalette() {
  const palette = paletteOptions.querySelector(':checked').value;
  const visitPalette = visitPaletteOptions.querySelector(':checked').value;
  const page = document.documentElement;
  const isOriginal = palette === 'original';
  visitPaletteOptions.disabled = isOriginal;

  if (isOriginal) {
    page.removeAttribute('data-palette');
    page.removeAttribute('data-visit-palette');
    return;
  }
  page.dataset.palette = palette;
  page.dataset.visitPalette = visitPalette;
}

themeToggle.addEventListener('click', () => themePanel.showModal());
paletteOptions.addEventListener('change', applyPreviewPalette);
visitPaletteOptions.addEventListener('change', applyPreviewPalette);
applyPreviewPalette();
