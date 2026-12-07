// Default program (version 2) and exercise library.
// Plan imports replace `plan` and `exercises`; user weights and log are keyed by exerciseId and kept.

const yt = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q + ' proper form');

const ex = (id, o) => [id, { restSeconds: 75, unit: 'reps', perSide: false, weighted: true, alternates: [], ...o, videoUrl: o.videoUrl || yt(o.name) }];

export const DEFAULT_EQUIPMENT = ['kettlebell', 'dumbbells', 'leg_extension', 'smith', 'cable', 'stepper', 'treadmill', 'bench'];

export const DEFAULT_EXERCISES = Object.fromEntries([
  ex('chest_press', { name: 'Chest press (Smith or dumbbells on bench)', muscleGroup: 'chest', equipment: ['dumbbells', 'bench', 'smith'], restSeconds: 90,
    cue: 'Feet flat, shoulder blades squeezed together, press up and lower slowly to chest level.', alternates: ['cable_fly'] }),
  ex('cable_row_one_arm', { name: 'Half-kneeling one-arm cable row', muscleGroup: 'back', equipment: ['cable'], perSide: true,
    cue: 'Torso tall and square, pull the elbow back to your ribs without twisting.', alternates: ['chest_supported_row'] }),
  ex('shoulder_press_seated', { name: 'Seated shoulder press (back supported)', muscleGroup: 'shoulders', equipment: ['dumbbells', 'bench'], restSeconds: 90,
    cue: 'Back against the pad, brace your abs, press overhead and lower to shoulder height.', alternates: ['lateral_raise'] }),
  ex('face_pull', { name: 'Cable face pull', muscleGroup: 'shoulders', equipment: ['cable'], restSeconds: 60,
    cue: 'Rope at face height, pull toward your forehead with elbows high and squeeze the upper back.', alternates: ['lateral_raise'] }),
  ex('pallof_press', { name: 'Pallof press', muscleGroup: 'core', equipment: ['cable'], perSide: true, restSeconds: 60,
    cue: 'Stand side-on to the cable, press hands straight out, hold 2 s, and don\'t let the torso rotate.', alternates: ['dead_bug', 'side_plank'] }),
  ex('goblet_squat_box', { name: 'Kettlebell goblet squat to bench', muscleGroup: 'legs', equipment: ['kettlebell', 'bench'], restSeconds: 90,
    cue: 'Hold the bell at your chest, sit back until you touch the bench, stand up through your heels.', alternates: ['smith_box_squat', 'step_up'] }),
  ex('hip_thrust_db', { name: 'Dumbbell hip thrust', muscleGroup: 'glutes', equipment: ['dumbbells', 'bench'],
    cue: 'Upper back on the bench, dumbbell on hips, drive up until shoulders-hips-knees form a line.', alternates: ['hip_thrust_smith', 'glute_bridge'] }),
  ex('leg_extension', { name: 'Leg extension machine', muscleGroup: 'legs', equipment: ['leg_extension'], restSeconds: 60,
    cue: 'Pad on the lower shins, straighten the legs, pause at the top, lower slowly; no swinging.', alternates: ['goblet_squat_box', 'step_up'] }),
  ex('suitcase_carry', { name: 'Kettlebell suitcase carry', muscleGroup: 'core', equipment: ['kettlebell'], unit: 'm', perSide: true, restSeconds: 60,
    cue: 'Bell in one hand, stand tall without leaning to the side, walk with short steady steps.', alternates: ['farmer_carry'] }),
  ex('dead_bug', { name: 'Dead bug', muscleGroup: 'core', equipment: [], perSide: true, weighted: false, restSeconds: 45,
    cue: 'On your back, arms up, knees at 90°; slowly extend opposite arm and leg, keeping the low back on the floor.', alternates: ['bird_dog'] }),
  ex('side_plank', { name: 'Side plank', muscleGroup: 'core', equipment: [], unit: 's', perSide: true, weighted: false, restSeconds: 45,
    cue: 'Elbow under shoulder, lift hips so the body is one straight line; knees down is an easier option.', alternates: ['pallof_press', 'bird_dog'] }),
  ex('lat_pulldown_one_arm', { name: 'One-arm cable lat pulldown', muscleGroup: 'back', equipment: ['cable'],
    cue: 'Pull the elbow down toward your hip, keep the shoulder away from your ear.', alternates: ['cable_row_one_arm'] }),
  ex('chest_supported_row', { name: 'Chest-supported dumbbell row', muscleGroup: 'back', equipment: ['dumbbells', 'bench'],
    cue: 'Chest on an incline bench, let the arms hang, row the elbows back and squeeze the shoulder blades.', alternates: ['cable_row_one_arm'] }),
  ex('cable_fly', { name: 'Cable crossover (or dumbbell press)', muscleGroup: 'chest', equipment: ['cable'], restSeconds: 60,
    cue: 'Small step forward, slight bend in the elbows, bring hands together in front of the chest.', alternates: ['chest_press'] }),
  ex('lateral_raise', { name: 'Dumbbell lateral raise', muscleGroup: 'shoulders', equipment: ['dumbbells'], restSeconds: 60, weightStep: 1,
    cue: 'Light weights, raise arms out to shoulder height, lower slowly; no swinging.', alternates: ['face_pull'] }),
  ex('farmer_carry', { name: 'Dumbbell farmer carry', muscleGroup: 'core', equipment: ['dumbbells'], unit: 'm', restSeconds: 60,
    cue: 'Dumbbell in each hand, shoulders back, stand tall and walk calmly.', alternates: ['suitcase_carry'] }),
  ex('hip_thrust_smith', { name: 'Smith machine hip thrust', muscleGroup: 'glutes', equipment: ['smith', 'bench'], restSeconds: 90,
    cue: 'Padded bar across the hips, upper back on the bench, drive up and pause briefly at the top.', alternates: ['hip_thrust_db', 'glute_bridge'] }),
  ex('cable_pull_through', { name: 'Cable pull-through', muscleGroup: 'glutes', equipment: ['cable'],
    cue: 'Back to a low cable, rope between the legs, hinge hips back with a flat back, stand up by squeezing glutes.', alternates: ['glute_bridge', 'hip_thrust_db'] }),
  ex('smith_box_squat', { name: 'Smith machine squat to bench', muscleGroup: 'legs', equipment: ['smith', 'bench'], restSeconds: 90,
    cue: 'Light weight, feet slightly in front of the bar, sit to the bench under control and stand back up.', alternates: ['goblet_squat_box', 'step_up'] }),
  ex('bird_dog', { name: 'Bird dog', muscleGroup: 'core', equipment: [], perSide: true, weighted: false, restSeconds: 45,
    cue: 'On all fours, reach opposite arm and leg out long, hold 2 s, keep the hips level.', alternates: ['dead_bug'] }),
  ex('cat_camel', { name: 'Cat-camel', muscleGroup: 'mobility', equipment: [], weighted: false, restSeconds: 0,
    cue: 'On all fours, slowly round your back up, then gently let it sag and lift your head; move with your breath.', alternates: [] }),
  ex('db_reverse_lunge', { name: 'Dumbbell reverse lunge', muscleGroup: 'legs', equipment: ['dumbbells'], perSide: true,
    cue: 'Dumbbells at your sides, step back, lower the back knee toward the floor, push through the front heel to stand.', alternates: ['step_up', 'goblet_squat_box'] }),
  ex('cable_glute_kickback', { name: 'Cable glute kickback', muscleGroup: 'glutes', equipment: ['cable'], perSide: true, restSeconds: 45,
    cue: 'Ankle strap on a low cable, hold the frame, kick the leg straight back by squeezing the glute; keep the back still.', alternates: ['glute_bridge', 'hip_thrust_db'] }),
  ex('smith_squat', { name: 'Smith machine squat', muscleGroup: 'legs', equipment: ['smith'], restSeconds: 90,
    cue: 'Feet shoulder-width, slightly in front of the bar, squat as deep as you can with a neutral back, drive up through the whole foot.', alternates: ['goblet_squat_box', 'db_reverse_lunge'] }),
  // extras & alternates
  ex('glute_bridge', { name: 'Glute bridge', muscleGroup: 'glutes', equipment: [], weighted: false, restSeconds: 60,
    cue: 'On your back, knees bent, lift the hips to a straight line and pause at the top.', alternates: ['hip_thrust_db'] }),
  ex('step_up', { name: 'Low step-up', muscleGroup: 'legs', equipment: ['bench', 'dumbbells'], perSide: true, restSeconds: 60,
    cue: 'Low step, push through the heel of the top foot, stand tall at the top, step down slowly.', alternates: ['goblet_squat_box'] }),
  ex('smith_calf_raise', { name: 'Smith machine calf raise', muscleGroup: 'legs', equipment: ['smith'], restSeconds: 45,
    cue: 'Rise all the way onto your toes, lower slowly.', alternates: [] }),
  ex('triceps_pushdown', { name: 'Cable triceps pushdown', muscleGroup: 'arms', equipment: ['cable'], restSeconds: 45,
    cue: 'Elbows pinned to your sides, only the forearms move.', alternates: [] }),
  ex('db_curl', { name: 'Dumbbell biceps curl', muscleGroup: 'arms', equipment: ['dumbbells'], restSeconds: 45, weightStep: 1,
    cue: 'Elbows at your sides, curl up without swinging, lower slowly.', alternates: [] }),
  ex('kb_rdl', { name: 'Light kettlebell RDL (to knee height)', muscleGroup: 'legs', equipment: ['kettlebell'], restSeconds: 90,
    cue: 'From week 5. Hinge at the hips with a flat back, lower the bell to knee height, stand up tall.', alternates: ['cable_pull_through'] }),
]);

export const OPTIONAL_EXTRAS = ['step_up', 'smith_calf_raise', 'triceps_pushdown', 'db_curl'];

/** Warm-up mobility moves shown (with images) after the warm-up cardio. */
export const WARMUP_MOBILITY = [
  { exerciseId: 'bird_dog', reps: '5 per side' },
  { exerciseId: 'cat_camel', reps: '8 slow reps' },
];

const s = (exerciseId, sets, reps) => ({ exerciseId, sets, reps: String(reps) });

export const DEFAULT_PLAN = {
  version: 3,
  name: 'Gradual return – v3',
  builtin: true,
  extras: OPTIONAL_EXTRAS,
  warmupMobility: WARMUP_MOBILITY,
  days: [
    {
      id: 'day1', dayOfWeek: 0, title: 'Upper – Push',
      warmup: { type: 'treadmill', minutes: 5 },
      strength: [s('chest_press', 3, 10), s('cable_row_one_arm', 3, 12), s('shoulder_press_seated', 3, 10), s('face_pull', 3, 15), s('pallof_press', 3, 10)],
      finisher: { type: 'treadmill_incline', minutes: 10, incline: '3-8%' },
    },
    {
      id: 'day2', dayOfWeek: 1, title: 'Lower',
      warmup: { type: 'stepper', minutes: 5 },
      strength: [s('goblet_squat_box', 3, 10), s('hip_thrust_db', 3, 12), s('leg_extension', 3, 12), s('suitcase_carry', 3, 20), s('dead_bug', 3, 8), s('side_plank', 2, 25)],
      finisher: { type: 'treadmill_incline', minutes: 10, incline: '3-8%' },
    },
    {
      id: 'day3', dayOfWeek: 2, title: 'Upper – Pull',
      warmup: { type: 'treadmill', minutes: 5 },
      strength: [s('lat_pulldown_one_arm', 3, 12), s('chest_supported_row', 3, 10), s('cable_fly', 3, 12), s('lateral_raise', 3, 12), s('farmer_carry', 3, 30)],
      finisher: { type: 'stepper', minutes: 10 },
    },
    {
      id: 'day4', dayOfWeek: 3, title: 'Lower',
      warmup: { type: 'stepper', minutes: 5 },
      strength: [s('leg_extension', 3, 12), s('db_reverse_lunge', 3, 10), s('cable_glute_kickback', 3, 12), s('smith_squat', 3, 10), s('side_plank', 2, 20), s('bird_dog', 2, 8)],
      finisher: { type: 'treadmill_incline', minutes: 10, maxMinutes: 15, incline: '3-8%' },
    },
  ],
};

export const STAGE_INFO = {
  treadmill: { name: 'Treadmill walk', note: 'Easy pace, stand upright, don\'t hold the handrails.' },
  treadmill_incline: { name: 'Incline treadmill walk', note: 'Incline 3–8%, a pace where you can still talk in full sentences, hands off the rails.' },
  stepper: { name: 'Stepper', note: 'Upright torso, don\'t lean on your hands, conversational pace.' },
};
