import { store, todayISO } from '../store.js';
import { photos } from '../photos.js';
import { esc, sheet, toast } from '../ui.js';
import { APP_VERSION } from '../version.js';

export function renderSettings(root) {
  const s = store.settings;
  const plan = store.plan;
  root.innerHTML = `
    <div class="card"><h2>הגדרות</h2>
      <label class="field">צעד משקל ברירת מחדל
        <select data-a="step">${[1, 1.25, 2, 2.5, 5].map((v) => `<option ${v === s.weightStep ? 'selected' : ''} value="${v}">${v} ק"ג</option>`).join('')}</select>
      </label>
      <p class="muted">חל על תרגילים שאין להם צעד משלהם (הרחקות וכפיפות מרפקים: 1 ק"ג).</p>
    </div>
    <div class="card"><h2>גיבוי</h2>
      <p>ניקוי נתוני הדפדפן מוחק הכול – כדאי לייצא גיבוי מדי פעם.</p>
      <button class="btn primary wide" data-a="export">⬇ ייצוא גיבוי (JSON)</button>
      <label class="btn wide">⬆ ייבוא קובץ – תוכנית או גיבוי<input type="file" accept="application/json,.json" hidden data-a="import"></label>
      <p class="muted">ייבוא תוכנית מחליף רק את התוכנית והתרגילים. היומן והמשקלים נשמרים.</p>
    </div>
    <div class="card"><h2>תוכנית נוכחית</h2>
      <p>${esc(plan.name || 'תוכנית')} · גרסה ${esc(plan.version)}</p>
      <button class="btn ghost wide" data-a="reset-plan">החזר לתוכנית ברירת המחדל</button>
    </div>
    <div class="card"><h2>התקנה באנדרואיד</h2>
      <p>ב-Chrome: תפריט ⋮ ← "התקנת אפליקציה" / "הוספה למסך הבית". האפליקציה עובדת גם בלי אינטרנט.</p>
    </div>
    <div class="card"><a class="btn ghost wide" href="#/safety">⚠️ הנחיות בטיחות</a>
      <button class="btn danger-outline wide" data-a="reset-all">מחק את כל הנתונים</button>
      <p class="muted center">גרסה ${APP_VERSION}</p></div>`;

  root.querySelector('[data-a=step]').onchange = (e) => { store.saveSettings({ weightStep: Number(e.target.value) }); toast('נשמר'); };

  root.querySelector('[data-a=export]').onclick = () => {
    const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gym-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  root.querySelector('[data-a=import]').onchange = async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    let obj, kind;
    try {
      obj = JSON.parse(await f.text());
      ({ kind } = store.analyzeImport(obj));
    } catch (err) {
      sheet('שגיאה בייבוא', `<p>${esc(err.message)}</p>`, [{ label: 'סגור', cls: 'ghost' }]);
      return;
    }
    if (kind === 'plan') {
      sheet('ייבוא תוכנית', `<p>תוכנית: <b>${esc(obj.plan.name || '')}</b> גרסה ${esc(obj.plan.version)} · ${obj.plan.days.length} ימים.</p><p>היומן והמשקלים יישמרו. אימון פתוח (אם יש) יימחק.</p>`, [
        { label: 'ייבא', cls: 'primary', run: () => { store.importPlan(obj); toast('התוכנית עודכנה ✔'); renderSettings(root); } },
        { label: 'ביטול', cls: 'ghost' },
      ]);
    } else {
      sheet('שחזור גיבוי', `<p>הגיבוי מכיל ${obj.log.length} אימונים. <b>כל הנתונים הנוכחיים יוחלפו</b> (תמונות אישיות נשמרות).</p>`, [
        { label: 'שחזר', cls: 'danger', run: () => { store.importBackup(obj); toast('הגיבוי שוחזר ✔'); renderSettings(root); } },
        { label: 'ביטול', cls: 'ghost' },
      ]);
    }
  };

  root.querySelector('[data-a=reset-plan]').onclick = () => sheet('לחזור לתוכנית ברירת המחדל?', '<p>היומן והמשקלים נשמרים.</p>', [
    { label: 'כן', cls: 'primary', run: () => { store.resetPlanToDefault(); renderSettings(root); toast('בוצע'); } },
    { label: 'ביטול', cls: 'ghost' },
  ]);

  root.querySelector('[data-a=reset-all]').onclick = () => sheet('למחוק הכול?', '<p>יומן, משקלים, תמונות והגדרות יימחקו לצמיתות. מומלץ לייצא גיבוי קודם.</p>', [
    { label: 'מחק הכול', cls: 'danger', run: async () => { store.resetAll(); await photos.clear(); location.hash = '#/safety'; location.reload(); } },
    { label: 'ביטול', cls: 'ghost' },
  ]);
}
