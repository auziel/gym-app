import { store } from '../store.js';
import { esc, fmtKg, fmtDate, DAYS, sheet } from '../ui.js';
import { programWeek, effectiveSets, finisherMinutes, formatTarget, weekNotes } from '../progression.js';
import { STAGE_INFO } from '../plan-default.js';
import { buildDraft } from './workout.js';
import { unlockAudio } from './timer.js';
import { showExerciseInfo } from './exercise-info.js';

const infoBtn = (id, target) =>
  `<button class="info-btn" data-info="${esc(id)}" data-target="${esc(target)}" aria-label="Exercise info">i</button>`;

export function renderToday(root, params = {}) {
  const { plan, exercises } = store;
  const user = store.user;
  const week = programWeek(user.log);
  const dow = new Date().getDay();
  const day = params.dayId ? plan.days.find((d) => d.id === params.dayId) : plan.days.find((d) => d.dayOfWeek === dow);
  const draft = store.draft;

  const chips = plan.days
    .map((d) => `<a class="chip ${day && d.id === day.id ? 'on' : ''}" href="#/today/${d.id}">${DAYS[d.dayOfWeek] ?? ''}<small>${esc(d.title)}</small></a>`)
    .join('');

  let html = '';
  if (draft) {
    const dd = plan.days.find((d) => d.id === draft.dayId);
    html += `<div class="card warn-card"><b>Workout in progress</b> – ${esc(dd?.title || '')} (${fmtDate(draft.date)})
      <div class="row gap"><a class="btn primary" href="#/workout">Resume</a><button class="btn ghost" data-a="discard">Discard</button></div></div>`;
  }
  html += `<div class="chips">${chips}</div>`;

  if (!day) {
    html += `<div class="card rest-day">
      <h2>Rest day 🌿</h2>
      <p>Easy 20–30 minute walk.</p>
      <p class="muted">Optional: one light stepper or treadmill session.</p>
      <p class="muted">Want to train anyway? Pick a workout above.</p></div>`;
  } else {
    const last = [...user.log].reverse().find((l) => l.dayId === day.id);
    const items = day.strength
      .map((it) => {
        const e = exercises[it.exerciseId];
        const sets = effectiveSets(it, e, week);
        const w = store.getWeight(it.exerciseId);
        const sug = user.suggestions[it.exerciseId];
        const target = formatTarget(sets, it.reps, e);
        return `<li><div><b>${esc(e?.name || it.exerciseId)}</b><span class="muted">${target}</span></div>
          <div class="w">${e?.weighted === false ? '<span class="muted">bodyweight</span>' : w === null ? '<span class="muted">set</span>' : fmtKg(w)}${sug ? ' <span class="badge">⬆</span>' : ''}</div>
          ${infoBtn(it.exerciseId, target)}</li>`;
      })
      .join('');
    const fin = day.finisher;
    const mobility = (plan.warmupMobility || []).map((m) => exercises[m.exerciseId]?.name).filter(Boolean).join(' + ');
    const extras = (plan.extras || [])
      .filter((id) => exercises[id])
      .map((id) => `<div class="extra-row"><label class="check"><input type="checkbox" value="${id}"> ${esc(exercises[id].name)}</label>${infoBtn(id, '2 × 12')}</div>`)
      .join('');
    html += `<div class="card">
      <div class="row between"><h2>${esc(day.title)}</h2><span class="pill">Week ${week}</span></div>
      ${last ? `<p class="muted">Last time: ${fmtDate(last.date)}</p>` : ''}
      <ul class="notes">${weekNotes(week).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <h3>1. Warm-up · ${day.warmup?.minutes || 5} min</h3>
      <p>${esc(STAGE_INFO[day.warmup?.type]?.name || '')}${mobility ? ` + ${esc(mobility)}` : ''}</p>
      <h3>2. Strength</h3>
      <ul class="ex-list">${items}</ul>
      ${fin ? `<h3>3. Finisher cardio · ${finisherMinutes(fin, week)} min <span class="muted">(optional)</span></h3><p>${esc(STAGE_INFO[fin.type]?.name || fin.type)}</p>` : ''}
      ${extras ? `<details><summary>Extras if time allows</summary><div class="extras">${extras}</div></details>` : ''}
      <button class="btn primary big" data-a="start">Start workout ▶</button>
    </div>`;
  }
  root.innerHTML = html;

  root.querySelectorAll('[data-info]').forEach((b) => b.addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    showExerciseInfo(b.dataset.info, b.dataset.target);
  }));

  root.querySelector('[data-a=discard]')?.addEventListener('click', () => {
    sheet('Discard the open workout?', '<p>Checked sets will not be saved to the log.</p>', [
      { label: 'Discard', cls: 'danger', run: () => { store.saveDraft(null); renderToday(root, params); } },
      { label: 'Cancel', cls: 'ghost' },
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
      sheet('Start a new workout?', '<p>The open workout will be discarded.</p>', [{ label: 'Yes, start', cls: 'primary', run: start }, { label: 'Cancel', cls: 'ghost' }]);
    } else start();
  });
}
