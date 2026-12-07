# gym-app – מעקב אימוני כוח (PWA)

A personal, mobile-first PWA in Hebrew (RTL) for a gradual return to strength training. It needs no backend: the data stays on the phone (localStorage plus IndexedDB for photos), and it works offline.

> ⚠️ This is a general program, not medical advice. Get clearance from a doctor or physiotherapist before returning to training.

## Features
- **Today's workout** picked by weekday (Sun–Wed: upper / lower / upper / lower), with a manual day selector. Thu–Sat shows a rest card.
- **Staged workout flow**: warm-up (timer, bird dog and cat-camel) → one exercise per screen → finisher cardio (skippable) → summary with a back-pain score.
- **Exercise screen**: target sets × reps, working weight with − / + buttons (or tap the number to type it), a check mark per set with optional actual reps, a two-pose illustration (start / end), a YouTube link, your own photo from the gallery, and a technique cue.
- **"Back pain" button**: shows the safety guidance and offers to cut the weight by 20%, swap the exercise for a gentler alternative, or skip it for today.
- **Rest timer** starts automatically after each set and vibrates and beeps at the end. The screen stays awake during a workout.
- **Progression**:
  - Week = weeks since the first logged workout.
  - Weeks 3+: one extra set on leg and core exercises.
  - Week 5+: the light kettlebell RDL note appears only if no back pain was reported in the last 2 weeks.
  - The finisher grows by 2 min per week, up to 20 min.
  - When every set hits the top of the rep range, the next session suggests +2.5–5%. You confirm it before it applies.
- **History**: per-exercise progress chart and a session table. Pain reports are marked.
- **Backup**: export everything to JSON, then import either a full backup or a new plan file.

## Install on Android
1. Serve the repo with GitHub Pages: **Settings → Pages → Deploy from branch → `main` / root**.
   - Pages on a **private** repo needs a paid GitHub plan (Pro/Team). On a free plan, make the repo public first. It contains no personal data, because all data lives on the phone.
2. Open `https://<user>.github.io/gym-app/` in Chrome on the phone.
3. Menu ⋮ → **Install app** (or **Add to Home screen**).

Local run: `python3 -m http.server` in the repo root, then open http://localhost:8000.

## Updating the plan
Edit a copy of [`plans/plan-v1.json`](plans/plan-v1.json), bump `plan.version`, and import it via **Settings → Import**.

A plan file has `plan` (+ optional `exercises`, `equipment`) and **no `log`**. Importing a plan:
- replaces only `plan` and `exercises`
- keeps working weights and the log; weights are keyed by `exerciseId`, so exercises that stay in the new plan keep their weight
- is rejected if a day references an `exerciseId` that isn't defined

The data model is described below. A file that contains `log` is treated as a full backup and replaces everything; you're asked to confirm first.

### Exercise fields
| field | meaning |
|---|---|
| `name` | Hebrew display name |
| `nameEn` | used for the YouTube search link |
| `muscleGroup` | `legs`, `glutes` and `core` get the extra set from week 3 |
| `unit` | `reps`, `m` (carries), `s` (holds) |
| `perSide` | shows "לכל צד" (per side) |
| `weighted` | `false` hides the weight control and progression |
| `restSeconds` | rest-timer length |
| `weightStep` | optional; defaults to the setting (2.5 kg) |
| `alternates` | exercise ids offered by the "Back pain" swap |
| `videoUrl` | "How to" link |
| `svg` | optional custom illustration: an SVG string or `{ "start": "<svg…>", "end": "<svg…>" }`. Built-in illustrations exist for every default exercise id. |

## Files
- `index.html`, `css/app.css`: app shell
- `js/app.js`: router and safety screen
- `js/store.js`: storage
- `js/photos.js`: IndexedDB photos
- `js/plan-default.js`: program v1
- `js/illustrations.js`: SVG poses
- `js/progression.js`: progression rules
- `js/views/*`: screens and timers
- `sw.js`: offline cache. **Bump `CACHE` in `sw.js` and `APP_VERSION` in `js/version.js` on every change** so installed apps update.

## Open items
- Confirm a bench is available. The goblet squat, hip thrust and chest-supported row assume one.
- Working weights start empty ("light – set at the first session").
- Day 4 "side plank 2×8 per side" is implemented as **2 × 20 s** per side, because a plank is a timed hold.
