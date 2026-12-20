'use strict';
const themePref = 'gs-easy-night';
const deviceTheme = matchMedia('(prefers-color-scheme: dark)');
function syncPalette() {
 let night = deviceTheme.matches;
 try {
  const stored = localStorage.getItem(themePref);
  if (stored !== null) night = stored === '1';
 } catch {}
 setPalette(night);
}
function setPalette(night) {
 document.documentElement.dataset.theme = night ? 'dark' : 'light';
 document.querySelector('meta[name=theme-color]').content = night ? '#0f0f0e' : '#f7f5f1';
 const control = document.querySelector('[data-act=night]');
 if(control) control.setAttribute('aria-pressed', String(night));
}
syncPalette();
deviceTheme.addEventListener('change', syncPalette);
addEventListener('storage', e => { if(e.key===themePref) syncPalette(); });
