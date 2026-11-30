/* إيليافسكي — الخريطة القريبة: الطريق بين جوهرتين (نحو يومين)، وعليه عقبتان وصندوق مفاجأة ووحشٌ يحرس الجوهرة.
   إيليا يمشي بنقاطه ويقف عند كل محطةٍ لم تُحلّ. الحلّ قيدٌ في السجل (c:'quest') فيُحفظ ويُزامَن كغيره.
   ?demo=5200 يعرض الخريطة بنقاطٍ تجريبية ولا يحفظ شيئاً. */
(() => {
'use strict';
const F = window.Fort, A = window.Adv, { AR, PL, $ } = F;
const DEMO = F.num('demo'), LIVE = DEMO == null, W = 800, H = 1100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let S;
if (!LIVE) {
  S = F.season(null); S.start = F.ymd(new Date(Date.now() - 4 * 864e5));
  if (DEMO) S.log = { demo0: { c: 'parent', p: Math.round(DEMO), d: F.today(), t: Date.now() - 1000 } };
} else { const st = F.lget(F.KEY, null); S = st && st.rby && (st.rst || 0) >= F.SEASON ? st : F.season(null); }
function add(e) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  S.log = S.log || {}; S.log[id] = Object.assign({ d: F.today(), t: Date.now() }, e);
  if (LIVE) { F.lset(F.KEY, S); window.EliaSave && EliaSave.push(); }
}

/* الطريق: منحنى متعرّج من أسفل الخريطة إلى أعلاها */
const P = Array.from({ length: 241 }, (_, i) => { const u = i / 240; return [400 + 235 * Math.sin(u * Math.PI * 2.3 + .5) * (1 - .25 * u), 985 - 800 * u]; });
const at = f => { const x = clamp(f, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)), s = x - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * s, P[i][1] + (P[i + 1][1] - P[i][1]) * s]; };
const D = 'M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const DECO = [['🌴', '☁️', '⛵', '🐚'], ['🏢', '🚦', '🏬', '🚕'], ['🌲', '🌳', '🍄', '🦋'], ['🏝️', '🌊', '🐬', '⛵'], ['🪐', '⭐', '🌟', '☄️'], ['🌋', '🪨', '🔥', '🦴'], ['👑', '🪙', '🎆', '💰']];

const svg = $('#near');
let shown = 0, J = null, busy = false, lastLeg = -1;

function draw() {
  const k = F.tierOf(J.total, J.G), T = F.TIERS[k], R = rng(77 + (J.done ? 99 : J.j) * 131);
  let h = `<defs><linearGradient id="nbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.bg2}"/><stop offset="1" stop-color="${T.bg1}"/></linearGradient>
    <radialGradient id="nsun" cx=".5" cy=".12" r=".7"><stop offset="0" stop-color="${T.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient>
    <filter id="nglw" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect width="${W}" height="${H}" fill="url(#nbg)"/><rect width="${W}" height="${H}" fill="url(#nsun)"/>`;
  let placed = [], tries = 0;
  while (placed.length < 20 && tries++ < 900) {   // زينة العالم بعيداً عن الطريق
    const x = 40 + R() * 720, y = 70 + R() * 990; let ok = true;
    for (let i = 0; i < P.length; i += 4) if (Math.hypot(P[i][0] - x, P[i][1] - y) < 105) { ok = false; break; }
    if (ok) for (const q of placed) if (Math.hypot(q[0] - x, q[1] - y) < 90) { ok = false; break; }
    if (ok) placed.push([x, y]);
  }
  placed.forEach(([x, y], i) => { h += `<text class="hop" x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="${(40 + R() * 34).toFixed(0)}" text-anchor="middle" opacity=".85" style="animation-delay:-${(R() * 4).toFixed(1)}s;animation-duration:${(3.5 + R() * 3).toFixed(1)}s">${DECO[k][i % 4]}</text>`; });
  h += `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${D}" stroke="#0b0730" stroke-width="62"/><path d="${D}" stroke="${T.t2}" stroke-width="44"/><path d="${D}" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-dasharray="4 20"/>
    <path id="n-done" d="${D}" pathLength="1" stroke="${T.t1}" stroke-width="24" filter="url(#nglw)" stroke-dasharray="0 1"/><path id="n-done2" d="${D}" pathLength="1" stroke="#fff" stroke-width="7" opacity=".85" stroke-dasharray="0 1"/></g>`;
  if (J.done) {
    const [x, y] = at(1); h += `<g transform="translate(${x} ${y - 30})"><text font-size="150" text-anchor="middle" y="40">👑</text></g>`;
  } else {
    const [sx, sy] = at(0);
    h += `<g transform="translate(${sx.toFixed(0)} ${sy.toFixed(0)})"><circle r="34" fill="#fff" stroke="#0b0730" stroke-width="5"/><text y="13" text-anchor="middle" font-size="36">${J.gems ? '💎' : '🚩'}</text><text class="lbl-s" y="70" text-anchor="middle">${J.gems ? 'الْجَوْهَرَةُ ' + AR(J.gems) : 'الْبِدايَة'}</text></g>`;
    J.nodes.forEach((n, i) => {
      const [x, y] = at(n.f), w = J.wait && J.wait.id === n.id, side = x > 400 ? -1 : 1;
      if (n.t === 'mon') {
        const m = A.monOf(J.j);
        h += `<g class="nd mon ${w ? 'wait' : ''}" data-id="${n.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${w ? '<circle class="pls" r="110" fill="#ff4fa3" opacity=".45"/>' : ''}
          <text class="gemtop" y="-150" text-anchor="middle" font-size="74">💎</text>
          <image class="monimg" href="${m.img}" x="-95" y="-125" width="190" height="190"/><text class="monemo" y="10" text-anchor="middle" font-size="120">${m.ic}</text>
          <g transform="translate(0 92)"><rect x="-150" y="-24" width="300" height="48" rx="24" fill="#0b0730" fill-opacity=".85" stroke="#ff4fa3" stroke-width="4"/><text class="lbl-s" y="9" text-anchor="middle">${m.n} ${'💜'.repeat(m.hp)}</text></g></g>`;
      } else {
        const [ic, nm] = n.t === 'gift' ? ['🎁', 'صُنْدوقُ مُفاجَأَةٍ'] : A.obsOf(J.j, i ? 1 : 0);
        h += `<g class="nd ${n.t} ${n.ok ? 'ok' : ''} ${w ? 'wait' : ''}" data-id="${n.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${w ? `<circle class="pls" r="70" fill="${T.t1}" opacity=".5"/>` : ''}
          <circle r="46" fill="${n.ok ? '#21b25b' : '#fff'}" stroke="#0b0730" stroke-width="5"/><text y="17" text-anchor="middle" font-size="50">${n.ok ? '✓' : ic}</text>
          <g transform="translate(${side * 150} 0)"><rect x="-96" y="-24" width="192" height="48" rx="16" fill="#0b0730" fill-opacity=".8" stroke="${T.t1}" stroke-width="3"/><text class="lbl-s" y="9" text-anchor="middle">${n.ok ? '✓ ' : ''}${nm}</text></g></g>`;
      }
    });
  }
  h += `<g id="n-me"><ellipse cx="0" cy="6" rx="52" ry="14" fill="#0b0730" opacity=".4"/><image href="${A.gearImg(A.gearOf(S))}" x="-75" y="-200" width="150" height="210" preserveAspectRatio="xMidYMax meet"/>
    <g transform="translate(0 44)"><rect x="-62" y="-20" width="124" height="38" rx="19" fill="${T.t1}" stroke="#0b0730" stroke-width="4"/><text y="8" text-anchor="middle" font-size="22" fill="#0b0730">إيليا</text></g></g>`;
  svg.innerHTML = h;
  svg.querySelectorAll('.monimg').forEach(im => { im.addEventListener('error', () => im.remove()); im.addEventListener('load', () => { const t = im.parentNode.querySelector('.monemo'); if (t) t.remove(); }); });
  place(shown);
}
function place(f) {
  const [x, y] = at(f), me = svg.querySelector('#n-me'); if (me) me.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  ['n-done', 'n-done2'].forEach(id => { const p = svg.querySelector('#' + id); if (p) p.setAttribute('stroke-dasharray', `${f.toFixed(4)} 1`); });
}
let tv = 0;
function travel(to, dur = 1800) {
  return new Promise(res => {
    const from = shown, t0 = performance.now(), my = ++tv;
    if (F.REDUCE || Math.abs(to - from) < .002) { shown = to; place(to); return res(); }
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const step = now => { if (my !== tv) return res(); const k = Math.min(1, (now - t0) / dur); shown = from + (to - from) * ease(k); place(shown); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
    setTimeout(() => { if (my === tv && shown !== to) { shown = to; place(to); res(); } }, dur + 500);
  });
}
let bt = 0;
function banner(small, big) { const b = $('#mbanner'); clearTimeout(bt); b.innerHTML = `<small>${small}</small><b>${big}</b>`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); bt = setTimeout(() => b.classList.remove('on'), 3200); }

function hud() {
  const st = A.statsOf(S);
  $('#gemrow').innerHTML = Array.from({ length: A.NG }, (_, i) => `<i class="${i < J.gems ? 'on' : i === J.gems ? 'next' : ''}">💎</i>`).join('');
  $('#n-gems').textContent = AR(J.gems); $('#n-gems-s').textContent = `مِنْ ${AR(A.NG)}`;
  $('#n-left').textContent = J.done ? '👑' : AR(J.left); $('#n-cp').textContent = AR(st.cp);
  $('#stats').innerHTML = A.statsHTML(st);
  const c = $('#ncta');
  if (J.done) { c.innerHTML = `<p>👑 جَمَعْتَ الْجَواهِرَ الْخَمْسَ عَشْرَةَ كُلَّها… أَنْتَ بَطَلُ الْأَبْطالِ!</p>`; return; }
  const w = J.wait, m = A.monOf(J.j);
  if (w) c.innerHTML = `<button class="btn ${w.t === 'mon' ? 'pink' : 'gold'} ngo" id="ngo">${w.t === 'mon' ? `⚔️ واجِهِ الْوَحْشَ: ${m.n}!` : w.t === 'gift' ? '🎁 اِفْتَحْ صُنْدوقَ الْمُفاجَأَةِ!' : '🚧 حُلَّ اللُّغْزَ وَاعْبُرْ!'}</button>`;
  else { const nx = J.nodes.find(n => !n.ok), nd = Math.max(1, Math.ceil(J.lo + nx.f * (J.hi - J.lo) - J.total));
    c.innerHTML = `<p>اِجْمَعْ <b>${AR(nd)}</b> نُقْطَة لِتَصِلَ إِلى ${nx.t === 'mon' ? 'الْوَحْشِ وَالْجَوْهَرَةِ 👾💎' : nx.t === 'gift' ? 'صُنْدوقِ الْمُفاجَأَةِ 🎁' : 'الْعَقَبَةِ التّالِيَةِ 🚧'}</p><a class="btn theme ngo" href="./#quests">◀ إِلى مُهِمّاتِ الْيَوْمِ</a>`; }
  const b = $('#ngo'); if (b && b.tagName === 'BUTTON') b.onclick = () => run(J.wait);
}
async function refresh(animate = true) {
  J = A.journey(S); F.applyTheme(F.tierOf(J.total, J.G));
  const leg = J.done ? A.NG : J.j; if (leg !== lastLeg) { shown = 0; lastLeg = leg; }
  draw(); hud();
  const to = J.done ? 1 : J.wait ? J.wait.f - (J.wait.t === 'mon' ? .19 : .06) : J.pos;   // يقف قبل المحطة بقليل فلا يغطّيها if (animate) await travel(to); else { tv++; shown = to; place(to); }
}
async function run(n) {
  if (busy || !n || !J.wait || J.wait.id !== n.id) return; busy = true;
  const hero = A.gearImg(A.gearOf(S)), j = J.j;
  try {
    if (n.t === 'gift') {
      if (await A.encounter({ t: 'gift' })) { const gf = A.gift(null, 3, 5); add({ c: 'quest', k: n.id, g: 1, p: A.PTS.gift, n: 'فَتَحَ صُنْدوقَ الْمُفاجَأَةِ عَلى الطَّريقِ' }); add(gf);
        await A.show({ kick: '🎁 مُفاجَأَة!', emoji: gf.ic, name: gf.n, line: `${A.giftLine(gf)} · ${PL(A.PTS.gift)} نُقْطَة`, msg: 'هَدِيَّةٌ رَفَعَتْ قُدْرَتَكَ… أَكْمِلِ الطَّريقَ! ⚡', btn: 'خُذْها! ▶' }); }
    } else if (n.t === 'obs') {
      const [ic, nm] = A.obsOf(j, n.id.endsWith('b') ? 1 : 0);
      if (await A.encounter({ t: 'obs', ic, name: nm, hero })) { add({ c: 'quest', k: n.id, p: A.PTS.obs, n: `عَبَرَ الْعَقَبَةَ: ${nm}` }); banner('✨ عَبَرْتَ الْعَقَبَةَ!', `${PL(A.PTS.obs)} · 🧠 ${PL(2)}`); }
    } else {
      const m = A.monOf(j);
      if (await A.encounter({ t: 'mon', ic: m.ic, name: m.n, img: m.img, hp: m.hp, hero })) { add({ c: 'quest', k: n.id, m: 1, p: A.PTS.mon, n: `هَزَمَ ${m.n} وَأَخَذَ الْجَوْهَرَةَ ${AR(j + 1)}` });
        await A.show({ kick: '💎 جَوْهَرَةٌ جَديدَةٌ!', emoji: '💎', name: `الْجَوْهَرَةُ ${AR(j + 1)}`, line: `${PL(A.PTS.mon)} نُقْطَة · 💪 الْقُوَّة ${PL(3)}`, msg: j + 1 >= A.NG ? 'جَمَعْتَ الْجَواهِرَ كُلَّها! 👑' : 'طَريقٌ جَديدٌ يَنْفَتِحُ أَمامَكَ بِعَقَباتٍ وَوَحْشٍ جَديدٍ!', snd: A.snd.win }); }
    }
  } finally { busy = false; }
  refresh();
}
svg.addEventListener('click', e => {
  const g = e.target.closest('.nd'); if (!g || J.done) return;
  const n = J.nodes.find(x => x.id === g.dataset.id); if (!n) return;
  if (n.ok) return banner('✓ عَبَرْتَها', 'أَحْسَنْتَ يا بَطَل!');
  if (J.wait && J.wait.id === n.id) return run(n);
  const first = J.nodes.find(x => !x.ok);
  if (first.id !== n.id) return banner('🔒 لَيْسَ الْآنَ', 'اعْبُرْ ما قَبْلَها أَوَّلاً');
  banner('🏃 اِقْتَرِبْ أَكْثَرَ', `باقي ${AR(Math.max(1, Math.ceil(J.lo + n.f * (J.hi - J.lo) - J.total)))} نُقْطَة لِتَصِلَ`);
});

F.boot();
if (!LIVE) $('#demo').hidden = false;
refresh(false).then(() => { const to = shown; shown = 0; place(0); setTimeout(() => travel(to, 2000), 400); });
if (window.EliaSave && LIVE) EliaSave.on(F.KEY, st => { if (!st || !st.start || busy) return; if (!(st.rby && (st.rst || 0) >= F.SEASON)) return; S = st; refresh(); });
window.__near = { get S() { return S; }, get J() { return J; }, add, refresh, run };
})();
