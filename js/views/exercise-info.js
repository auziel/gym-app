// Shared exercise visuals: start/end figures and a compact info popup.
import { store } from '../store.js';
import { getIllustration } from '../illustrations.js';
import { esc, sheet } from '../ui.js';

/** Start/end images for an exercise id, as <figure> elements. */
export function figures(exerciseId) {
  const art = getIllustration(exerciseId, store.exercises[exerciseId]);
  if (!art.length) return '<p class="muted">No illustration for this exercise</p>';
  return art.map((svg, i) => `<figure>${svg}<figcaption>${art.length > 1 ? (i === 0 ? 'Start' : 'End') : ''}</figcaption></figure>`).join('');
}

/** Popup with images, tip and "How to" link. `target` is an optional line like "3 × 10". */
export function showExerciseInfo(exerciseId, target = '') {
  const e = store.exercises[exerciseId];
  if (!e) return;
  const body = `
    ${target ? `<p class="target small">${esc(target)}</p>` : ''}
    <div class="art compact">${figures(exerciseId)}</div>
    ${e.cue ? `<p class="tip">💡 ${esc(e.cue)}</p>` : ''}
    ${e.videoUrl ? `<a class="btn small" href="${esc(e.videoUrl)}" target="_blank" rel="noopener">▶ How to</a>` : ''}`;
  sheet(e.name, body, [{ label: 'Close', cls: 'ghost' }]);
}
