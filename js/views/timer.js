// Rest timer overlay (global) + countdown helper for warm-up/finisher stages.
import { fmtTime } from '../ui.js';

let audioCtx;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35].forEach((t) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.4, audioCtx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.25);
      o.connect(g).connect(audioCtx.destination);
      o.start(audioCtx.currentTime + t);
      o.stop(audioCtx.currentTime + t + 0.3);
    });
  } catch { /* no audio */ }
}

export function alarm() {
  if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 300]);
  beep();
}

/** Call from a user gesture so iOS/Chrome allow audio later. */
export function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* ignore */ }
}

// ---------- wake lock ----------
let wakeLock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { /* not supported / denied */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && localStorage.getItem('gym.draft')) keepAwake(true);
});

// ---------- rest timer ----------
let rest = null; // { end, total, el, iv }

export function startRest(seconds, label = 'Rest') {
  stopRest();
  const el = document.createElement('div');
  el.className = 'rest';
  el.innerHTML = `
    <div class="rest-ring"><div class="rest-fill"></div></div>
    <div class="rest-main"><div class="rest-label">${label}</div><div class="rest-time">${fmtTime(seconds)}</div></div>
    <button class="btn small" data-a="plus">+15 s</button>
    <button class="btn small ghost" data-a="skip">Skip</button>`;
  document.body.appendChild(el);
  rest = { end: Date.now() + seconds * 1000, total: seconds, el };
  el.querySelector('[data-a=plus]').onclick = () => { rest.end += 15000; rest.total += 15; tick(); };
  el.querySelector('[data-a=skip]').onclick = stopRest;
  rest.iv = setInterval(tick, 250);
  tick();
}

function tick() {
  if (!rest) return;
  const left = (rest.end - Date.now()) / 1000;
  rest.el.querySelector('.rest-time').textContent = fmtTime(left);
  rest.el.querySelector('.rest-fill').style.width = `${Math.max(0, Math.min(100, (1 - left / rest.total) * 100))}%`;
  if (left <= 0) {
    alarm();
    rest.el.classList.add('done');
    rest.el.querySelector('.rest-label').textContent = 'Time\'s up – next set!';
    clearInterval(rest.iv);
    const el = rest.el;
    rest = null;
    setTimeout(() => el.remove(), 4000);
  }
}

export function stopRest() {
  if (!rest) return;
  clearInterval(rest.iv);
  rest.el.remove();
  rest = null;
}

// ---------- stage countdown (warm-up / finisher) ----------
/** Mount a start/pause countdown into `host`. State kept in `state` object ({remaining, running}). */
export function mountCountdown(host, state, onDone) {
  let iv = null;
  let last = 0;
  const render = () => {
    host.querySelector('.cd-time').textContent = fmtTime(state.remaining);
    host.querySelector('.cd-btn').textContent = state.running ? 'Pause' : state.remaining < state.total ? 'Resume' : 'Start timer';
  };
  const loop = () => {
    const now = Date.now();
    state.remaining -= (now - last) / 1000;
    last = now;
    if (state.remaining <= 0) {
      state.remaining = 0;
      state.running = false;
      clearInterval(iv);
      alarm();
      onDone?.();
    }
    render();
  };
  host.innerHTML = `<div class="cd-time big-time"></div><button class="btn cd-btn"></button>`;
  host.querySelector('.cd-btn').onclick = () => {
    unlockAudio();
    state.running = !state.running;
    if (state.running) { last = Date.now(); iv = setInterval(loop, 250); } else clearInterval(iv);
    render();
  };
  render();
  return () => clearInterval(iv);
}
