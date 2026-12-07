// Schematic two-pose illustrations (start / end) drawn as inline SVG stick figures.
// Each pose: { head:[x,y], neck:[x,y], hip:[x,y], arms:[[elbow,wrist],...], legs:[[knee,ankle],...], props:[...] }
// Coordinates live in a 200x200 viewBox, floor at y≈185.

const BODY = '#2b6cb0';
const ACCENT = '#e8590c';
const PROP = '#718096';

const ln = (a, b, w = 7, c = BODY, extra = '') =>
  `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;

const PROPS = {
  floor: () => `<line x1="0" y1="188" x2="200" y2="188" stroke="${PROP}" stroke-width="2" opacity=".5"/>`,
  bench: (x1, x2, y) =>
    `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="9" rx="3" fill="${PROP}"/>` +
    `<line x1="${x1 + 8}" y1="${y + 9}" x2="${x1 + 8}" y2="188" stroke="${PROP}" stroke-width="4"/>` +
    `<line x1="${x2 - 8}" y1="${y + 9}" x2="${x2 - 8}" y2="188" stroke="${PROP}" stroke-width="4"/>`,
  box: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${PROP}" opacity=".8"/>`,
  incline: (a, b) => ln(a, b, 9, PROP) + ln([a[0] + 10, a[1]], [a[0] + 10, 188], 4, PROP),
  db: (p, horiz = true) =>
    horiz
      ? `<rect x="${p[0] - 12}" y="${p[1] - 2.5}" width="24" height="5" fill="#333"/><rect x="${p[0] - 15}" y="${p[1] - 7}" width="6" height="14" rx="1.5" fill="#333"/><rect x="${p[0] + 9}" y="${p[1] - 7}" width="6" height="14" rx="1.5" fill="#333"/>`
      : `<rect x="${p[0] - 2.5}" y="${p[1] - 12}" width="5" height="24" fill="#333"/><rect x="${p[0] - 7}" y="${p[1] - 15}" width="14" height="6" rx="1.5" fill="#333"/><rect x="${p[0] - 7}" y="${p[1] + 9}" width="14" height="6" rx="1.5" fill="#333"/>`,
  kb: (p) =>
    `<path d="M${p[0] - 7} ${p[1] + 2} q7 -14 14 0" fill="none" stroke="#333" stroke-width="3.5"/><circle cx="${p[0]}" cy="${p[1] + 12}" r="10" fill="#333"/>`,
  cable: (from, to) =>
    `<line x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}" stroke="${PROP}" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${from[0]}" cy="${from[1]}" r="5" fill="${PROP}"/>`,
  bar: (p) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="#333"/>`,
  rail: (x) => `<line x1="${x}" y1="5" x2="${x}" y2="188" stroke="${PROP}" stroke-width="3" opacity=".45"/>`,
  pad: (p) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${PROP}"/>`,
  backrest: (a, b) => ln(a, b, 8, PROP),
  arrow: (a, b) =>
    `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${ACCENT}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#ah)"/>`,
  curve: (a, c, b) =>
    `<path d="M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}" fill="none" stroke="${ACCENT}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#ah)"/>`,
  text: (p, t) => `<text x="${p[0]}" y="${p[1]}" font-size="13" font-family="sans-serif" direction="ltr" fill="${ACCENT}" text-anchor="middle">${t}</text>`,
};

function figure(pose) {
  let s = '';
  const legs = pose.legs || [];
  const arms = pose.arms || [];
  // back limbs lighter
  legs.forEach(([k, a], i) => {
    const c = i === 0 ? BODY : '#5a8fd0';
    s += ln(pose.hip, k, 8, c) + ln(k, a, 7, c);
  });
  s += pose.spine
    ? `<path d="M${pose.neck[0]} ${pose.neck[1]} Q${pose.spine[0]} ${pose.spine[1]} ${pose.hip[0]} ${pose.hip[1]}" fill="none" stroke="${BODY}" stroke-width="10" stroke-linecap="round"/>`
    : ln(pose.neck, pose.hip, 10);
  arms.forEach(([e, w], i) => {
    const c = i === 0 ? BODY : '#5a8fd0';
    s += ln(pose.neck, e, 6, c) + ln(e, w, 5, c);
  });
  s += `<circle cx="${pose.head[0]}" cy="${pose.head[1]}" r="11" fill="${BODY}"/>`;
  return s;
}

function render(pose) {
  const props = (pose.props || []).map(([name, ...args]) => PROPS[name](...args)).join('');
  const over = (pose.over || []).map(([name, ...args]) => PROPS[name](...args)).join('');
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${ACCENT}"/></marker></defs>${PROPS.floor()}${props}${figure(pose)}${over}</svg>`;
}

// ---------- shared poses ----------
const stand = (extra = {}) => ({
  head: [100, 33], neck: [100, 50], hip: [100, 106],
  legs: [[[100, 146], [100, 184]]],
  arms: [[[100, 80], [100, 106]]],
  ...extra,
});
const front = (extra = {}) => ({
  head: [100, 30], neck: [100, 48], hip: [100, 108],
  legs: [[[90, 148], [86, 184]], [[110, 148], [114, 184]]],
  arms: [[[84, 78], [82, 106]], [[116, 78], [118, 106]]],
  ...extra,
});

const POSES = {
  chest_press: [
    { head: [42, 110], neck: [60, 113], hip: [122, 113], legs: [[[152, 100], [160, 184]]], arms: [[[70, 130], [72, 100]]],
      props: [['bench', 35, 160, 120]], over: [['db', [72, 98]], ['arrow', [92, 100], [92, 62]]] },
    { head: [42, 110], neck: [60, 113], hip: [122, 113], legs: [[[152, 100], [160, 184]]], arms: [[[63, 86], [64, 58]]],
      props: [['bench', 35, 160, 120]], over: [['db', [64, 56]]] },
  ],
  cable_row_one_arm: [
    { head: [104, 45], neck: [105, 62], hip: [110, 120], legs: [[[78, 128], [80, 184]], [[128, 182], [165, 184]]], arms: [[[82, 74], [58, 80]]],
      props: [['cable', [15, 80], [58, 80]]], over: [['arrow', [70, 100], [110, 100]]] },
    { head: [104, 45], neck: [105, 62], hip: [110, 120], legs: [[[78, 128], [80, 184]], [[128, 182], [165, 184]]], arms: [[[128, 86], [102, 84]]],
      props: [['cable', [15, 80], [102, 84]]] },
  ],
  shoulder_press_seated: [
    { head: [96, 55], neck: [97, 72], hip: [100, 132], legs: [[[140, 132], [142, 184]]], arms: [[[112, 100], [110, 72]]],
      props: [['backrest', [86, 140], [84, 60]], ['box', 80, 138, 70, 10]], over: [['db', [110, 70]], ['arrow', [135, 80], [135, 30]]] },
    { head: [96, 55], neck: [97, 72], hip: [100, 132], legs: [[[140, 132], [142, 184]]], arms: [[[104, 40], [103, 14]]],
      props: [['backrest', [86, 140], [84, 60]], ['box', 80, 138, 70, 10]], over: [['db', [103, 13]]] },
  ],
  face_pull: [
    stand({ arms: [[[76, 60], [50, 56]]], props: [['cable', [10, 45], [50, 56]]], over: [['arrow', [60, 85], [100, 85]]] }),
    stand({ arms: [[[124, 52], [104, 36]]], props: [['cable', [10, 45], [104, 36]]] }),
  ],
  pallof_press: [
    stand({ arms: [[[108, 92], [116, 82]]], props: [['cable', [10, 84], [116, 82]]], over: [['arrow', [125, 105], [160, 105]]] }),
    stand({ arms: [[[128, 80], [152, 80]]], props: [['cable', [10, 84], [152, 80]]], over: [['text', [150, 115], 'no rotation']] }),
  ],
  goblet_squat_box: [
    stand({ arms: [[[110, 80], [100, 70]]], props: [['box', 122, 138, 45, 50]], over: [['kb', [94, 66]], ['arrow', [180, 60], [180, 115]]] }),
    { head: [100, 63], neck: [106, 80], hip: [132, 133], legs: [[[94, 138], [98, 184]]], arms: [[[110, 108], [98, 98]]],
      props: [['box', 122, 138, 45, 50]], over: [['kb', [92, 94]]] },
  ],
  smith_box_squat: [
    { ...stand({ legs: [[[96, 146], [90, 184]]], arms: [[[118, 64], [104, 50]]] }), props: [['rail', 102], ['box', 122, 138, 45, 50]], over: [['bar', [100, 52]], ['arrow', [180, 60], [180, 115]]] },
    { head: [104, 66], neck: [108, 83], hip: [132, 133], legs: [[[92, 136], [88, 184]]], arms: [[[124, 98], [110, 85]]],
      props: [['rail', 108], ['box', 122, 138, 45, 50]], over: [['bar', [108, 85]]] },
  ],
  smith_squat: [
    { ...stand({ legs: [[[98, 146], [96, 184]]], arms: [[[118, 64], [104, 50]]] }), props: [['rail', 102]], over: [['bar', [100, 52]], ['arrow', [170, 60], [170, 120]]] },
    { head: [106, 92], neck: [100, 108], hip: [80, 158], legs: [[[120, 150], [108, 184]]], arms: [[[118, 122], [104, 110]]],
      props: [['rail', 100]], over: [['bar', [100, 110]], ['text', [160, 70], 'full depth']] },
  ],
  db_reverse_lunge: [
    stand({ arms: [[[100, 80], [101, 108]]], over: [['db', [101, 112], false], ['arrow', [140, 175], [175, 175]]] }),
    { head: [92, 62], neck: [92, 79], hip: [96, 134], legs: [[[70, 150], [70, 184]], [[118, 178], [150, 184]]], arms: [[[92, 108], [93, 134]]],
      over: [['db', [93, 138], false], ['text', [160, 150], 'step back']] },
  ],
  cable_glute_kickback: [
    { ...stand({ head: [80, 36], neck: [84, 52], hip: [100, 106], arms: [[[66, 70], [50, 80]]], legs: [[[100, 146], [100, 184]], [[104, 146], [106, 180]]] }),
      props: [['rail', 40], ['cable', [10, 182], [106, 180]]], over: [['arrow', [130, 160], [170, 150]]] },
    { ...stand({ head: [76, 40], neck: [82, 56], hip: [100, 106], arms: [[[64, 72], [50, 80]]], legs: [[[100, 146], [100, 184]], [[132, 136], [164, 158]]] }),
      props: [['rail', 40], ['cable', [10, 182], [164, 158]]], over: [['text', [150, 60], 'squeeze glute']] },
  ],
  hip_thrust_db: [
    { head: [42, 108], neck: [58, 120], hip: [102, 165], legs: [[[140, 132], [150, 184]]], arms: [[[80, 150], [100, 158]]],
      props: [['bench', 20, 70, 122]], over: [['db', [102, 156]], ['arrow', [120, 178], [120, 140]]] },
    { head: [42, 108], neck: [58, 120], hip: [106, 120], legs: [[[146, 120], [150, 184]]], arms: [[[82, 128], [104, 112]]],
      props: [['bench', 20, 70, 122]], over: [['db', [106, 110]]] },
  ],
  hip_thrust_smith: [
    { head: [42, 108], neck: [58, 120], hip: [102, 165], legs: [[[140, 132], [150, 184]]], arms: [[[80, 150], [100, 156]]],
      props: [['bench', 20, 70, 122], ['rail', 102]], over: [['bar', [102, 155]], ['arrow', [125, 178], [125, 140]]] },
    { head: [42, 108], neck: [58, 120], hip: [106, 120], legs: [[[146, 120], [150, 184]]], arms: [[[82, 128], [104, 110]]],
      props: [['bench', 20, 70, 122], ['rail', 106]], over: [['bar', [106, 109]]] },
  ],
  glute_bridge: [
    { head: [30, 175], neck: [46, 178], hip: [100, 178], legs: [[[132, 145], [150, 184]]], arms: [[[70, 182], [92, 182]]], over: [['arrow', [100, 160], [100, 125]]] },
    { head: [30, 175], neck: [46, 178], hip: [100, 140], legs: [[[138, 128], [150, 184]]], arms: [[[70, 182], [92, 182]]] },
  ],
  leg_extension: [
    { head: [93, 46], neck: [95, 63], hip: [102, 122], legs: [[[142, 124], [144, 172]]], arms: [[[106, 96], [120, 124]]],
      props: [['backrest', [86, 132], [82, 56]], ['box', 80, 128, 68, 10]], over: [['pad', [148, 166]], ['curve', [164, 178], [192, 160], [192, 122]]] },
    { head: [93, 46], neck: [95, 63], hip: [102, 122], legs: [[[142, 124], [186, 112]]], arms: [[[106, 96], [120, 124]]],
      props: [['backrest', [86, 132], [82, 56]], ['box', 80, 128, 68, 10]], over: [['pad', [190, 104]]] },
  ],
  cat_camel: [
    { head: [54, 130], neck: [66, 120], spine: [98, 84], hip: [130, 120], legs: [[[130, 180], [170, 182]]], arms: [[[66, 152], [66, 182]]],
      over: [['arrow', [98, 72], [98, 50]], ['text', [150, 60], 'round']] },
    { head: [50, 104], neck: [66, 120], spine: [98, 142], hip: [130, 120], legs: [[[130, 180], [170, 182]]], arms: [[[66, 152], [66, 182]]],
      over: [['arrow', [98, 98], [98, 120]], ['text', [150, 60], 'arch gently']] },
  ],
  suitcase_carry: [
    stand({ legs: [[[96, 146], [86, 184]], [[106, 146], [116, 184]]], arms: [[[101, 80], [102, 108]]], over: [['kb', [102, 104]], ['arrow', [130, 160], [185, 160]]] }),
    stand({ legs: [[[104, 146], [114, 184]], [[96, 146], [86, 184]]], arms: [[[101, 80], [102, 108]]], over: [['kb', [102, 104]], ['text', [160, 150], '20 m']] }),
  ],
  farmer_carry: [
    front({ over: [['db', [82, 112], false], ['db', [118, 112], false], ['arrow', [140, 160], [190, 160]]] }),
    front({ legs: [[[92, 148], [92, 184]], [[112, 146], [120, 180]]], over: [['db', [82, 112], false], ['db', [118, 112], false], ['text', [160, 150], '30 m']] }),
  ],
  dead_bug: [
    { head: [30, 172], neck: [46, 176], hip: [110, 176], legs: [[[112, 136], [146, 136]], [[110, 138], [142, 138]]], arms: [[[48, 145], [48, 112]], [[50, 145], [50, 112]]] },
    { head: [30, 172], neck: [46, 176], hip: [110, 176], legs: [[[148, 172], [188, 176]], [[112, 136], [146, 136]]], arms: [[[22, 168], [2, 172]], [[50, 145], [50, 112]]],
      over: [['arrow', [150, 158], [180, 162]], ['arrow', [40, 150], [16, 156]]] },
  ],
  side_plank: [
    { head: [42, 128], neck: [55, 142], hip: [120, 178], legs: [[[152, 180], [186, 182]]], arms: [[[52, 182], [80, 182]]], over: [['arrow', [120, 150], [120, 125]]] },
    { head: [42, 128], neck: [55, 142], hip: [120, 162], legs: [[[152, 171], [186, 181]]], arms: [[[52, 182], [80, 182]]], over: [['text', [130, 120], 'straight line']] },
  ],
  lat_pulldown_one_arm: [
    { head: [100, 66], neck: [100, 83], hip: [102, 140], legs: [[[138, 140], [138, 184]]], arms: [[[103, 46], [105, 16]]],
      props: [['box', 85, 145, 50, 40], ['cable', [105, 2], [105, 16]]], over: [['arrow', [135, 30], [135, 80]]] },
    { head: [100, 66], neck: [100, 83], hip: [102, 140], legs: [[[138, 140], [138, 184]]], arms: [[[120, 108], [108, 80]]],
      props: [['box', 85, 145, 50, 40], ['cable', [105, 2], [108, 80]]] },
  ],
  chest_supported_row: [
    { head: [152, 76], neck: [140, 92], hip: [86, 145], legs: [[[62, 168], [40, 184]]], arms: [[[140, 122], [138, 150]]],
      props: [['incline', [60, 175], [152, 98]]], over: [['db', [138, 152]], ['arrow', [170, 150], [170, 105]]] },
    { head: [152, 76], neck: [140, 92], hip: [86, 145], legs: [[[62, 168], [40, 184]]], arms: [[[114, 84], [118, 112]]],
      props: [['incline', [60, 175], [152, 98]]], over: [['db', [118, 114]]] },
  ],
  cable_fly: [
    front({ arms: [[[60, 62], [30, 72]], [[140, 62], [170, 72]]], props: [['cable', [5, 30], [30, 72]], ['cable', [195, 30], [170, 72]]],
      over: [['arrow', [35, 95], [65, 95]], ['arrow', [165, 95], [135, 95]]] }),
    front({ arms: [[[80, 76], [97, 90]], [[120, 76], [103, 90]]], props: [['cable', [5, 30], [97, 90]], ['cable', [195, 30], [103, 90]]] }),
  ],
  lateral_raise: [
    front({ over: [['db', [82, 110], false], ['db', [118, 110], false], ['arrow', [55, 105], [40, 65]], ['arrow', [145, 105], [160, 65]]] }),
    front({ arms: [[[72, 56], [46, 56]], [[128, 56], [154, 56]]], over: [['db', [44, 56], false], ['db', [156, 56], false]] }),
  ],
  cable_pull_through: [
    { head: [56, 76], neck: [70, 86], hip: [118, 106], legs: [[[112, 146], [106, 184]]], arms: [[[88, 118], [110, 140]]],
      props: [['cable', [195, 178], [110, 140]]], over: [['curve', [50, 110], [55, 70], [85, 45]]] },
    stand({ arms: [[[100, 80], [104, 112]]], props: [['cable', [195, 178], [104, 112]]] }),
  ],
  bird_dog: [
    { head: [52, 112], neck: [66, 122], hip: [130, 122], legs: [[[130, 180], [170, 182]]], arms: [[[66, 152], [66, 182]]] },
    { head: [52, 112], neck: [66, 122], hip: [130, 122], legs: [[[165, 120], [196, 116]], [[130, 180], [170, 182]]], arms: [[[38, 116], [10, 112]], [[66, 152], [66, 182]]],
      over: [['arrow', [40, 98], [14, 98]], ['arrow', [160, 102], [190, 98]]] },
  ],
  step_up: [
    stand({ hip: [92, 106], neck: [92, 50], head: [92, 33], legs: [[[122, 128], [128, 156]], [[90, 146], [88, 184]]], props: [['box', 110, 158, 60, 30]], over: [['arrow', [180, 140], [180, 95]]] }),
    { head: [134, 20], neck: [134, 37], hip: [136, 92], legs: [[[136, 124], [138, 156]], [[118, 122], [108, 148]]], arms: [[[134, 64], [134, 90]]], props: [['box', 110, 158, 60, 30]] },
  ],
  smith_calf_raise: [
    { ...stand({ arms: [[[118, 64], [104, 50]]] }), props: [['rail', 102]], over: [['bar', [100, 52]], ['arrow', [150, 120], [150, 90]]] },
    { head: [100, 22], neck: [100, 39], hip: [100, 95], legs: [[[100, 135], [104, 174]]], arms: [[[118, 53], [104, 39]]],
      props: [['rail', 102]], over: [['bar', [100, 41]], ['text', [150, 175], 'on toes']] },
  ],
  triceps_pushdown: [
    stand({ arms: [[[102, 84], [80, 70]]], props: [['cable', [70, 5], [80, 70]]], over: [['arrow', [55, 80], [55, 120]]] }),
    stand({ arms: [[[102, 84], [92, 112]]], props: [['cable', [70, 5], [92, 112]]] }),
  ],
  db_curl: [
    stand({ arms: [[[100, 80], [104, 108]]], over: [['db', [104, 110], false], ['curve', [130, 110], [140, 80], [125, 60]]] }),
    stand({ arms: [[[100, 80], [84, 62]]], over: [['db', [82, 60], false]] }),
  ],
  kb_rdl: [
    stand({ arms: [[[100, 80], [100, 112]]], over: [['kb', [100, 108]], ['curve', [140, 50], [150, 90], [130, 120]]] }),
    { head: [54, 74], neck: [68, 84], hip: [118, 106], legs: [[[112, 146], [106, 184]]], arms: [[[72, 112], [80, 138]]], over: [['kb', [80, 134]], ['text', [40, 175], 'to knee']] },
  ],
};

// Warm-up / finisher stage illustrations (single pose, shown twice is pointless, so one image).
export const STAGE_ART = {
  treadmill: render({
    head: [100, 30], neck: [100, 47], hip: [100, 102], legs: [[[92, 140], [80, 172]], [[108, 140], [118, 172]]],
    arms: [[[96, 76], [108, 98]], [[104, 76], [92, 96]]],
    props: [['incline', [30, 182], [180, 168]]], over: [['text', [160, 40], '3–8%']],
  }),
  stepper: render({
    head: [100, 28], neck: [100, 45], hip: [100, 100], legs: [[[110, 135], [104, 165]], [[96, 140], [92, 180]]],
    arms: [[[100, 74], [104, 100]]],
    props: [['box', 70, 165, 60, 8], ['box', 70, 180, 60, 8]], over: [['text', [160, 40], 'upright']],
  }),
};

export function getIllustration(exerciseId, exercise) {
  // Custom svg from an imported plan: string or {start,end}
  if (exercise && exercise.svg) {
    if (typeof exercise.svg === 'string') return [sanitizeSvg(exercise.svg)];
    if (exercise.svg.start) return [sanitizeSvg(exercise.svg.start), sanitizeSvg(exercise.svg.end || '')].filter(Boolean);
  }
  const p = POSES[exerciseId];
  if (!p) return [];
  return p.map(render);
}

function sanitizeSvg(str) {
  if (typeof str !== 'string' || !str.trim().startsWith('<svg')) return '';
  const doc = new DOMParser().parseFromString(str, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.nodeName !== 'svg') return '';
  svg.querySelectorAll('script, foreignObject').forEach((n) => n.remove());
  svg.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) el.removeAttribute(a.name);
    });
  });
  return new XMLSerializer().serializeToString(svg);
}

export const HAS_BUILTIN = (id) => Boolean(POSES[id]);
