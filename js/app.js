import { store } from './store.js';
import { toast } from './ui.js';
import { renderToday } from './views/today.js';
import { renderWorkout } from './views/workout.js';
import { renderHistory } from './views/history.js';
import { renderSettings } from './views/settings.js';

const view = document.getElementById('view');

const SAFETY_HTML = `
  <h2>⚠️ לפני שמתחילים</h2>
  <ul class="safety-list">
    <li>מומלץ לקבל אישור מרופא או פיזיותרפיסט לפני החזרה לאימונים. התוכנית כללית ואינה ייעוץ רפואי.</li>
    <li>כאב גב עד <b>3/10</b> שנרגע מהר – מקובל.</li>
    <li>כאב חזק יותר, או <b>הקרנה שמחמירה או יורדת נמוך יותר ברגל</b> – לעצור את התרגיל, להפחית משקל או להחליף תרגיל.</li>
    <li class="urgent">חולשה ברגל, נימול באזור המפשעה, או איבוד שליטה על שלפוחית/מעיים – <b>לפנות מיד לטיפול רפואי דחוף</b>.</li>
    <li>בשלב הראשון להימנע מ: דדליפט כבד, סקוואט עם מוט חופשי על הגב, כפיפות בטן/בטן מלאה.</li>
    <li>אם מופיעה הקרנה לרגל על מכשיר אירובי – לעצור אותו להיום.</li>
  </ul>`;

function renderSafety(root) {
  const ack = store.settings.safetyAck;
  root.innerHTML = `<div class="card safety">${SAFETY_HTML}
    <button class="btn primary big" data-a="ack">${ack ? 'חזרה' : 'הבנתי, אפשר להתחיל'}</button></div>`;
  root.querySelector('[data-a=ack]').onclick = () => {
    store.saveSettings({ safetyAck: true });
    location.hash = '#/today';
  };
}

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const [name, arg] = parts;
  if (!store.settings.safetyAck && name !== 'safety') { location.hash = '#/safety'; return; }
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.r === (name || 'today') || (name === 'workout' && a.dataset.r === 'today')));
  document.body.dataset.route = name || 'today';
  switch (name) {
    case 'safety': return renderSafety(view);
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
    if (hadController) toast('גרסה חדשה זמינה', 0, { label: 'רענן', run: () => location.reload() });
  });
}

window.addEventListener('error', (e) => toast('שגיאה: ' + e.message, 4000));
