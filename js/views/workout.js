import { store, todayISO } from '../store.js';
import { photos, downscale } from '../photos.js';
import { getIllustration, STAGE_ART } from '../illustrations.js';
import { STAGE_INFO, WARMUP_MOBILITY } from '../plan-default.js';
import { effectiveSets, finisherMinutes, formatTarget, topReps, suggestNext, roundToStep, unitLabel } from '../progression.js';
import { esc, fmtKg, sheet, toast } from '../ui.js';
import { startRest, stopRest, mountCountdown, keepAwake, unlockAudio } from './timer.js';

const firstNum = (reps) => Number(String(reps).match(/\d+/)[0]);

export function buildDraft(day, extras, week) {
  const ex = store.exercises;
  const exStage = (exerciseId, sets, reps, extra = false) => ({
    type: 'exercise', exerciseId, sets, reps: String(reps), extra,
    done: Array(sets).fill(null), painFlag: false, skipped: false,
  });
  const stages = [];
  if (day.warmup) stages.push({ type: 'warmup', kind: day.warmup.type, minutes: day.warmup.minutes || 5 });
  day.strength.forEach((it) => stages.push(exStage(it.exerciseId, effectiveSets(it, ex[it.exerciseId], week), it.reps)));
  extras.forEach((id) => stages.push(exStage(id, 2, 12, true)));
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
    <div class="row between"><span>${esc(day?.title || '')}</span><span class="muted">${Math.min(draft.stageIndex, total)}/${total}${st.type !== 'summary' ? ' <button class="link" data-a="end">סיים עכשיו</button>' : ''}</span></div>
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
  if (!st.timer) st.timer = { total: st.minutes * 60, remaining: st.minutes * 60 };
  st.timer.running = false;
  host.innerHTML = `
    <p class="stage-kicker">${isWarm ? 'שלב 1 · חימום' : 'אירובי מסיים · אפשר לדלג'}</p>
    <h2>${esc(info.name)} · ${st.minutes} דק'</h2>
    <div class="art single">${art}</div>
    <p>${esc(info.note)}${st.incline && !isWarm ? ` שיפוע מומלץ: ${esc(st.incline)}.` : ''}</p>
    ${isWarm ? `<div class="card"><b>אחרי ההליכה:</b><ul>${WARMUP_MOBILITY.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
    <div class="countdown"></div>
    <p class="safety-inline">⚠️ אם מופיעה הקרנה לרגל – לעצור את המכשיר להיום.</p>
    <button class="btn danger-outline" data-a="radiation">הופיעה הקרנה – עוצר</button>
    <div class="nav-row">
      ${draft.stageIndex > 0 ? '<button class="btn ghost" data-a="prev">→ הקודם</button>' : '<span></span>'}
      <button class="btn primary" data-a="next">${isWarm ? 'לתרגיל הראשון ←' : 'סיום ←'}</button>
    </div>
    ${!isWarm ? '<button class="btn ghost wide" data-a="skip">דלג על האירובי</button>' : ''}`;
  const stopCd = mountCountdown(host.querySelector('.countdown'), st.timer, () => { st.done = true; save(); toast('השלב הושלם ✔'); });
  cleanup = () => { stopCd(); save(); };
  host.querySelector('[data-a=next]').onclick = () => { st.done = st.done || st.timer.remaining < st.timer.total; go(draft.stageIndex + 1); };
  host.querySelector('[data-a=prev]')?.addEventListener('click', () => go(draft.stageIndex - 1));
  host.querySelector('[data-a=skip]')?.addEventListener('click', () => { st.skipped = true; go(draft.stageIndex + 1); });
  host.querySelector('[data-a=radiation]').onclick = () => {
    st.radiation = true;
    st.skipped = true;
    draft.machinePain = true;
    toast('נרשם. עוצרים את המכשיר להיום.');
    go(draft.stageIndex + 1);
  };
}

// ---------------- exercise ----------------
function renderExercise(host, ctx) {
  const { draft, st, save, go } = ctx;
  const exercises = store.exercises;
  const e = exercises[st.exerciseId] || { name: st.exerciseId, unit: 'reps', weighted: true };
  const settings = store.settings;
  const step = e.weightStep || settings.weightStep;
  const weighted = e.weighted !== false;
  let weight = store.getWeight(st.exerciseId);
  const user = store.user;
  const sug = user.suggestions[st.exerciseId];
  const exStages = draft.stages.filter((s) => s.type === 'exercise');
  const exNo = exStages.indexOf(st) + 1;
  const art = getIllustration(st.exerciseId, e);
  const defReps = firstNum(st.reps);

  const setsHtml = st.done.map((d, i) => `
    <div class="set ${d ? 'done' : ''}">
      <span class="set-no">סט ${i + 1}</span>
      <label class="reps"><input type="number" inputmode="numeric" min="0" value="${d ? d.reps : ''}" placeholder="${defReps}" data-i="${i}"> <small>${unitLabel(e)}</small></label>
      ${d && weighted ? `<span class="muted">${fmtKg(d.weight)}</span>` : '<span></span>'}
      <button class="check-btn" data-i="${i}" aria-label="סמן סט ${i + 1}">${d ? '✔' : ''}</button>
    </div>`).join('');

  host.innerHTML = `
    <p class="stage-kicker">תרגיל ${exNo} מתוך ${exStages.length}${st.extra ? ' · תוספת' : ''}${st.swappedFrom ? ' · הוחלף' : ''}</p>
    <h2>${esc(e.name)}</h2>
    <p class="target">${formatTarget(st.sets, st.reps, e)}</p>
    ${sug && weighted && weight !== null ? `<div class="card sug">בפעם הקודמת השלמת את כל הסטים בטווח העליון. להעלות ל-<b>${fmtKg(sug)}</b>?
      <div class="row gap"><button class="btn primary small" data-a="sug-yes">כן, להעלות</button><button class="btn ghost small" data-a="sug-no">לא הפעם</button></div></div>` : ''}
    ${weighted ? `<div class="weight">
      <button class="btn round" data-a="minus" aria-label="הפחת משקל">−</button>
      <button class="weight-val" data-a="edit">${weight === null ? '<small>קל – לקבוע עכשיו</small>' : fmtKg(weight)}</button>
      <button class="btn round" data-a="plus" aria-label="הוסף משקל">+</button></div>
      <p class="muted center">צעד: ${step} ק"ג · מנוחה: ${e.restSeconds || 75} שנ'</p>` : `<p class="muted center">משקל גוף · מנוחה: ${e.restSeconds || 60} שנ'</p>`}
    <div class="art"></div>
    <div class="row gap wrap center art-actions">
      ${e.videoUrl ? `<a class="btn small" href="${esc(e.videoUrl)}" target="_blank" rel="noopener">▶ איך עושים?</a>` : ''}
      <label class="btn small">📷 תמונה שלי<input type="file" accept="image/*" hidden data-a="photo"></label>
      <button class="btn small ghost" data-a="rm-photo" hidden>הסר תמונה</button>
    </div>
    ${e.cue ? `<p class="cue">💡 ${esc(e.cue)}</p>` : ''}
    <div class="sets">${setsHtml}</div>
    <button class="btn danger-outline wide" data-a="pain">כאב גב</button>
    <div class="nav-row">
      <button class="btn ghost" data-a="prev">→ הקודם</button>
      <button class="btn primary" data-a="next">${exNo === exStages.length ? 'המשך ←' : 'התרגיל הבא ←'}</button>
    </div>`;

  // illustration or user photo
  const artHost = host.querySelector('.art');
  const showArt = () => {
    artHost.innerHTML = art.length
      ? art.map((svg, i) => `<figure>${svg}<figcaption>${art.length > 1 ? (i === 0 ? 'התחלה' : 'סיום') : ''}</figcaption></figure>`).join('')
      : '<p class="muted">אין איור לתרגיל זה</p>';
  };
  showArt();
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
    const s = sheet('משקל עבודה', `<input class="big-input" type="number" inputmode="decimal" step="0.5" min="0" value="${weight ?? ''}" placeholder="ק&quot;ג">`, [
      { label: 'שמור', cls: 'primary', run: (el) => { const v = el.querySelector('input').value; setW(v === '' ? null : Number(v)); } },
      { label: 'ביטול', cls: 'ghost' },
    ]);
    setTimeout(() => s.el.querySelector('input').focus(), 50);
  });
  host.querySelector('[data-a=sug-yes]')?.addEventListener('click', () => {
    store.updateUser((u) => { u.weights[st.exerciseId] = sug; delete u.suggestions[st.exerciseId]; });
    toast('המשקל עודכן 💪');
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
        if (!(allDone && isLastStage)) startRest(e.restSeconds || 75, allDone ? 'מנוחה לפני התרגיל הבא' : 'מנוחה');
      }
      save();
      ctx.rerender();
    };
  });

  // pain
  host.querySelector('[data-a=pain]').onclick = () => painSheet(ctx, e, weight, step, weighted);

  host.querySelector('[data-a=prev]').onclick = () => go(draft.stageIndex - 1);
  host.querySelector('[data-a=next]').onclick = () => go(draft.stageIndex + 1);
}

function painSheet(ctx, e, weight, step, weighted) {
  const { st, draft, save, go } = ctx;
  const exercises = store.exercises;
  const alts = (e.alternates || []).filter((id) => exercises[id] && id !== st.exerciseId);
  const body = `
    <p>כאב עד 3/10 שנרגע מהר – מקובל. כאב חזק יותר, או הקרנה שמחמירה או יורדת נמוך יותר ברגל: <b>עוצרים</b>, מפחיתים משקל או מחליפים תרגיל.</p>
    <p class="urgent">חולשה ברגל, נימול באזור המפשעה או איבוד שליטה על שלפוחית/מעיים – לפנות מיד לטיפול רפואי דחוף.</p>
    ${weighted && weight ? `<button class="btn wide" data-p="reduce">הפחת משקל ב-20% (ל-${fmtKg(roundToStep(weight * 0.8, step))})</button>` : ''}
    ${alts.length ? `<p><b>החלף תרגיל:</b></p>${alts.map((id) => `<button class="btn wide" data-alt="${id}">${esc(exercises[id].name)}</button>`).join('')}` : ''}
    <button class="btn wide danger-outline" data-p="skip">דלג על התרגיל להיום</button>`;
  const s = sheet('כאב גב', body, [{ label: 'סגור', cls: 'ghost' }]);
  const mark = () => { st.painFlag = true; save(); };
  s.el.querySelector('[data-p=reduce]')?.addEventListener('click', () => {
    mark();
    store.setWeight(st.exerciseId, roundToStep(weight * 0.8, step));
    s.close();
    toast('המשקל הופחת. שים לב לתגובת הגב.');
    ctx.rerender();
  });
  s.el.querySelectorAll('[data-alt]').forEach((b) => b.addEventListener('click', () => {
    mark();
    // Keep the painful attempt in the log as its own (pain-flagged) entry if any set was done
    if (st.done.some(Boolean)) {
      draft.stages.splice(draft.stageIndex, 0, { ...st, done: st.done.slice(), painFlag: true, closed: true });
      draft.stageIndex += 1;
    }
    const cur = draft.stages[draft.stageIndex];
    cur.swappedFrom = cur.swappedFrom || cur.exerciseId;
    cur.exerciseId = b.dataset.alt;
    cur.done = Array(cur.sets).fill(null);
    cur.painFlag = false;
    save();
    s.close();
    ctx.rerender();
  }));
  s.el.querySelector('[data-p=skip]').addEventListener('click', () => {
    st.skipped = true;
    mark();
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
    const txt = done.length ? done.map((d) => (d.weight !== null && d.weight !== undefined ? `${d.weight}×${d.reps}` : `${d.reps}`)).join(', ') : s.skipped ? 'דולג' : 'לא בוצע';
    return `<li><b>${esc(e?.name || s.exerciseId)}</b>${s.painFlag ? ' <span class="badge red">כאב</span>' : ''}<br><span class="muted">${esc(txt)}</span></li>`;
  }).join('');
  host.innerHTML = `
    <p class="stage-kicker">סיכום</p>
    <h2>כל הכבוד! 🎉</h2>
    <ul class="summary">${rows}</ul>
    <div class="card">
      <label for="pain">איך הגב עכשיו? <b class="pain-val">0</b>/10</label>
      <input id="pain" type="range" min="0" max="10" value="0">
      <p class="muted">עד 3 שנרגע מהר – תקין. מעל זה: בפעם הבאה מורידים משקל או מחליפים תרגיל.</p>
    </div>
    <button class="btn primary big" data-a="save">שמור ביומן וסיים</button>
    <button class="btn ghost wide" data-a="prev">→ חזרה</button>`;
  const range = host.querySelector('#pain');
  range.oninput = () => { host.querySelector('.pain-val').textContent = range.value; };
  host.querySelector('[data-a=prev]').onclick = () => go(draft.stageIndex - 1);
  host.querySelector('[data-a=save]').onclick = () => {
    const n = finishWorkout(draft, Number(range.value));
    location.hash = '#/today';
    toast(n ? `נשמר ביומן · ${n} הצעות להעלאת משקל לפעם הבאה` : 'האימון נשמר ביומן ✔', 3500);
  };
}

/** Writes the draft to the log, computes next-session suggestions. Returns # of suggestions. */
export function finishWorkout(draft, backPain = null) {
  stopRest();
  keepAwake(false);
  const exercises = store.exercises;
  const settings = store.settings;
  const entries = [];
  let suggestions = 0;
  store.updateUser((u) => {
    draft.stages.filter((s) => s.type === 'exercise').forEach((s) => {
      const sets = s.done.filter(Boolean);
      if (!sets.length && !s.painFlag) return;
      const entry = { exerciseId: s.exerciseId, sets };
      if (s.painFlag) entry.painFlag = true;
      if (s.swappedFrom) entry.swappedFrom = s.swappedFrom;
      entries.push(entry);
      const e = exercises[s.exerciseId];
      if (!e || e.weighted === false || s.painFlag || s.closed) return;
      const w = u.weights[s.exerciseId];
      const top = topReps(s.reps);
      const hitAll = s.done.every((d) => d && d.reps >= top && d.weight === w);
      if (hitAll && w) {
        u.suggestions[s.exerciseId] = suggestNext(w, e.weightStep || settings.weightStep);
        suggestions++;
      }
    });
    const cardio = (t) => draft.stages.find((s) => s.type === t);
    const fin = cardio('finisher');
    const rec = { date: draft.date, dayId: draft.dayId, entries };
    if (fin) rec.finisherMinutes = fin.skipped ? 0 : Math.round(((fin.timer?.total ?? 0) - (fin.timer?.remaining ?? fin.timer?.total ?? 0)) / 60) || (fin.done ? fin.minutes : 0);
    if (backPain !== null) rec.backPain = backPain;
    if (draft.machinePain) rec.machineRadiation = true;
    if (draft.stages.some((s) => s.type === 'exercise' && !s.skipped && !s.closed && !s.done.every(Boolean))) rec.partial = true;
    u.log.push(rec);
  });
  store.saveDraft(null);
  return suggestions;
}
