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

export function recentPain(log, days = 14, now = new Date()) {
  const since = now.getTime() - days * DAY;
  return log.some((l) => new Date(l.date + 'T00:00:00').getTime() >= since && (l.entries || []).some((e) => e.painFlag));
}

export function weekNotes(week, log) {
  const notes = [];
  if (week <= 2) notes.push('שבועות 1–2: משקלים קלים, דגש על טכניקה ועל תגובת הגב.');
  else if (week <= 4) notes.push('שבועות 3–4: נוסף סט אחד לתרגילי ליבה ורגליים.');
  else {
    notes.push('שבוע 5 ואילך: נוסף סט לליבה ולרגליים.');
    if (!recentPain(log)) notes.push('הגב שקט בשבועיים האחרונים – אפשר להחליף תרגיל לדדליפט רומני קל עם קטלבל (עד הברך) ולהעמיק מעט את הסקוואט.');
    else notes.push('דווח כאב גב בשבועיים האחרונים – נשארים בלי RDL ובלי העמקת סקוואט כרגע.');
  }
  return notes;
}

const UNIT = { reps: '', m: ' מ\'', s: ' שנ\'' };

export function formatTarget(sets, reps, exercise) {
  const u = UNIT[exercise?.unit || 'reps'];
  const side = exercise?.perSide ? ' לכל צד' : '';
  return `${sets} × ${reps}${u}${side}`;
}

export const unitLabel = (exercise) => ({ reps: 'חזרות', m: 'מטר', s: 'שניות' })[exercise?.unit || 'reps'];
