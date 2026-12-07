// localStorage-backed state. Plan/exercises are stored apart from user data (weights, log).
import { DEFAULT_EQUIPMENT, DEFAULT_EXERCISES, DEFAULT_PLAN } from './plan-default.js';

const K = {
  plan: 'gym.plan',          // { equipment, exercises, plan }
  user: 'gym.user',          // { weights, log, suggestions }
  settings: 'gym.settings',
  draft: 'gym.draft',
};

const DEFAULT_SETTINGS = { weightStep: 2.5, language: 'en' };

const read = (k, fallback) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const clone = (o) => JSON.parse(JSON.stringify(o));

export const store = {
  get planData() {
    let p = read(K.plan, null);
    // First run, or an older untouched built-in plan: switch to the current default.
    // Plans the user imported (not built-in) are never replaced.
    const oldV1 = p && p.plan?.version === 1 && p.exercises?.leg_curl && !p.exercises?.leg_extension;
    const isBuiltin = p && (p.plan?.builtin || /^Gradual return/.test(p.plan?.name || ''));
    const outdated = isBuiltin && (p.plan?.version || 0) < DEFAULT_PLAN.version;
    if (!p || oldV1 || outdated) {
      p = { equipment: DEFAULT_EQUIPMENT, exercises: clone(DEFAULT_EXERCISES), plan: clone(DEFAULT_PLAN) };
      write(K.plan, p);
      // Carry the bench-squat weight over to the full-depth Smith squat once.
      const u = read(K.user, null);
      if (u?.weights && u.weights.smith_box_squat != null && u.weights.smith_squat == null) {
        u.weights.smith_squat = u.weights.smith_box_squat;
        write(K.user, u);
      }
    }
    return p;
  },
  get plan() { return this.planData.plan; },
  get exercises() { return this.planData.exercises; },
  get equipment() { return this.planData.equipment; },

  get user() {
    const u = read(K.user, null) || {};
    return { weights: {}, log: [], suggestions: {}, ...u };
  },
  saveUser(u) { write(K.user, u); },
  updateUser(fn) { const u = this.user; fn(u); this.saveUser(u); return u; },

  get settings() { return { ...DEFAULT_SETTINGS, ...read(K.settings, {}) }; },
  saveSettings(patch) { write(K.settings, { ...this.settings, ...patch }); },

  get draft() { return read(K.draft, null); },
  saveDraft(d) { d ? write(K.draft, d) : localStorage.removeItem(K.draft); },

  getWeight(id) { const w = this.user.weights[id]; return w === undefined ? null : w; },
  setWeight(id, w) { this.updateUser((u) => { u.weights[id] = w; }); },

  exportAll() {
    const p = this.planData;
    const u = this.user;
    return {
      app: 'gym-app', exportedAt: new Date().toISOString(),
      equipment: p.equipment, exercises: p.exercises, plan: p.plan,
      weights: u.weights, log: u.log, suggestions: u.suggestions,
      settings: this.settings,
    };
  },

  /** Returns { kind: 'plan'|'backup', ... }; throws Error with a readable message on invalid input. */
  analyzeImport(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('The file is not valid JSON');
    if (!obj.plan || !Array.isArray(obj.plan.days)) throw new Error('Missing "plan.days" in the file');
    const exercises = obj.exercises || this.exercises;
    const missing = [];
    obj.plan.days.forEach((d) => (d.strength || []).forEach((s) => { if (!exercises[s.exerciseId]) missing.push(s.exerciseId); }));
    if (missing.length) throw new Error('Exercises not defined: ' + [...new Set(missing)].join(', '));
    return { kind: Array.isArray(obj.log) ? 'backup' : 'plan' };
  },

  importPlan(obj) {
    // Replaces ONLY plan + exercises (+ equipment if given). Weights and log untouched.
    const cur = this.planData;
    write(K.plan, {
      equipment: obj.equipment || cur.equipment,
      exercises: obj.exercises || cur.exercises,
      plan: obj.plan,
    });
    this.saveDraft(null);
  },

  importBackup(obj) {
    write(K.plan, { equipment: obj.equipment || DEFAULT_EQUIPMENT, exercises: obj.exercises || clone(DEFAULT_EXERCISES), plan: obj.plan });
    write(K.user, { weights: obj.weights || {}, log: obj.log || [], suggestions: obj.suggestions || {} });
    const { safetyAck, ...settings } = obj.settings || {};
    write(K.settings, { ...DEFAULT_SETTINGS, ...settings, language: 'en' });
    this.saveDraft(null);
  },

  resetPlanToDefault() {
    write(K.plan, { equipment: DEFAULT_EQUIPMENT, exercises: clone(DEFAULT_EXERCISES), plan: clone(DEFAULT_PLAN) });
  },

  resetAll() {
    Object.values(K).forEach((k) => localStorage.removeItem(k));
  },
};

export const todayISO = (d = new Date()) => {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
