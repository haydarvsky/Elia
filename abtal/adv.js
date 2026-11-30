/* إيليافسكي — محرّك المغامرة، مشتركٌ بين اللعبة والخريطتين
   ١) العتاد: كل يومٍ كاملٍ (نصر اليوم) يضيف إلى صورة إيليا قطعةً جديدة: عصابة، قفازان، درع، حذاء، ترس، سيف…
   ٢) القدرات الخمس: قوة وسرعة وطاقة وذكاء وقلب — تُحسب من السجل نفسه (كل مهمةٍ تغذّي قدرةً) ومن الهدايا والعتاد.
   ٣) الجواهر: خمس عشرة جوهرةً على طريق الشهر (واحدةٌ كل يومين تقريباً). بين كل جوهرتين «خريطة قريبة» فيها عقبتان وصندوق مفاجأة ووحشٌ يحرس الجوهرة.
   ٤) الألغاز: سؤال حساب أو فزّورة أو تحدٍّ حركي — للعقبة سؤالٌ واحد، وللوحش معركةٌ بقلوب.
   لا حالة جديدة: كل شيءٍ قيودٌ في السجل (c: quest / gift / box) فيدمجها save.js كغيرها ولا يضيع شيءٌ بين الأجهزة. */
(() => {
'use strict';
const F = window.Fort, { AR, PL } = F;
const ADV_DATE = '2026-11-30';   // يوم إضافة المغامرة: جواهر ما جُمع من نقاطٍ قبله تُمنح بلا معارك
const NG = 15;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const STATS = {
  pow: { n: 'الْقُوَّة', ic: '💪', c: '#ff5a4e' },
  spd: { n: 'السُّرْعَة', ic: '⚡', c: '#ffd23f' },
  nrg: { n: 'الطّاقَة', ic: '🔋', c: '#3ddc6a' },
  wis: { n: 'الذَّكاء', ic: '🧠', c: '#4fcbff' },
  hrt: { n: 'الْقَلْب', ic: '❤️', c: '#ff6fb5' },
};
const SK = Object.keys(STATS);

/* العتاد بالترتيب: كل قطعةٍ تبقى وتُضاف فوقها التالية (الصور img/gear/g01…g12) */
const GEAR = [
  { n: 'عُصابَةُ النّينْجا', ic: '🥷', st: ['spd', 3] },
  { n: 'قُفّازا الطّاقَةِ', ic: '🧤', st: ['pow', 3] },
  { n: 'دِرْعُ الصَّدْرِ', ic: '🦺', st: ['nrg', 4] },
  { n: 'حِذاءُ الصّاروخِ', ic: '🚀', st: ['spd', 5] },
  { n: 'تُرْسُ النَّجْمَةِ', ic: '🛡️', st: ['hrt', 4] },
  { n: 'سَيْفُ الْبَرْقِ', ic: '⚔️', st: ['pow', 6] },
  { n: 'عَباءَةُ الْبَطَلِ', ic: '🧣', st: ['hrt', 5] },
  { n: 'خوذَةُ الْقائِدِ', ic: '⛑️', st: ['wis', 6] },
  { n: 'جَناحا الصَّقْرِ', ic: '🦅', st: ['spd', 8] },
  { n: 'التِّنّينُ الصَّغيرُ', ic: '🐉', st: ['pow', 8] },
  { n: 'هالَةُ الْبَرْقِ', ic: '🌩️', st: ['nrg', 10] },
  { n: 'الْعَتادُ الذَّهَبِيُّ الْأُسْطورِيُّ', ic: '👑', st: ['wis', 10] },
];
const gearImg = n => n > 0 ? `img/gear/g${F.pad2(Math.min(n, GEAR.length))}.webp` : 'img/dance.webp';

/* ---------- القراءة من السجل ---------- */
const live = S => Object.entries(S.log || {}).filter(([id]) => !(S.del || {})[id]).map(([id, e]) => Object.assign({ id }, e));
function fullDays(S) { const { g } = F.calc(S); return Object.entries(g).filter(([d, l]) => d >= ADV_DATE && F.dayTotal(l).full).length; }   // العتاد يبدأ من يوم إضافته
const gearOf = S => Math.min(GEAR.length, fullDays(S));
const BOXST = ['nrg', 'hrt', 'pow', 'spd'];
function statsOf(S) {
  const st = { pow: 0, spd: 0, nrg: 0, wis: 0, hrt: 0 }, add = (k, v) => { if (k in st) st[k] += v; };
  live(S).forEach(e => {
    switch (e.c) {
      case 'swim': add('spd', 2); add('pow', 1); break;
      case 'tidy': add('pow', 2); if (e.s && e.s <= 300) add('spd', 1); break;
      case 'morning': add('nrg', 2); add('spd', 1); break;
      case 'sleep': add('nrg', 3); break;
      case 'eat': add('nrg', 2); add('pow', 1); break;
      case 'study': add('wis', 3); break;
      case 'art': add('wis', 2); break;
      case 'pray': add('hrt', 2); break;
      case 'parent': add('hrt', e.p > 0 ? 2 : -2); break;
      case 'box': if (e.k === 9) SK.forEach(k => add(k, 1)); else add(BOXST[e.k] || 'hrt', 2); break;
      case 'quest': add(e.m ? 'pow' : 'wis', e.m ? 3 : 2); break;
      case 'gift': add(e.k, +e.v || 0); break;
    }
  });
  GEAR.slice(0, gearOf(S)).forEach(g => add(g.st[0], g.st[1]));
  SK.forEach(k => { st[k] = Math.max(0, st[k]); });
  st.cp = SK.reduce((a, k) => a + st[k], 0);
  return st;
}

/* ---------- الهدايا المفاجئة: كل هديةٍ ترفع قدرةً ---------- */
const GIFTS = {
  pow: [['🥊', 'قُفّازُ الصَّخْرِ'], ['🏋️', 'حِزامُ الْعَمالِقَةِ'], ['🔨', 'مِطْرَقَةُ الرَّعْدِ'], ['🦾', 'ذِراعُ الْفولاذِ']],
  spd: [['👟', 'حِذاءُ الْبَرْقِ'], ['🛼', 'زَلّاجاتُ الرّيحِ'], ['🪽', 'ريشَةُ الصَّقْرِ'], ['🏎️', 'مُحَرِّكُ السِّباقِ']],
  nrg: [['🔋', 'بَطّارِيَّةُ النُّجومِ'], ['🧃', 'عَصيرُ الطّاقَةِ'], ['🌞', 'شُعاعُ الشَّمْسِ'], ['🍯', 'عَسَلُ الْأَبْطالِ']],
  wis: [['📘', 'كِتابُ الْأَسْرارِ'], ['🔮', 'بَلّورَةُ الْحِكْمَةِ'], ['🦉', 'الْبومَةُ الذَّكِيَّةُ'], ['🧩', 'قِطْعَةُ اللُّغْزِ']],
  hrt: [['💖', 'قَلْبُ الذَّهَبِ'], ['🌹', 'وَرْدَةُ اللُّطْفِ'], ['🕊️', 'حَمامَةُ السَّلامِ'], ['🤝', 'عَهْدُ الْأَصْدِقاءِ']],
};
function gift(k, lo = 2, hi = 4) {
  k = k && GIFTS[k] ? k : pick(SK); const [ic, n] = pick(GIFTS[k]), v = lo + Math.floor(Math.random() * (hi - lo + 1));
  return { c: 'gift', p: 0, k, v, ic, n };
}
const giftLine = e => `${STATS[e.k].ic} ${STATS[e.k].n} ${PL(e.v)}`;

/* ---------- الجواهر والخريطة القريبة ---------- */
const gemNeed = (G, j) => Math.round(G * j / NG / 50) * 50;
function baseOf(S) { const { g } = F.calc(S); let b = 0; Object.entries(g).forEach(([d, l]) => { if (d < ADV_DATE) b += F.dayTotal(l).pts; }); return b; }
const solvedOf = S => new Set(live(S).filter(e => e.c === 'quest').map(e => e.k));
const nodesOf = j => [
  { id: `q${j}a`, t: 'obs', f: .27 }, { id: `q${j}g`, t: 'gift', f: .52 }, { id: `q${j}b`, t: 'obs', f: .76 }, { id: `q${j}m`, t: 'mon', f: 1 },
];
function journey(S) {
  const G = F.goalOf(S), total = F.calc(S).total, base = baseOf(S), sol = solvedOf(S);
  let free = 0; while (free < NG && gemNeed(G, free + 1) <= base) free++;
  let j = free; while (j < NG && sol.has(`q${j}m`)) j++;
  const out = { G, total, free, gems: j, done: j >= NG, sol };
  if (out.done) return out;
  const lo = gemNeed(G, j), hi = gemNeed(G, j + 1), raw = Math.max(0, Math.min(1, (total - lo) / Math.max(1, hi - lo)));
  const nodes = nodesOf(j).map(n => Object.assign(n, { ok: sol.has(n.id) }));
  const wait = nodes.find(n => !n.ok && raw >= n.f) || null;
  return Object.assign(out, { j, lo, hi, raw, nodes, wait, pos: wait ? wait.f : raw, left: Math.max(0, hi - total) });
}

const OBS = [['🪨', 'صَخْرَةٌ تَسُدُّ الطَّريقَ'], ['🌉', 'جِسْرٌ مَكْسورٌ'], ['🚪', 'بابٌ مُقْفَلٌ'], ['🌊', 'نَهْرٌ هائِجٌ'], ['🕸️', 'شَبَكَةُ الْعَنْكَبوتِ'], ['🔥', 'جِدارُ النّارِ'], ['🌪️', 'دُوّامَةُ الرّيحِ'], ['🧱', 'سورٌ عالٍ']];
const MON = [['🗿', 'غولُ الصُّخورِ'], ['🟢', 'الْهُلامِيُّ أَبو عَيْنٍ'], ['👾', 'أَبو ثَلاثِ عُيونٍ'], ['🧊', 'وَحْشُ الثَّلْجِ'], ['🔥', 'عِفْريتُ الْحُمَمِ'], ['👺', 'حارِسُ الْمِفْتاحِ'], ['🦇', 'خُفّاشُ الظِّلِّ'], ['🤖', 'الرّوبوتُ الْحارِسُ'], ['🐲', 'التِّنّينُ الْمَلِكُ']];
const obsOf = (j, i) => OBS[(j * 2 + i) % OBS.length];
const monOf = j => { const k = j >= NG - 1 ? 8 : j % 8; return { k, ic: MON[k][0], n: MON[k][1], img: `img/mon/m${k + 1}.webp`, hp: j >= NG - 1 ? 5 : j >= 8 ? 4 : 3 }; };
const PTS = { obs: 20, gift: 10, mon: 60 };

/* ---------- بنك الأسئلة (الصف الأول) ---------- */
const FRUIT = ['🍎', '⭐', '🚀', '⚽', '🐟', '🎈', '🍪', '💎'];
const RIDDLES = [
  ['لَهُ أَسْنانٌ وَلا يَعَضُّ… ما هُوَ؟', '🪮 الْمِشْط', '🐊 التِّمْساح', '🐶 الْكَلْب'],
  ['يَمْشي بِلا رِجْلَيْنِ وَيَبْكي بِلا عَيْنَيْنِ… ما هُوَ؟', '☁️ السَّحاب', '🐱 الْقِطّ', '🚗 السَّيّارَة'],
  ['لَها عَيْنٌ واحِدَةٌ وَلا تَرى… ما هِيَ؟', '🪡 الْإِبْرَة', '🦉 الْبومَة', '🐟 السَّمَكَة'],
  ['كُلَّما أَخَذْتَ مِنْها كَبُرَتْ… ما هِيَ؟', '🕳️ الْحُفْرَة', '🍰 الْكَعْكَة', '🎈 الْبالون'],
  ['أَخْضَرُ مِنَ الْخارِجِ وَأَحْمَرُ مِنَ الدّاخِلِ… ما هُوَ؟', '🍉 الْبَطّيخ', '🍌 الْمَوْز', '🥕 الْجَزَر'],
  ['بَيْتٌ بِلا أَبْوابٍ وَلا نَوافِذَ… ما هُوَ؟', '🥚 الْبَيْضَة', '🏠 الْبَيْت', '⛺ الْخَيْمَة'],
  ['تَطيرُ في السَّماءِ وَلَها خَيْطٌ وَذَيْلٌ… ما هِيَ؟', '🪁 الطّائِرَةُ الْوَرَقِيَّة', '🦅 الصَّقْر', '🐝 النَّحْلَة'],
  ['رَقَبَتُهُ طَويلَةٌ جِدّاً وَيَأْكُلُ وَرَقَ الشَّجَرِ… مَنْ هُوَ؟', '🦒 الزَّرافَة', '🐘 الْفيل', '🐢 السُّلَحْفاة'],
  ['مَنْ هُوَ مَلِكُ الْغابَةِ؟', '🦁 الْأَسَد', '🐰 الْأَرْنَب', '🐔 الدَّجاجَة'],
  ['مَنْ تُعْطينا الْحَليبَ؟', '🐄 الْبَقَرَة', '🐓 الدّيك', '🐟 السَّمَكَة'],
  ['تُضيءُ في النَّهارِ وَتُدَفِّئُنا… ما هِيَ؟', '☀️ الشَّمْس', '🌙 الْقَمَر', '🔦 الْمِصْباح'],
  ['نَراهُ في اللَّيْلِ وَيَتَغَيَّرُ شَكْلُهُ كُلَّ يَوْمٍ… ما هُوَ؟', '🌙 الْقَمَر', '☀️ الشَّمْس', '🌈 قَوْسُ قُزَح'],
  ['لَهُ أَرْبَعُ أَرْجُلٍ وَلا يَمْشي… ما هُوَ؟', '🪑 الْكُرْسِيّ', '🐴 الْحِصان', '🐈 الْقِطّ'],
  ['تَحْمِلُ بَيْتَها عَلى ظَهْرِها… مَنْ هِيَ؟', '🐢 السُّلَحْفاة', '🐫 الْجَمَل', '🐦 الْعُصْفور'],
  ['أَيُّ حَيَوانٍ يَعيشُ في الْماءِ؟', '🐟 السَّمَكَة', '🐪 الْجَمَل', '🐓 الدّيك'],
  ['بِماذا نَشُمُّ الْوَرْدَةَ؟', '👃 بِالْأَنْف', '👂 بِالْأُذُن', '👁️ بِالْعَيْن'],
  ['كَمْ رِجْلاً لِلْقِطَّةِ؟', '٤', '٢', '٦'],
  ['كَمْ يَوْماً في الْأُسْبوعِ؟', '٧', '٥', '١٠'],
  ['ما لَوْنُ الْمَوْزِ؟', '🟡 أَصْفَر', '🔴 أَحْمَر', '🔵 أَزْرَق'],
  ['مَنْ هُوَ «سَفينَةُ الصَّحْراءِ»؟', '🐪 الْجَمَل', '🐎 الْحِصان', '🐘 الْفيل'],
  ['ماذا يَلْبَسُ الْبَطَلُ عَلى رَأْسِهِ لِيَحْمِيَهُ؟', '⛑️ الْخوذَة', '🧦 الْجَوْرَب', '🧤 الْقُفّاز'],
  ['كَلِمَةُ «أَسَد» تَبْدَأُ بِحَرْفِ…', 'أ', 'ب', 'س'],
  ['كَلِمَةُ «بَطَل» تَبْدَأُ بِحَرْفِ…', 'ب', 'ط', 'ل'],
  ['كَلِمَةُ «سَيْف» تَبْدَأُ بِحَرْفِ…', 'س', 'ف', 'ش'],
  ['أَيُّهُمْ أَسْرَعُ؟', '🐆 الْفَهْد', '🐢 السُّلَحْفاة', '🐌 الْحَلَزون'],
  ['ماذا نَقولُ لِمَنْ يُساعِدُنا؟', '🙏 شُكْراً', '😠 اِبْتَعِدْ', '🙄 لا شَيْء'],
  ['يَكْتُبُ وَلا يَقْرَأُ… ما هُوَ؟', '✏️ الْقَلَم', '📖 الْكِتاب', '👦 الْوَلَد'],
  ['ماذا نَقولُ قَبْلَ الْأَكْلِ؟', '🤲 بِسْمِ الله', '👋 مَعَ السَّلامَة', '😴 تُصْبِحونَ عَلى خَيْر'],
  ['ماذا نَفْعَلُ قَبْلَ النَّوْمِ؟', '🪥 نُفَرِّشُ أَسْنانَنا', '⚽ نَلْعَبُ الْكُرَة', '🍭 نَأْكُلُ الْحَلْوى'],
];
const MOVES = [
  ['🐰', 'اُقْفِزْ ١٠ قَفَزاتٍ كَالْأَرْنَبِ!'], ['🦩', 'قِفْ عَلى رِجْلٍ واحِدَةٍ حَتّى يَنْتَهِيَ الْعَدُّ!'], ['🙆', 'اِلْمِسْ أَصابِعَ قَدَمَيْكَ ٥ مَرّاتٍ!'],
  ['🗿', 'دُرْ حَوْلَ نَفْسِكَ ٣ مَرّاتٍ ثُمَّ قِفْ كَالتِّمْثالِ!'], ['🐊', 'اِزْحَفْ كَالتِّمْساحِ إِلى آخِرِ الْغُرْفَةِ!'], ['🦸', 'قِفْ وَقْفَةَ الْبَطَلِ وَاصْرُخْ: أَنا أَقْدِرُ!'],
  ['👏', 'صَفِّقْ فَوْقَ رَأْسِكَ ١٠ مَرّاتٍ بِسُرْعَةٍ!'], ['🐸', 'اُقْفِزْ ٥ قَفَزاتِ ضِفْدَعٍ!'],
];
const num = n => AR(n);
function three(right, lo, hi) {   // الجواب الصحيح ومعه خطآن قريبان
  const s = new Set([right]); let guard = 0;
  while (s.size < 3 && guard++ < 60) { const v = right + pick([-3, -2, -1, 1, 2, 3]); if (v >= lo && v <= hi) s.add(v); }
  for (let v = lo; s.size < 3; v++) s.add(v);
  return [...s];
}
const mcq = (q, right, wrongs) => { const opts = shuffle([right, ...wrongs]); return { q, opts, a: opts.indexOf(right) }; };
const QGEN = [
  () => { const a = 1 + Math.floor(Math.random() * 8), b = 1 + Math.floor(Math.random() * (9 - a)), r = a + b, o = three(r, 1, 12); return mcq(`<span class="mth">${num(a)} + ${num(b)} = ؟</span>`, num(r), o.filter(v => v !== r).map(num)); },
  () => { const r = 3 + Math.floor(Math.random() * 7), a = 1 + Math.floor(Math.random() * (r - 1)), b = r - a, o = three(b, 0, 10); return mcq(`<span class="mth">${num(a)} + ؟ = ${num(r)}</span>`, num(b), o.filter(v => v !== b).map(num)); },
  () => { const a = 4 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 3), r = a - b, o = three(r, 0, 10); return mcq(`<span class="mth">${num(a)} − ${num(b)} = ؟</span>`, num(r), o.filter(v => v !== r).map(num)); },
  () => { const n = 3 + Math.floor(Math.random() * 7), ic = pick(FRUIT), o = three(n, 1, 12); return mcq(`كَمْ عَدَدُها؟<span class="cnt">${Array(n).fill(ic).join(' ')}</span>`, num(n), o.filter(v => v !== n).map(num)); },
  () => { const s = shuffle([2, 5, 7, 9, 11, 14, 17, 20, 4, 12]).slice(0, 3), big = Math.random() < .6, r = big ? Math.max(...s) : Math.min(...s); return mcq(`أَيُّ عَدَدٍ هُوَ <b>${big ? 'الْأَكْبَرُ' : 'الْأَصْغَرُ'}</b>؟`, num(r), s.filter(v => v !== r).map(num)); },
  () => { const a = 1 + Math.floor(Math.random() * 14), o = three(a + 3, 1, 20); return mcq(`ما الْعَدَدُ التّالي؟<span class="mth">${num(a)} ، ${num(a + 1)} ، ${num(a + 2)} ، ؟</span>`, num(a + 3), o.filter(v => v !== a + 3).map(num)); },
  () => { const [x, y, z] = shuffle(['🔴', '🔵', '🟡', '🟢', '⭐', '🔺']); return mcq(`أَكْمِلِ النَّمَطَ:<span class="cnt">${x} ${y} ${x} ${y} ${x} ؟</span>`, y, [x, z]); },
  () => { const [x, y, z] = shuffle(['🍎', '🍌', '🍇', '🍓', '🍊']); return mcq(`أَكْمِلِ النَّمَطَ:<span class="cnt">${x} ${x} ${y} ${x} ${x} ؟</span>`, y, [x, z]); },
];
let lastR = [];
function riddle() { let i; do { i = Math.floor(Math.random() * RIDDLES.length); } while (lastR.includes(i)); lastR.push(i); if (lastR.length > 12) lastR.shift(); const [q, a, b, c] = RIDDLES[i]; return mcq(q, a, [b, c]); }
const question = () => Math.random() < .42 ? riddle() : pick(QGEN)();

/* ---------- الصوت ---------- */
let AC = null;
function tone(seq) {
  try {
    const a = AC || (AC = new (window.AudioContext || window.webkitAudioContext)()), t0 = a.currentTime + .02;
    seq.forEach(([f, st, du, ty = 'square', v = .07, f2]) => {
      const o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t0 + st); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + st + du);
      g.gain.setValueAtTime(0, t0 + st); g.gain.linearRampToValueAtTime(v, t0 + st + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + st + du);
      o.connect(g).connect(a.destination); o.start(t0 + st); o.stop(t0 + st + du + .05);
    });
  } catch (e) {}
}
const snd = {
  tap: () => tone([[700, 0, .07, 'triangle', .06]]),
  hit: () => tone([[180, 0, .12, 'sawtooth', .09, 60], [900, .02, .1, 'square', .05, 300]]),
  ok: () => tone([[659, 0, .1], [880, .09, .1], [1319, .18, .3, 'triangle', .06]]),
  bad: () => tone([[220, 0, .18, 'sawtooth', .06], [160, .14, .28, 'sawtooth', .06]]),
  win: () => tone([[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .5, 'sawtooth', .06], [1568, .3, .6, 'triangle', .05]]),
  roar: () => tone([[110, 0, .5, 'sawtooth', .09, 55], [90, .1, .5, 'square', .05, 45]]),
  magic: () => tone([[1047, 0, .1, 'triangle', .06], [1319, .08, .1, 'triangle', .06], [1568, .16, .1, 'triangle', .06], [2093, .24, .5, 'triangle', .06], [2637, .32, .6, 'sine', .04]]),
};
function voice(name) { try { new Audio(`../huruf/assets/audio/elia/${name || pick(['siuuu', 'hero', 'genius', 'smart', 'won', 'cheer', 'imgenius'])}.mp3`).play().catch(() => {}); } catch (e) {} }

/* ---------- مشهدٌ عام بألوان الثيمة: عتادٌ جديد، جوهرة، هدية ---------- */
function show(o) {
  return new Promise(res => {
    const T = F.TIERS[Math.max(0, F.current)] || F.TIERS[0], el = document.createElement('div');
    el.className = 'tierup advshow'; el.setAttribute('role', 'dialog');
    el.style.cssText = `--n1:${o.c1 || T.t1};--n2:${o.c2 || T.t2};--nb1:${T.bg1};--nb2:${T.bg2};--ng:${T.glow}`;
    const cols = [T.t1, T.glow, '#fff', '#ff4fa3', '#ffe35c', '#4fcbff'];
    const bits = Array.from({ length: 40 }, (_, i) => { const a = Math.random() * Math.PI * 2, r = 180 + Math.random() * 520; return `<i class="tu-bit${i % 3 ? '' : ' o'}" style="--c:${cols[i % cols.length]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;--d:${(.85 + Math.random() * .35).toFixed(2)}s"></i>`; }).join('');
    el.innerHTML = `<div class="tu-bg"></div><div class="tu-rays"></div><i class="tu-ring"></i><i class="tu-ring r2"></i>${bits}
      <div class="tu-in"><span class="tu-kick">${o.kick || ''}</span>
        <div class="as-pic">${o.img ? `<img src="${o.img}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'as-emo',textContent:'${o.emoji || '🎁'}'}))">` : `<span class="as-emo">${o.emoji || '🎁'}</span>`}</div>
        <b class="tu-name">${o.name || ''}</b>${o.line ? `<p class="tu-world">${o.line}</p>` : ''}${o.msg ? `<p class="tu-msg">${o.msg}</p>` : ''}
        <button class="tu-go">${o.btn || 'يَلّا يا بَطَل! ▶'}</button></div>`;
    document.body.appendChild(el); void el.offsetWidth; el.classList.add('on');
    (o.snd || snd.magic)();
    let closed = false; const close = () => { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => { el.remove(); res(); }, 600); };
    el.querySelector('.tu-go').onclick = close;
  });
}

/* ---------- المواجهة: عقبة (سؤالٌ واحد أو حركة) / وحش (معركة بقلوب) / صندوق مفاجأة ---------- */
function encounter(o) {   // o: {t:'obs'|'mon'|'gift', ic, name, img, hp, hero, bonus} ← يعيد true عند النجاح
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'enc ' + o.t; el.setAttribute('role', 'dialog');
    const end = ok => { el.classList.remove('on'); setTimeout(() => { el.remove(); res(ok); }, 350); };
    document.body.appendChild(el);
    const hearts = (n, max, ic = '❤️') => Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'off'}">${ic}</i>`).join('');
    const foe = () => o.img ? `<img class="foe-img" src="${o.img}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'foe-emo',textContent:'${o.ic}'}))">` : `<span class="foe-emo">${o.ic}</span>`;
    const head = sub => `<button class="x enc-x" aria-label="إغلاق">✕</button><div class="enc-top"><div class="foe" id="foe">${foe()}</div><div class="enc-ttl"><small>${sub}</small><b>${o.name}</b><div class="hp" id="e-hp"></div></div><img class="enc-me" src="${o.hero || 'img/dance.webp'}" alt=""></div>`;

    if (o.t === 'gift') {   // صندوقٌ يُلمس ثلاث مرات فينفتح
      let taps = 0;
      el.innerHTML = `<div class="enc-card"><button class="x enc-x" aria-label="إغلاق">✕</button><p class="enc-sub">🎁 صُنْدوقُ مُفاجَأَةٍ عَلى الطَّريقِ!</p><button class="gbox" id="gbox"><span>🎁</span></button><p class="enc-hint" id="ghint">اِضْغَطْ عَلى الصُّنْدوقِ ٣ مَرّاتٍ لِيَنْفَتِحَ!</p></div>`;
      el.querySelector('.enc-x').onclick = () => end(false);
      el.querySelector('#gbox').onclick = ev => {
        taps++; snd.hit(); const b = ev.currentTarget; b.classList.remove('shk'); void b.offsetWidth; b.classList.add('shk');
        el.querySelector('#ghint').textContent = taps < 3 ? `بَقِيَ ${AR(3 - taps)}!` : '✨';
        if (taps >= 3) { b.classList.add('open'); snd.magic(); setTimeout(() => end(true), 600); }
      };
      requestAnimationFrame(() => el.classList.add('on')); return;
    }

    const mon = o.t === 'mon'; let hp = mon ? o.hp : 1, me = 3, lock = false;
    el.innerHTML = `<div class="enc-card">${head(mon ? '👾 وَحْشٌ يَحْرُسُ الْجَوْهَرَةَ!' : '🚧 عَقَبَةٌ في الطَّريقِ!')}<div class="enc-q" id="e-q"></div><div class="enc-opts" id="e-opts"></div><div class="enc-foot"><span class="mehp" id="e-me"></span><span class="enc-tip">${mon ? 'كُلُّ جَوابٍ صَحيحٍ ضَرْبَةٌ لِلْوَحْشِ ⚔️' : 'أَجِبْ لِتَعْبُرَ ✨'}</span></div></div>`;
    el.querySelector('.enc-x').onclick = () => end(false);
    const paint = () => { el.querySelector('#e-hp').innerHTML = mon ? hearts(hp, o.hp, '💜') : ''; el.querySelector('#e-me').innerHTML = mon ? hearts(me, 3) : ''; };
    const flash = (sel, cls) => { const x = el.querySelector(sel); if (!x) return; x.classList.remove(cls); void x.offsetWidth; x.classList.add(cls); };
    const win = () => { snd.win(); voice(); el.querySelector('#foe').classList.add('dead'); el.querySelector('#e-q').innerHTML = mon ? '💥 هَزَمْتَ الْوَحْشَ!' : '✨ عَبَرْتَ الْعَقَبَةَ!'; el.querySelector('#e-opts').innerHTML = ''; setTimeout(() => end(true), 1300); };
    const lose = () => {
      snd.roar(); el.querySelector('#e-q').innerHTML = 'الْوَحْشُ قَوِيٌّ هذِهِ الْمَرَّةَ… خُذْ نَفَساً وَحاوِلْ مِنْ جَديدٍ! 💪';
      el.querySelector('#e-opts').innerHTML = `<button class="btn green" id="e-re">🔁 مُحاوَلَةٌ جَديدَةٌ</button><button class="btn dark" id="e-no">لاحِقاً</button>`;
      el.querySelector('#e-re').onclick = () => { hp = o.hp; me = 3; paint(); ask(); }; el.querySelector('#e-no').onclick = () => end(false);
    };
    const move = () => {   // تحدٍّ حركي بعدٍّ تنازلي
      const [ic, t] = pick(MOVES); let n = 10;
      el.querySelector('#e-q').innerHTML = `<span class="mv-ic">${ic}</span>${t}`;
      el.querySelector('#e-opts').innerHTML = `<button class="btn gold" id="e-go">▶ ابْدَأْ!</button>`;
      el.querySelector('#e-go').onclick = () => {
        snd.ok(); const b = el.querySelector('#e-opts'); b.innerHTML = `<div class="mv-count" id="mvc">${AR(n)}</div>`;
        const iv = setInterval(() => { if (!el.isConnected) return clearInterval(iv); n--; snd.tap(); const c = el.querySelector('#mvc'); if (c) c.textContent = AR(Math.max(0, n));
          if (n <= 0) { clearInterval(iv); b.innerHTML = `<button class="btn green" id="e-did">✓ فَعَلْتُها!</button>`; el.querySelector('#e-did').onclick = () => { hp--; paint(); win(); }; } }, 1000);
      };
    };
    const ask = () => {
      lock = false;
      if (!mon && Math.random() < .22) return move();
      const Q = question();
      el.querySelector('#e-q').innerHTML = Q.q;
      el.querySelector('#e-opts').innerHTML = Q.opts.map((t, i) => `<button class="eo" data-i="${i}">${t}</button>`).join('');
      el.querySelectorAll('.eo').forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const i = +b.dataset.i;
        if (i === Q.a) { b.classList.add('yes'); snd.hit(); snd.ok(); hp--; flash('#foe', 'ouch'); paint(); setTimeout(() => hp <= 0 ? win() : ask(), 750); }
        else {
          b.classList.add('no'); el.querySelectorAll('.eo')[Q.a].classList.add('yes'); snd.bad();
          if (mon) { me--; flash('.enc-me', 'ouch'); paint(); setTimeout(() => me <= 0 ? lose() : ask(), 1300); } else setTimeout(ask, 1300);   // العقبة: سؤالٌ آخر بلا عقوبة
        }
      });
    };
    paint(); ask(); if (mon) snd.roar();
    requestAnimationFrame(() => el.classList.add('on'));
  });
}

/* بطاقة القدرات (تُرسم في اللعبة وفي الخريطة القريبة) */
function statsHTML(st) {
  return SK.map(k => { const v = st[k], lv = Math.floor(v / 10) + 1; return `<div class="stt" style="--c:${STATS[k].c}"><span class="si">${STATS[k].ic}</span><span class="sn">${STATS[k].n}<small>مُسْتَوى ${AR(lv)}</small></span><div class="sb"><i style="width:${(v % 10) * 10}%"></i></div><b>${AR(v)}</b></div>`; }).join('');
}

window.Adv = { ADV_DATE, NG, STATS, SK, GEAR, GIFTS, OBS, MON, PTS, gearImg, gearOf, fullDays, statsOf, statsHTML, gift, giftLine, gemNeed, journey, nodesOf, obsOf, monOf, question, encounter, show, snd, voice, pick };
})();
