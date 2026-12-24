import { Theme } from '@evident/shared';

const THEME_KEY = 'evident_theme';

/**
 * Runs before the first paint, so a light-theme user never sees a dark flash.
 * Also follows the system when it switches and no fixed theme was chosen.
 */
export const THEME_SCRIPT = `(function(){
var m=matchMedia('(prefers-color-scheme: light)');
function a(){var t=null;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}
document.documentElement.dataset.theme=t==='LIGHT'||(t!=='DARK'&&m.matches)?'light':'dark'}
window.__applyTheme=a;a();m.addEventListener('change',a)})()`;

/** Remember the theme on this device and switch to it now. */
export function applyTheme(theme: Theme): void {
  window.localStorage.setItem(THEME_KEY, theme);
  (window as { __applyTheme?: () => void }).__applyTheme?.();
}
