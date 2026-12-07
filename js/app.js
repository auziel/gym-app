import { store } from './store.js';
import { toast } from './ui.js';
import { renderToday } from './views/today.js';
import { renderWorkout } from './views/workout.js';
import { renderHistory } from './views/history.js';
import { renderSettings } from './views/settings.js';

const view = document.getElementById('view');

function route() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.r === (name || 'today') || (name === 'workout' && a.dataset.r === 'today')));
  document.body.dataset.route = name || 'today';
  switch (name) {
    case 'workout': return renderWorkout(view);
    case 'history': return renderHistory(view, { exerciseId: arg && decodeURIComponent(arg) });
    case 'settings': return renderSettings(view);
    case 'today': return renderToday(view, { dayId: arg });
    default:
      if (store.draft) { location.hash = '#/workout'; return; }
      return renderToday(view, {});
  }
}

window.addEventListener('hashchange', route);
route();

// ---------- service worker ----------
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('New version available', 0, { label: 'Reload', run: () => location.reload() });
  });
}

window.addEventListener('error', (e) => toast('Error: ' + e.message, 4000));
