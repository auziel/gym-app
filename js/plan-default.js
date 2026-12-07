// Default program (version 1) and exercise library.
// Plan imports replace `plan` and `exercises`; user weights and log are keyed by exerciseId and kept.

const yt = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q + ' proper form');

const ex = (id, o) => [id, { restSeconds: 75, unit: 'reps', perSide: false, weighted: true, alternates: [], ...o, videoUrl: o.videoUrl || yt(o.nameEn) }];

export const DEFAULT_EQUIPMENT = ['kettlebell', 'dumbbells', 'leg_curl', 'smith', 'cable', 'stepper', 'treadmill', 'bench'];

export const DEFAULT_EXERCISES = Object.fromEntries([
  ex('chest_press', { name: 'לחיצת חזה – סמית\' או משקולות על ספסל', nameEn: 'Dumbbell bench press', muscleGroup: 'chest', equipment: ['dumbbells', 'bench', 'smith'],
    cue: 'כפות רגליים על הרצפה, שכמות מקורבות, גב תחתון במנח טבעי (לא קשת מוגזמת).', alternates: ['cable_fly'], restSeconds: 90 }),
  ex('cable_row_one_arm', { name: 'חתירה בכבל ביד אחת, בכריעה על ברך', nameEn: 'Half kneeling single arm cable row', muscleGroup: 'back', equipment: ['cable'], perSide: true,
    cue: 'גו זקוף, אגן ישר, משוך את המרפק לאחור בלי לסובב את הגו.', alternates: ['chest_supported_row'] }),
  ex('shoulder_press_seated', { name: 'לחיצת כתפיים בישיבה עם גב נתמך', nameEn: 'Seated dumbbell shoulder press back support', muscleGroup: 'shoulders', equipment: ['dumbbells', 'bench'],
    cue: 'גב צמוד למשענת, בטן מכווצת. לא לקמר את הגב התחתון.', alternates: ['lateral_raise'], restSeconds: 90 }),
  ex('face_pull', { name: 'פייס-פול בכבל', nameEn: 'Cable face pull', muscleGroup: 'shoulders', equipment: ['cable'], restSeconds: 60,
    cue: 'משוך את החבל לכיוון הפנים, מרפקים גבוהים, סיבוב כתפיים החוצה.', alternates: ['lateral_raise'] }),
  ex('pallof_press', { name: 'פאלוף פרס', nameEn: 'Pallof press', muscleGroup: 'core', equipment: ['cable'], perSide: true, restSeconds: 60,
    cue: 'עמוד בצד לכבל, דחוף ידיים קדימה והחזק 2 שניות. אל תיתן לגו להסתובב.', alternates: ['dead_bug', 'side_plank'] }),
  ex('goblet_squat_box', { name: 'סקוואט גביע עם קטלבל לספסל', nameEn: 'Goblet box squat kettlebell', muscleGroup: 'legs', equipment: ['kettlebell', 'bench'], restSeconds: 90,
    cue: 'קטלבל צמוד לחזה, שב לאחור עד מגע קל בספסל, גב ישר, קום דרך העקבים.', alternates: ['smith_box_squat', 'step_up'] }),
  ex('hip_thrust_db', { name: 'הרמת אגן (היפ-ת\'ראסט) עם משקולת', nameEn: 'Dumbbell hip thrust', muscleGroup: 'glutes', equipment: ['dumbbells', 'bench'],
    cue: 'שכמות על הספסל, סנטר לחזה, הרם עד קו ישר כתפיים-ברכיים. לא לקמר את הגב בסוף.', alternates: ['hip_thrust_smith', 'glute_bridge'] }),
  ex('leg_curl', { name: 'כפיפת ברכיים במכונה', nameEn: 'Leg curl machine', muscleGroup: 'legs', equipment: ['leg_curl'], restSeconds: 60,
    cue: 'תנועה איטית ומבוקרת, אגן צמוד לריפוד. בלי תנופה.', alternates: ['glute_bridge'] }),
  ex('suitcase_carry', { name: 'הליכת מזוודה עם קטלבל', nameEn: 'Kettlebell suitcase carry', muscleGroup: 'core', equipment: ['kettlebell'], unit: 'm', perSide: true, restSeconds: 60,
    cue: 'קטלבל ביד אחת, גו זקוף ולא נוטה לצד. צעדים קצרים ושקטים.', alternates: ['farmer_carry'] }),
  ex('dead_bug', { name: 'דד-באג', nameEn: 'Dead bug exercise', muscleGroup: 'core', equipment: [], perSide: true, weighted: false, restSeconds: 45,
    cue: 'גב תחתון צמוד לרצפה כל הזמן. יד ורגל נגדיות מתרחקות לאט, נשיפה ארוכה.', alternates: ['bird_dog'] }),
  ex('side_plank', { name: 'פלאנק צידי', nameEn: 'Side plank', muscleGroup: 'core', equipment: [], unit: 's', perSide: true, weighted: false, restSeconds: 45,
    cue: 'מרפק מתחת לכתף, גוף בקו ישר. אפשר על הברכיים בהתחלה.', alternates: ['pallof_press', 'bird_dog'] }),
  ex('lat_pulldown_one_arm', { name: 'משיכת כבל עליון ביד אחת', nameEn: 'Single arm cable lat pulldown', muscleGroup: 'back', equipment: ['cable'],
    cue: 'משוך את המרפק לכיוון הירך, כתף רחוקה מהאוזן. גו יציב.', alternates: ['cable_row_one_arm'] }),
  ex('chest_supported_row', { name: 'חתירה עם משקולות בשכיבה על ספסל משופע', nameEn: 'Chest supported dumbbell row', muscleGroup: 'back', equipment: ['dumbbells', 'bench'],
    cue: 'חזה צמוד לספסל (מוריד עומס מהגב התחתון), משוך מרפקים לאחור וקרב שכמות.', alternates: ['cable_row_one_arm'] }),
  ex('cable_fly', { name: 'קרוס-אובר בכבלים (או לחיצה עם משקולות)', nameEn: 'Cable crossover', muscleGroup: 'chest', equipment: ['cable'], restSeconds: 60,
    cue: 'צעד קטן קדימה, בטן מכווצת, מרפקים מעט כפופים. לחבר ידיים מול החזה.', alternates: ['chest_press'] }),
  ex('lateral_raise', { name: 'הרחקת כתפיים לצדדים', nameEn: 'Dumbbell lateral raise', muscleGroup: 'shoulders', equipment: ['dumbbells'], restSeconds: 60, weightStep: 1,
    cue: 'משקל קל, הרם עד גובה כתפיים, בלי תנופה מהגב.', alternates: ['face_pull'] }),
  ex('farmer_carry', { name: 'הליכת חקלאי עם משקולות', nameEn: 'Dumbbell farmer carry', muscleGroup: 'core', equipment: ['dumbbells'], unit: 'm', restSeconds: 60,
    cue: 'משקולת בכל יד, כתפיים לאחור, גו זקוף, הליכה רגועה.', alternates: ['suitcase_carry'] }),
  ex('hip_thrust_smith', { name: 'הרמת אגן בסמית\'', nameEn: 'Smith machine hip thrust', muscleGroup: 'glutes', equipment: ['smith', 'bench'], restSeconds: 90,
    cue: 'מוט על האגן עם ריפוד, שכמות על הספסל, עצירה קצרה למעלה. בלי קשת בגב.', alternates: ['hip_thrust_db', 'glute_bridge'] }),
  ex('cable_pull_through', { name: 'פול-ת\'רו בכבל', nameEn: 'Cable pull through', muscleGroup: 'glutes', equipment: ['cable'],
    cue: 'גב לכבל, ציר מהירכיים (ישבן לאחור), גב ישר, עמידה דרך כיווץ עכוז.', alternates: ['glute_bridge', 'hip_thrust_db'] }),
  ex('smith_box_squat', { name: 'סקוואט בסמית\' לספסל, רגליים מעט קדימה', nameEn: 'Smith machine box squat', muscleGroup: 'legs', equipment: ['smith', 'bench'], restSeconds: 90,
    cue: 'משקל קל. רגליים מעט לפני המוט, שב לספסל בשליטה, גב ישר.', alternates: ['goblet_squat_box', 'step_up'] }),
  ex('bird_dog', { name: 'בירד-דוג', nameEn: 'Bird dog exercise', muscleGroup: 'core', equipment: [], perSide: true, weighted: false, restSeconds: 45,
    cue: 'על שש: יד ורגל נגדיות מתרחקות, אגן לא מסתובב. החזק 2 שניות.', alternates: ['dead_bug'] }),
  // extras & alternates
  ex('glute_bridge', { name: 'גשר עכוז על הרצפה', nameEn: 'Glute bridge', muscleGroup: 'glutes', equipment: [], weighted: false, restSeconds: 60,
    cue: 'שכיבה על הגב, ברכיים כפופות, הרם אגן עד קו ישר. עצירה קצרה למעלה.', alternates: ['hip_thrust_db'] }),
  ex('step_up', { name: 'עלייה על מדרגה נמוכה', nameEn: 'Low step up', muscleGroup: 'legs', equipment: ['bench', 'dumbbells'], perSide: true, restSeconds: 60,
    cue: 'מדרגה נמוכה, דחיפה דרך העקב של הרגל העליונה, גו זקוף.', alternates: ['goblet_squat_box'] }),
  ex('smith_calf_raise', { name: 'הרמות עקבים בסמית\'', nameEn: 'Smith machine calf raise', muscleGroup: 'legs', equipment: ['smith'], restSeconds: 45,
    cue: 'עלייה מלאה על הבהונות, ירידה איטית.', alternates: [] }),
  ex('triceps_pushdown', { name: 'פשיטת מרפקים בכבל', nameEn: 'Cable triceps pushdown', muscleGroup: 'arms', equipment: ['cable'], restSeconds: 45,
    cue: 'מרפקים צמודים לגוף, רק האמה זזה.', alternates: [] }),
  ex('db_curl', { name: 'כפיפת מרפקים עם משקולות', nameEn: 'Dumbbell biceps curl', muscleGroup: 'arms', equipment: ['dumbbells'], restSeconds: 45, weightStep: 1,
    cue: 'מרפקים צמודים, בלי תנופה מהגב.', alternates: [] }),
  ex('kb_rdl', { name: 'דדליפט רומני קל עם קטלבל (עד גובה הברך)', nameEn: 'Kettlebell romanian deadlift', muscleGroup: 'legs', equipment: ['kettlebell'], restSeconds: 90,
    cue: 'רק משבוע 5 ורק אם הגב שקט. ציר מהירכיים, גב ישר, ירידה עד הברך בלבד.', alternates: ['cable_pull_through'] }),
]);

export const OPTIONAL_EXTRAS = ['step_up', 'smith_calf_raise', 'triceps_pushdown', 'db_curl'];

const s = (exerciseId, sets, reps) => ({ exerciseId, sets, reps: String(reps) });

export const DEFAULT_PLAN = {
  version: 1,
  name: 'חזרה הדרגתית – גרסה 1',
  extras: OPTIONAL_EXTRAS,
  days: [
    {
      id: 'day1', dayOfWeek: 0, title: 'עליון – דחיקה',
      warmup: { type: 'treadmill', minutes: 5 },
      strength: [s('chest_press', 3, 10), s('cable_row_one_arm', 3, 12), s('shoulder_press_seated', 3, 10), s('face_pull', 3, 15), s('pallof_press', 3, 10)],
      finisher: { type: 'treadmill_incline', minutes: 10, incline: '3-8%' },
    },
    {
      id: 'day2', dayOfWeek: 1, title: 'תחתון',
      warmup: { type: 'stepper', minutes: 5 },
      strength: [s('goblet_squat_box', 3, 10), s('hip_thrust_db', 3, 12), s('leg_curl', 3, 12), s('suitcase_carry', 3, 20), s('dead_bug', 3, 8), s('side_plank', 2, 25)],
      finisher: { type: 'treadmill_incline', minutes: 10, incline: '3-8%' },
    },
    {
      id: 'day3', dayOfWeek: 2, title: 'עליון – משיכה',
      warmup: { type: 'treadmill', minutes: 5 },
      strength: [s('lat_pulldown_one_arm', 3, 12), s('chest_supported_row', 3, 10), s('cable_fly', 3, 12), s('lateral_raise', 3, 12), s('farmer_carry', 3, 30)],
      finisher: { type: 'stepper', minutes: 10 },
    },
    {
      id: 'day4', dayOfWeek: 3, title: 'תחתון',
      warmup: { type: 'stepper', minutes: 5 },
      strength: [s('leg_curl', 3, 12), s('hip_thrust_smith', 3, 10), s('cable_pull_through', 3, 12), s('smith_box_squat', 3, 10), s('side_plank', 2, 20), s('bird_dog', 2, 8)],
      finisher: { type: 'treadmill_incline', minutes: 10, maxMinutes: 15, incline: '3-8%' },
    },
  ],
};

export const STAGE_INFO = {
  treadmill: { name: 'הליכון', note: 'קצב נוח. בלי להישען על המעקות.' },
  treadmill_incline: { name: 'הליכה בשיפוע על הליכון', note: 'שיפוע 3–8%, קצב שבו אפשר לדבר במשפטים מלאים. בלי להישען על המעקות.' },
  stepper: { name: 'סטפר', note: 'גו זקוף, בלי להישען על הידיים. קצב שבו אפשר לדבר במשפטים מלאים.' },
};

export const WARMUP_MOBILITY = ['בירד-דוג – 5 לכל צד', 'חתול-גמל (Cat-Camel) – 8 חזרות איטיות'];
