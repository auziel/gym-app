import { store } from '../store.js';
import { esc, fmtDate, fmtKg } from '../ui.js';

export function renderHistory(root, params = {}) {
  const { exercises } = store;
  const { log } = store.user;
  if (params.exerciseId) return renderExerciseHistory(root, params.exerciseId);

  if (!log.length) {
    root.innerHTML = '<div class="card"><h2>היסטוריה</h2><p class="muted">עוד אין אימונים ביומן. אחרי האימון הראשון יופיעו כאן ההתקדמות והגרפים.</p></div>';
    return;
  }
  const byEx = {};
  log.forEach((l) => (l.entries || []).forEach((en) => {
    const b = (byEx[en.exerciseId] = byEx[en.exerciseId] || { n: 0, last: null, lastDate: '' });
    b.n++;
    if (l.date >= b.lastDate) { b.lastDate = l.date; b.last = en; }
  }));
  const days = Object.fromEntries(store.plan.days.map((d) => [d.id, d.title]));
  const recent = [...log].reverse().slice(0, 12).map((l) => `
    <li><b>${fmtDate(l.date)}</b> · ${esc(days[l.dayId] || l.dayId)}
      ${l.partial ? '<span class="badge">חלקי</span>' : ''}
      ${(l.entries || []).some((e) => e.painFlag) || (l.backPain ?? 0) > 3 ? '<span class="badge red">כאב</span>' : ''}
      <span class="muted">${(l.entries || []).length} תרגילים${l.finisherMinutes ? ` · ${l.finisherMinutes} דק' אירובי` : ''}${l.backPain !== undefined ? ` · גב ${l.backPain}/10` : ''}</span></li>`).join('');

  const exList = Object.entries(byEx)
    .sort((a, b) => b[1].lastDate.localeCompare(a[1].lastDate))
    .map(([id, b]) => {
      const top = Math.max(...b.last.sets.map((s) => s.weight ?? 0));
      return `<li><a href="#/history/${id}"><span>${esc(exercises[id]?.name || id)}</span>
        <span class="muted">${top ? fmtKg(top) : ''} · ${b.n} אימונים ‹</span></a></li>`;
    }).join('');

  root.innerHTML = `
    <div class="card"><h2>התקדמות לפי תרגיל</h2><ul class="link-list">${exList}</ul></div>
    <div class="card"><h2>אימונים אחרונים</h2><ul class="log-list">${recent}</ul></div>`;
}

function renderExerciseHistory(root, id) {
  const e = store.exercises[id];
  const { log } = store.user;
  const sessions = log
    .flatMap((l) => (l.entries || []).filter((en) => en.exerciseId === id).map((en) => ({ date: l.date, ...en })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const weighted = e?.weighted !== false && sessions.some((s) => s.sets.some((x) => x.weight));
  const points = sessions.map((s) => ({
    date: s.date,
    v: weighted ? Math.max(...s.sets.map((x) => x.weight ?? 0)) : s.sets.reduce((a, x) => a + (x.reps || 0), 0),
    reps: s.sets.map((x) => x.reps).join('/'),
    pain: s.painFlag,
  }));
  const rows = [...sessions].reverse().map((s) => `<tr><td>${fmtDate(s.date)}</td>
    <td>${s.sets.map((x) => (x.weight !== null && x.weight !== undefined ? `${x.weight}×${x.reps}` : x.reps)).join(', ')}</td>
    <td>${s.painFlag ? '⚠️' : ''}</td></tr>`).join('');
  root.innerHTML = `
    <a class="back" href="#/history">→ חזרה</a>
    <div class="card"><h2>${esc(e?.name || id)}</h2>
      <p class="muted">${weighted ? 'משקל מקסימלי לאימון (ק"ג)' : 'סך חזרות / יחידות לאימון'} · משקל עבודה נוכחי: ${fmtKg(store.getWeight(id))}</p>
      ${chart(points)}
    </div>
    <div class="card"><table class="hist"><thead><tr><th>תאריך</th><th>סטים</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** Minimal inline SVG line chart. Drawn LTR (time flows left→right) even in RTL UI. */
function chart(points) {
  if (points.length < 2) return '<p class="muted">הגרף יופיע אחרי שני אימונים לפחות.</p>';
  const W = 320, H = 170, P = { l: 34, r: 10, t: 12, b: 26 };
  const vs = points.map((p) => p.v);
  let min = Math.min(...vs), max = Math.max(...vs);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1;
  min = Math.max(0, Math.floor(min - pad)); max = Math.ceil(max + pad);
  const x = (i) => P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = (v) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const ticks = [min, (min + max) / 2, max].map((v) => `<text x="${P.l - 5}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text><line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/>`).join('');
  const labelIdx = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  const xl = labelIdx.map((i) => { const [, m, d] = points[i].date.split('-'); return `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${+d}/${+m}</text>`; }).join('');
  const dots = points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4" class="${p.pain ? 'pain' : ''}"><title>${p.date}: ${p.v} (${p.reps})</title></circle>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" dir="ltr" role="img" aria-label="גרף התקדמות">${ticks}<path d="${path}"/>${dots}${xl}</svg>`;
}
