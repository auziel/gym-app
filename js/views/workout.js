import { store, todayISO } from '../store.js';
import { photos, downscale } from '../photos.js';
import { STAGE_ART } from '../illustrations.js';
import { figures, showExerciseInfo } from './exercise-info.js';
import { STAGE_INFO, WARMUP_MOBILITY } from '../plan-default.js';
import { effectiveSets, finisherMinutes, formatTarget, topReps, suggestNext, unitLabel } from '../progression.js';
import { esc, fmtKg, sheet, toast } from '../ui.js';
import { startRest, stopRest, mountCountdown, keepAwake, unlockAudio } from './timer.js';

const firstNum = (reps) => Number(String(reps).match(/\d+/)[0]);

const EXTRA_SETS = 2;
const EXTRA_REPS = 12;

const exStage = (exerciseId, sets, reps, extra = false) => ({
  type: 'exercise', exerciseId, sets, reps: String(reps), extra,
  done: Array(sets).fill(null), skipped: false,
});

export function buildDraft(day, extras, week) {
  const ex = store.exercises;
  const stages = [];
  if (day.warmup) stages.push({ type: 'warmup', kind: day.warmup.type, minutes: day.warmup.minutes || 5 });
  day.strength.forEach((it) => stages.push(exStage(it.exerciseId, effectiveSets(it, ex[it.exerciseId], week), it.reps)));
  extras.forEach((id) => stages.push(exStage(id, EXTRA_SETS, EXTRA_REPS, true)));
  if (day.finisher) {
    stages.push({ type: 'finisher', kind: day.finisher.type, minutes: finisherMinutes(day.finisher, week), incline: day.finisher.incline || '' });
  }
  stages.push({ type: 'summary' });
  return { dayId: day.id, date: todayISO(), startedAt: Date.now(), week, stageIndex: 0, stages };
}

let cleanup = null;

export function renderWorkout(root) {
  cleanup?.();
  cleanup = null;
  const draft = store.draft;
  if (!draft) { location.hash = '#/today'; return; }
  keepAwake(true);
  const st = draft.stages[draft.stageIndex];
  const total = draft.stages.length - 1;
  const day = store.plan.days.find((d) => d.id === draft.dayId);

  const save = () => store.saveDraft(draft);
  const go = (i) => {
    stopRest();
    draft.stageIndex = Math.max(0, Math.min(draft.stages.length - 1, i));
    save();
    renderWorkout(root);
    window.scrollTo(0, 0);
  };
  const ctx = { draft, st, save, go, root, rerender: () => renderWorkout(root) };

  const head = `<div class="wk-head">
    <div class="row between"><span>${esc(day?.title || '')}</span><span class="muted">${Math.min(draft.stageIndex, total)}/${total}${st.type !== 'summary' ? ' <button class="link" data-a="end">Finish now</button>' : ''}</span></div>
    <div class="progress"><div style="width:${(draft.stageIndex / total) * 100}%"></div></div></div>`;

  root.innerHTML = head + '<div class="stage"></div>';
  const host = root.querySelector('.stage');
  root.querySelector('[data-a=end]')?.addEventListener('click', () => go(draft.stages.length - 1));
  if (st.type === 'warmup' || st.type === 'finisher') renderCardio(host, ctx);
  else if (st.type === 'exercise') renderExercise(host, ctx);
  else renderSummary(host, ctx);
}

// ---------------- warm-up / finisher ----------------
function renderCardio(host, { draft, st, save, go }) {
  const info = STAGE_INFO[st.kind] || { name: st.kind, note: '' };
  const isWarm = st.type === 'warmup';
  const art = st.kind === 'stepper' ? STAGE_ART.stepper : STAGE_ART.treadmill;
  const exercises = store.exercises;
  const mobility = (store.plan.warmupMobility || WARMUP_MOBILITY).filter((m) => exercises[m.exerciseId]);
  if (!st.timer) st.timer = { total: st.minutes * 60, remaining: st.minutes * 60 };
  st.timer.running = false;
  host.innerHTML = `
    <p class="stage-kicker">${isWarm ? 'Step 1 · Warm-up' : 'Finisher cardio · optional'}</p>
    <h2>${esc(info.name)} · ${st.minutes} min</h2>
    <div class="art single">${art}</div>
    <p class="cue">💡 ${esc(info.note)}${st.incline && !isWarm ? ` Incline: ${esc(st.incline)}.` : ''}</p>
    <div class="countdown"></div>
    ${isWarm && mobility.length ? `<h3>Then: mobility</h3>${mobility.map((m) => {
      const e = exercises[m.exerciseId];
      return `<div class="card mob"><div class="row between"><b>${esc(e.name)}</b><span class="muted">${esc(m.reps)}</span></div>
        <div class="art">${figures(m.exerciseId)}</div>
        ${e.cue ? `<p class="tip">💡 ${esc(e.cue)}</p>` : ''}
        ${e.videoUrl ? `<a class="btn small" href="${esc(e.videoUrl)}" target="_blank" rel="noopener">▶ How to</a>` : ''}</div>`;
    }).join('')}` : ''}
    <div class="nav-row">
      ${draft.stageIndex > 0 ? '<button class="btn ghost" data-a="prev">← Back</button>' : '<span></span>'}
      <button class="btn primary" data-a="next">${isWarm ? 'First exercise →' : 'Finish →'}</button>
    </div>
    ${!isWarm ? '<button class="btn ghost wide" data-a="skip">Skip cardio</button>' : ''}
    ${!isWarm ? addExtraBtn(draft) : ''}`;
  const stopCd = mountCountdown(host.querySelector('.countdown'), st.timer, () => { st.done = true; save(); toast('Done ✔'); });
  cleanup = () => { stopCd(); save(); };
  host.querySelector('[data-a=next]').onclick = () => { st.done = st.done || st.timer.remaining < st.timer.total; go(draft.stageIndex + 1); };
  host.querySelector('[data-a=prev]')?.addEventListener('click', () => go(draft.stageIndex - 1));
  host.querySelector('[data-a=skip]')?.addEventListener('click', () => { st.skipped = true; go(draft.stageIndex + 1); });
  host.querySelector('[data-a=add-extra]')?.addEventListener('click', () => addExtraSheet(draft, save, go));
}

// ---------------- add an extra exercise during the workout ----------------
const availableExtras = (draft) => {
  const inWorkout = new Set(draft.stages.filter((s) => s.type === 'exercise').map((s) => s.exerciseId));
  return (store.plan.extras || []).filter((id) => store.exercises[id] && !inWorkout.has(id));
};

const addExtraBtn = (draft) => (availableExtras(draft).length ? '<button class="btn wide" data-a="add-extra">＋ Add extra exercise</button>' : '');

function addExtraSheet(draft, save, go) {
  const ids = availableExtras(draft);
  const body = `<p class="muted">Added as ${EXTRA_SETS} × ${EXTRA_REPS} and saved to the log like any other exercise.</p>
    ${ids.map((id) => `<div class="extra-row"><button class="btn wide-left" data-add="${id}">＋ ${esc(store.exercises[id].name)}</button>
      <button class="info-btn" data-info="${id}" aria-label="Exercise info">i</button></div>`).join('')}`;
  const sh = sheet('Add extra exercise', body, [{ label: 'Cancel', cls: 'ghost' }]);
  sh.el.querySelectorAll('[data-info]').forEach((b) => b.addEventListener('click', () => showExerciseInfo(b.dataset.info, `${EXTRA_SETS} × ${EXTRA_REPS}`)));
  sh.el.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
    // Extras go before the finisher cardio if it's still ahead, otherwise right before the summary.
    const fin = draft.stages.findIndex((s) => s.type === 'finisher');
    const summary = draft.stages.findIndex((s) => s.type === 'summary');
    const pos = fin >= 0 && draft.stageIndex <= fin ? fin : summary;
    draft.stages.splice(pos, 0, exStage(b.dataset.add, EXTRA_SETS, EXTRA_REPS, true));
    save();
    sh.close();
    go(pos);
  }));
}

// ---------------- exercise ----------------
function renderExercise(host, ctx) {
  const { draft, st, save, go } = ctx;
  const e = store.exercises[st.exerciseId] || { name: st.exerciseId, unit: 'reps', weighted: true };
  const step = e.weightStep || store.settings.weightStep;
  const weighted = e.weighted !== false;
  const weight = store.getWeight(st.exerciseId);
  const sug = store.user.suggestions[st.exerciseId];
  const exStages = draft.stages.filter((s) => s.type === 'exercise');
  const exNo = exStages.indexOf(st) + 1;
  const defReps = firstNum(st.reps);

  const setsHtml = st.done.map((d, i) => `
    <div class="set ${d ? 'done' : ''}">
      <span class="set-no">Set ${i + 1}</span>
      <label class="reps"><input type="number" inputmode="numeric" min="0" value="${d ? d.reps : ''}" placeholder="${defReps}" data-i="${i}"> <small>${unitLabel(e)}</small></label>
      ${d && weighted ? `<span class="muted">${fmtKg(d.weight)}</span>` : '<span></span>'}
      <button class="check-btn" data-i="${i}" aria-label="Mark set ${i + 1}">${d ? '✔' : ''}</button>
    </div>`).join('');

  host.innerHTML = `
    <p class="stage-kicker">Exercise ${exNo} of ${exStages.length}${st.extra ? ' · extra' : ''}${st.swappedFrom ? ' · swapped' : ''}</p>
    <h2>${esc(e.name)}</h2>
    <p class="target">${formatTarget(st.sets, st.reps, e)}</p>
    ${sug && weighted && weight !== null ? `<div class="card sug">Last time you hit the top of the range on every set. Go up to <b>${fmtKg(sug)}</b>?
      <div class="row gap"><button class="btn primary small" data-a="sug-yes">Yes, increase</button><button class="btn ghost small" data-a="sug-no">Not now</button></div></div>` : ''}
    ${weighted ? `<div class="weight">
      <button class="btn round" data-a="minus" aria-label="Decrease weight">−</button>
      <button class="weight-val" data-a="edit">${weight === null ? '<small>Light – set now</small>' : fmtKg(weight)}</button>
      <button class="btn round" data-a="plus" aria-label="Increase weight">+</button></div>
      <p class="muted center">Step: ${step} kg · Rest: ${e.restSeconds || 75} s</p>` : `<p class="muted center">Bodyweight · Rest: ${e.restSeconds || 60} s</p>`}
    <div class="art"></div>
    ${e.cue ? `<p class="cue">💡 ${esc(e.cue)}</p>` : ''}
    <div class="row gap wrap center art-actions">
      ${e.videoUrl ? `<a class="btn small" href="${esc(e.videoUrl)}" target="_blank" rel="noopener">▶ How to</a>` : ''}
      <label class="btn small">📷 My photo<input type="file" accept="image/*" hidden data-a="photo"></label>
      <button class="btn small ghost" data-a="rm-photo" hidden>Remove photo</button>
    </div>
    <div class="sets">${setsHtml}</div>
    <button class="btn ghost wide" data-a="swap">⇄ Swap / Skip</button>
    <div class="nav-row">
      <button class="btn ghost" data-a="prev">← Back</button>
      <button class="btn primary" data-a="next">${exNo === exStages.length ? 'Continue →' : 'Next exercise →'}</button>
    </div>`;

  // illustration or user photo
  const artHost = host.querySelector('.art');
  artHost.innerHTML = figures(st.exerciseId);
  photos.get(st.exerciseId).then((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    artHost.innerHTML = `<figure class="photo"><img src="${url}" alt="${esc(e.name)}"></figure>`;
    host.querySelector('[data-a=rm-photo]').hidden = false;
  });
  host.querySelector('[data-a=photo]').onchange = async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    await photos.put(st.exerciseId, await downscale(f));
    ctx.rerender();
  };
  host.querySelector('[data-a=rm-photo]').onclick = async () => { await photos.remove(st.exerciseId); ctx.rerender(); };

  // weight
  const setW = (w) => { store.setWeight(st.exerciseId, w === null ? null : Math.max(0, +(+w).toFixed(2))); ctx.rerender(); };
  host.querySelector('[data-a=plus]')?.addEventListener('click', () => setW(weight === null ? step : weight + step));
  host.querySelector('[data-a=minus]')?.addEventListener('click', () => setW(weight === null ? 0 : weight - step));
  host.querySelector('[data-a=edit]')?.addEventListener('click', () => {
    const s = sheet('Working weight', `<input class="big-input" type="number" inputmode="decimal" step="0.5" min="0" value="${weight ?? ''}" placeholder="kg">`, [
      { label: 'Save', cls: 'primary', run: (el) => { const v = el.querySelector('input').value; setW(v === '' ? null : Number(v)); } },
      { label: 'Cancel', cls: 'ghost' },
    ]);
    setTimeout(() => s.el.querySelector('input').focus(), 50);
  });
  host.querySelector('[data-a=sug-yes]')?.addEventListener('click', () => {
    store.updateUser((u) => { u.weights[st.exerciseId] = sug; delete u.suggestions[st.exerciseId]; });
    toast('Weight updated 💪');
    ctx.rerender();
  });
  host.querySelector('[data-a=sug-no]')?.addEventListener('click', () => {
    store.updateUser((u) => { delete u.suggestions[st.exerciseId]; });
    ctx.rerender();
  });

  // sets
  host.querySelectorAll('.reps input').forEach((inp) => {
    inp.onchange = () => {
      const i = +inp.dataset.i;
      if (st.done[i]) { st.done[i].reps = inp.value === '' ? defReps : Number(inp.value); save(); }
    };
  });
  host.querySelectorAll('.check-btn').forEach((b) => {
    b.onclick = () => {
      unlockAudio();
      const i = +b.dataset.i;
      if (st.done[i]) {
        st.done[i] = null;
      } else {
        const v = host.querySelector(`.reps input[data-i="${i}"]`).value;
        st.done[i] = { weight: weighted ? weight : null, reps: v === '' ? defReps : Number(v) };
        const isLastStage = !draft.stages.slice(draft.stageIndex + 1).some((s) => s.type === 'exercise');
        const allDone = st.done.every(Boolean);
        if (!(allDone && isLastStage)) startRest(e.restSeconds || 75, allDone ? 'Rest before next exercise' : 'Rest');
      }
      save();
      ctx.rerender();
    };
  });

  host.querySelector('[data-a=swap]').onclick = () => swapSheet(ctx, e);
  host.querySelector('[data-a=prev]').onclick = () => go(draft.stageIndex - 1);
  host.querySelector('[data-a=next]').onclick = () => go(draft.stageIndex + 1);
}

function swapSheet(ctx, e) {
  const { st, draft, save, go } = ctx;
  const exercises = store.exercises;
  const alts = (e.alternates || []).filter((id) => exercises[id] && id !== st.exerciseId);
  const body = `
    ${alts.length ? `<p><b>Swap for:</b></p>${alts.map((id) => `<button class="btn wide" data-alt="${id}">${esc(exercises[id].name)}</button>`).join('')}` : '<p class="muted">No alternatives defined for this exercise.</p>'}
    <button class="btn wide ghost" data-p="skip">Skip for today</button>`;
  const s = sheet('Swap / Skip', body, [{ label: 'Close', cls: 'ghost' }]);
  s.el.querySelectorAll('[data-alt]').forEach((b) => b.addEventListener('click', () => {
    // Keep any sets already done on the original exercise as their own log entry
    if (st.done.some(Boolean)) {
      draft.stages.splice(draft.stageIndex, 0, { ...st, done: st.done.slice(), closed: true });
      draft.stageIndex += 1;
    }
    const cur = draft.stages[draft.stageIndex];
    cur.swappedFrom = cur.swappedFrom || cur.exerciseId;
    cur.exerciseId = b.dataset.alt;
    cur.done = Array(cur.sets).fill(null);
    save();
    s.close();
    ctx.rerender();
  }));
  s.el.querySelector('[data-p=skip]').addEventListener('click', () => {
    st.skipped = true;
    s.close();
    go(draft.stageIndex + 1);
  });
}

// ---------------- summary & save ----------------
function renderSummary(host, { draft, go }) {
  const exercises = store.exercises;
  const rows = draft.stages.filter((s) => s.type === 'exercise').map((s) => {
    const e = exercises[s.exerciseId];
    const done = s.done.filter(Boolean);
    const txt = done.length ? done.map((d) => (d.weight !== null && d.weight !== undefined ? `${d.weight}×${d.reps}` : `${d.reps}`)).join(', ') : s.skipped ? 'skipped' : 'not done';
    return `<li><b>${esc(e?.name || s.exerciseId)}</b>${s.extra ? ' <span class="badge">extra</span>' : ''}<br><span class="muted">${esc(txt)}</span></li>`;
  }).join('');
  host.innerHTML = `
    <p class="stage-kicker">Summary</p>
    <h2>Well done! 🎉</h2>
    <ul class="summary">${rows}</ul>
    ${addExtraBtn(draft)}
    <button class="btn primary big" data-a="save">Save to log & finish</button>
    <button class="btn ghost wide" data-a="prev">← Back</button>`;
  host.querySelector('[data-a=prev]').onclick = () => go(draft.stageIndex - 1);
  host.querySelector('[data-a=add-extra]')?.addEventListener('click', () => addExtraSheet(draft, () => store.saveDraft(draft), go));
  host.querySelector('[data-a=save]').onclick = () => {
    const n = finishWorkout(draft);
    location.hash = '#/today';
    toast(n ? `Saved · ${n} weight increase${n > 1 ? 's' : ''} suggested for next time` : 'Workout saved ✔', 3500);
  };
}

/** Writes the draft to the log, computes next-session suggestions. Returns # of suggestions. */
export function finishWorkout(draft) {
  stopRest();
  keepAwake(false);
  const exercises = store.exercises;
  const settings = store.settings;
  const entries = [];
  let suggestions = 0;
  store.updateUser((u) => {
    draft.stages.filter((s) => s.type === 'exercise').forEach((s) => {
      const sets = s.done.filter(Boolean);
      if (!sets.length) return;
      const entry = { exerciseId: s.exerciseId, sets };
      if (s.swappedFrom) entry.swappedFrom = s.swappedFrom;
      if (s.extra) entry.extra = true;
      entries.push(entry);
      const e = exercises[s.exerciseId];
      if (!e || e.weighted === false || s.closed) return;
      const w = u.weights[s.exerciseId];
      const top = topReps(s.reps);
      const hitAll = s.done.every((d) => d && d.reps >= top && d.weight === w);
      if (hitAll && w) {
        u.suggestions[s.exerciseId] = suggestNext(w, e.weightStep || settings.weightStep);
        suggestions++;
      }
    });
    const fin = draft.stages.find((s) => s.type === 'finisher');
    const rec = { date: draft.date, dayId: draft.dayId, entries };
    if (fin) {
      const used = fin.timer ? Math.round((fin.timer.total - fin.timer.remaining) / 60) : 0;
      rec.finisherMinutes = fin.skipped ? 0 : used || (fin.done ? fin.minutes : 0);
    }
    // Unfinished optional extras don't make the workout "partial".
    if (draft.stages.some((s) => s.type === 'exercise' && !s.extra && !s.skipped && !s.closed && !s.done.every(Boolean))) rec.partial = true;
    u.log.push(rec);
  });
  store.saveDraft(null);
  return suggestions;
}
