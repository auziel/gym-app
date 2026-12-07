import { store, todayISO } from '../store.js';
import { photos } from '../photos.js';
import { esc, sheet, toast } from '../ui.js';
import { APP_VERSION } from '../version.js';

export function renderSettings(root) {
  const s = store.settings;
  const plan = store.plan;
  root.innerHTML = `
    <div class="card"><h2>Settings</h2>
      <label class="field">Default weight step
        <select data-a="step">${[1, 1.25, 2, 2.5, 5].map((v) => `<option ${v === s.weightStep ? 'selected' : ''} value="${v}">${v} kg</option>`).join('')}</select>
      </label>
      <p class="muted">Used by exercises without their own step (lateral raises and curls use 1 kg).</p>
    </div>
    <div class="card"><h2>Backup</h2>
      <p>Clearing browser data erases everything, so export a backup now and then.</p>
      <button class="btn primary wide" data-a="export">⬇ Export backup (JSON)</button>
      <label class="btn wide">⬆ Import plan or backup<input type="file" accept="application/json,.json" hidden data-a="import"></label>
      <p class="muted">Importing a plan replaces only the plan and exercises. Your log and weights are kept.</p>
    </div>
    <div class="card"><h2>Current plan</h2>
      <p>${esc(plan.name || 'Plan')} · version ${esc(plan.version)}</p>
      <button class="btn ghost wide" data-a="reset-plan">Reset to the default plan</button>
    </div>
    <div class="card"><h2>Install on Android</h2>
      <p>In Chrome: menu ⋮ → "Install app" / "Add to Home screen". The app works offline.</p>
    </div>
    <div class="card">
      <button class="btn danger-outline wide" data-a="reset-all">Delete all data</button>
      <p class="muted center">Version ${APP_VERSION}</p></div>`;

  root.querySelector('[data-a=step]').onchange = (e) => { store.saveSettings({ weightStep: Number(e.target.value) }); toast('Saved'); };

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
      sheet('Import failed', `<p>${esc(err.message)}</p>`, [{ label: 'Close', cls: 'ghost' }]);
      return;
    }
    if (kind === 'plan') {
      sheet('Import plan', `<p>Plan: <b>${esc(obj.plan.name || '')}</b> version ${esc(obj.plan.version)} · ${obj.plan.days.length} days.</p><p>Your log and weights are kept. An open workout (if any) will be discarded.</p>`, [
        { label: 'Import', cls: 'primary', run: () => { store.importPlan(obj); toast('Plan updated ✔'); renderSettings(root); } },
        { label: 'Cancel', cls: 'ghost' },
      ]);
    } else {
      sheet('Restore backup', `<p>The backup has ${obj.log.length} workouts. <b>All current data will be replaced</b> (your photos are kept).</p>`, [
        { label: 'Restore', cls: 'danger', run: () => { store.importBackup(obj); toast('Backup restored ✔'); renderSettings(root); } },
        { label: 'Cancel', cls: 'ghost' },
      ]);
    }
  };

  root.querySelector('[data-a=reset-plan]').onclick = () => sheet('Reset to the default plan?', '<p>Your log and weights are kept.</p>', [
    { label: 'Yes', cls: 'primary', run: () => { store.resetPlanToDefault(); renderSettings(root); toast('Done'); } },
    { label: 'Cancel', cls: 'ghost' },
  ]);

  root.querySelector('[data-a=reset-all]').onclick = () => sheet('Delete everything?', '<p>Log, weights, photos and settings will be permanently deleted. Export a backup first.</p>', [
    { label: 'Delete all', cls: 'danger', run: async () => { store.resetAll(); await photos.clear(); location.hash = '#/today'; location.reload(); } },
    { label: 'Cancel', cls: 'ghost' },
  ]);
}
