# gym-app – Workout Tracker (PWA)

A personal, mobile-first progressive web app for gym strength workouts. It needs no backend and no database: data stays on the phone (localStorage, plus IndexedDB for photos) and the app works offline.

## Features
- **Today's workout** picked by weekday (Sun–Wed: Upper / Lower / Upper / Lower), with a manual day selector. Thu–Sat shows a rest card.
- **Staged workout flow**:
  - warm-up cardio with a timer
  - bird dog and cat-camel, each with start/end images and a tip
  - one exercise per screen
  - optional finisher cardio
  - summary
- **Exercise screen**:
  - target sets × reps
  - working weight with − / + buttons (tap the number to type it)
  - a check mark per set, with optional actual reps
  - start/end illustration and a one-line tip
  - "▶ How to" opens a YouTube search; "📷 My photo" replaces the illustration with your own picture
- **Swap / Skip**: replace an exercise with an alternative (e.g. when a machine is busy), or skip it for today.
- **Rest timer** starts after each set and vibrates and beeps at the end. The screen stays awake during a workout.
- **Progression**:
  - Week = weeks since the first logged workout.
  - Weeks 3+: one extra set on leg and core exercises.
  - Week 5+: a note suggests an optional light kettlebell RDL.
  - The finisher grows by 2 min per week, up to 20 min.
  - When every set hits the top of the rep range, the next session suggests +2.5–5%. You confirm it before it applies.
- **History**: per-exercise progress chart and a session table.
- **Backup**: export everything to JSON, then import either a full backup or a new plan file.

## Install on Android
1. In the repo: **Settings → Pages → Deploy from branch → `main` / root**.
2. Open `https://auziel.github.io/gym-app/` in Chrome on the phone.
3. Menu ⋮ → **Install app** (or **Add to Home screen**).

Local run: `python3 -m http.server` in the repo root, then open http://localhost:8000.

## Updating the plan
Edit a copy of [`plans/plan-v3.json`](plans/plan-v3.json), bump `plan.version`, and import it via **Settings → Import**.

A plan file has `plan` (+ optional `exercises`, `equipment`) and **no `log`**. Importing a plan:
- replaces only `plan` and `exercises`
- keeps working weights and the log; weights are keyed by `exerciseId`, so exercises that stay in the new plan keep their weight
- is rejected if a day references an `exerciseId` that isn't defined

A file that contains `log` is treated as a full backup and replaces everything; you're asked to confirm first.

### Plan fields
| field | meaning |
|---|---|
| `days[]` | `id`, `dayOfWeek` (0 = Sunday), `title`, `warmup {type, minutes}`, `strength [{exerciseId, sets, reps}]`, `finisher {type, minutes, incline}` |
| `warmupMobility[]` | moves shown after the warm-up cardio: `{exerciseId, reps}` |
| `extras[]` | optional exercise ids offered on the Today screen |

### Exercise fields
| field | meaning |
|---|---|
| `name` | display name, also used for the YouTube search link |
| `cue` | one-line tip shown under the images |
| `muscleGroup` | `legs`, `glutes` and `core` get the extra set from week 3 |
| `unit` | `reps`, `m` (carries), `s` (holds) |
| `perSide` | shows "per side" |
| `weighted` | `false` hides the weight control and progression |
| `restSeconds` | rest-timer length |
| `weightStep` | optional; defaults to the setting (2.5 kg) |
| `alternates` | exercise ids offered by Swap / Skip |
| `videoUrl` | "How to" link |
| `svg` | optional custom illustration: an SVG string or `{ "start": "<svg…>", "end": "<svg…>" }`. Built-in illustrations exist for every default exercise id. |

## Files
- `index.html`, `css/app.css`: app shell
- `js/app.js`: router
- `js/store.js`: storage and plan migration (an untouched built-in plan is upgraded automatically; imported plans are never overwritten)
- `js/photos.js`: IndexedDB photos
- `js/plan-default.js`: default program and exercise library
- `js/illustrations.js`: SVG poses
- `js/progression.js`: progression rules
- `js/views/*`: screens and timers
- `sw.js`: offline cache. **Bump `CACHE` in `sw.js` and `APP_VERSION` in `js/version.js` on every change** so installed apps update.

## Notes
- Leg machine: **leg extension**, used on Day 2 and Day 4.
- Wednesday: leg extension, dumbbell reverse lunge, cable glute kickback (no load on the back), full-depth Smith machine squat, side plank 2 × 20 s per side, bird dog.
- Working weights start empty ("Light – set now").
