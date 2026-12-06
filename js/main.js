import { G, tick } from './game.js';
import { renderShell, renderAll, live, initInput, frameInput, frameSound, checkDayEnd, showTitle } from './ui.js';

window.__G = G; // handy for debugging in the console
renderShell();
initInput();
showTitle();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (G.day && !G.paused) {
    frameInput(dt);
    tick(dt);
  }
  if (G.day) {
    if (G.dirty) { G.dirty = false; renderAll(); }
    live();
    checkDayEnd();
  }
  frameSound();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
