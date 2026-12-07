// Progression rules from the program spec.
const DAY = 86400000;

export function programWeek(log, now = new Date()) {
  if (!log.length) return 1;
  const first = log.map((l) => l.date).sort()[0];
  const diff = Math.floor((new Date(now.toDateString()) - new Date(first + 'T00:00:00')) / DAY);
  return Math.max(1, Math.floor(diff / 7) + 1);
}

const LEG_CORE = ['legs', 'glutes', 'core'];

/** Weeks 3–4+: one extra set for core and leg exercises. */
export function effectiveSets(item, exercise, week) {
  return item.sets + (week >= 3 && exercise && LEG_CORE.includes(exercise.muscleGroup) ? 1 : 0);
}

/** Finisher grows ~2 min per week up to 20 min. */
export function finisherMinutes(fin, week) {
  if (!fin) return 0;
  return Math.min(20, Math.max(fin.minutes, fin.minutes + 2 * (week - 1)));
}

export const topReps = (reps) => Math.max(...String(reps).match(/\d+/g).map(Number));

export function roundToStep(w, step) {
  return Math.round(w / step) * step;
}

/** +2.5–5%: next weight that is at least 2.5% heavier, rounded up to the step. */
export function suggestNext(weight, step) {
  return +(Math.ceil((weight * 1.025) / step) * step).toFixed(2);
}

export function weekNotes(week) {
  if (week <= 2) return ['Weeks 1–2: light weights, focus on technique.'];
  if (week <= 4) return ['Weeks 3–4: one extra set on core and leg exercises.'];
  return ['Week 5+: extra set on core and legs. Optional: swap in a light kettlebell RDL (to knee height) and squat slightly deeper.'];
}

const UNIT = { reps: '', m: ' m', s: ' s' };

export function formatTarget(sets, reps, exercise) {
  const u = UNIT[exercise?.unit || 'reps'];
  const side = exercise?.perSide ? ' per side' : '';
  return `${sets} × ${reps}${u}${side}`;
}

export const unitLabel = (exercise) => ({ reps: 'reps', m: 'meters', s: 'seconds' })[exercise?.unit || 'reps'];
