import { store } from '../store.js';
import { esc, fmtKg, fmtDate, HE_DAYS, sheet } from '../ui.js';
import { programWeek, effectiveSets, finisherMinutes, formatTarget, weekNotes } from '../progression.js';
import { STAGE_INFO } from '../plan-default.js';
import { buildDraft } from './workout.js';
import { unlockAudio } from './timer.js';

export function renderToday(root, params = {}) {
  const { plan, exercises } = store;
  const user = store.user;
  const week = programWeek(user.log);
  const dow = new Date().getDay();
  const day = params.dayId ? plan.days.find((d) => d.id === params.dayId) : plan.days.find((d) => d.dayOfWeek === dow);
  const draft = store.draft;

  const chips = plan.days
    .map((d) => `<a class="chip ${day && d.id === day.id ? 'on' : ''}" href="#/today/${d.id}">${HE_DAYS[d.dayOfWeek] ?? ''}<small>${esc(d.title)}</small></a>`)
    .join('');

  let html = '';
  if (draft) {
    const dd = plan.days.find((d) => d.id === draft.dayId);
    html += `<div class="card warn-card"><b>יש אימון פתוח</b> – ${esc(dd?.title || '')} (${fmtDate(draft.date)})
      <div class="row gap"><a class="btn primary" href="#/workout">המשך אימון</a><button class="btn ghost" data-a="discard">מחק</button></div></div>`;
  }
  html += `<div class="chips">${chips}</div>`;

  if (!day) {
    html += `<div class="card rest-day">
      <h2>יום מנוחה 🌿</h2>
      <p>הליכה רגועה של 20–30 דקות.</p>
      <p class="muted">אופציונלי: יום אחד קל על סטפר או הליכון – רק אם הגב שקט.</p>
      <p class="muted">רוצה בכל זאת להתאמן? בחר אימון למעלה.</p></div>`;
  } else {
    const last = [...user.log].reverse().find((l) => l.dayId === day.id);
    const items = day.strength
      .map((it) => {
        const e = exercises[it.exerciseId];
        const sets = effectiveSets(it, e, week);
        const w = store.getWeight(it.exerciseId);
        const sug = user.suggestions[it.exerciseId];
        return `<li><div><b>${esc(e?.name || it.exerciseId)}</b><span class="muted">${formatTarget(sets, it.reps, e)}</span></div>
          <div class="w">${e?.weighted === false ? '<span class="muted">משקל גוף</span>' : w === null ? '<span class="muted">לקבוע</span>' : fmtKg(w)}${sug ? ' <span class="badge">⬆</span>' : ''}</div></li>`;
      })
      .join('');
    const fin = day.finisher;
    const extras = (plan.extras || [])
      .filter((id) => exercises[id])
      .map((id) => `<label class="check"><input type="checkbox" value="${id}"> ${esc(exercises[id].name)}</label>`)
      .join('');
    html += `<div class="card">
      <div class="row between"><h2>${esc(day.title)}</h2><span class="pill">שבוע ${week}</span></div>
      ${last ? `<p class="muted">פעם אחרונה: ${fmtDate(last.date)}</p>` : ''}
      <ul class="notes">${weekNotes(week, user.log).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <h3>1. חימום · ${day.warmup?.minutes || 5} דק'</h3>
      <p>${esc(STAGE_INFO[day.warmup?.type]?.name || '')} קל + בירד-דוג וחתול-גמל</p>
      <h3>2. כוח</h3>
      <ul class="ex-list">${items}</ul>
      ${fin ? `<h3>3. אירובי מסיים · ${finisherMinutes(fin, week)} דק' <span class="muted">(אפשר לדלג)</span></h3><p>${esc(STAGE_INFO[fin.type]?.name || fin.type)}</p>` : ''}
      ${extras ? `<details><summary>תוספות אם יש זמן</summary><div class="extras">${extras}</div></details>` : ''}
      <button class="btn primary big" data-a="start">התחל אימון ▶</button>
    </div>`;
  }
  root.innerHTML = html;

  root.querySelector('[data-a=discard]')?.addEventListener('click', () => {
    sheet('למחוק את האימון הפתוח?', '<p>הסטים שסומנו לא יישמרו ביומן.</p>', [
      { label: 'מחק', cls: 'danger', run: () => { store.saveDraft(null); renderToday(root, params); } },
      { label: 'ביטול', cls: 'ghost' },
    ]);
  });
  root.querySelector('[data-a=start]')?.addEventListener('click', () => {
    const start = () => {
      unlockAudio();
      const extras = [...root.querySelectorAll('.extras input:checked')].map((i) => i.value);
      store.saveDraft(buildDraft(day, extras, week));
      location.hash = '#/workout';
    };
    if (draft) {
      sheet('להתחיל אימון חדש?', '<p>האימון הפתוח יימחק.</p>', [{ label: 'כן, התחל', cls: 'primary', run: start }, { label: 'ביטול', cls: 'ghost' }]);
    } else start();
  });
}
