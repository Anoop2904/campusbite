{
const D = window.CB_DATA, CB = window.CB, IMG = window.CB_IMG || {}, ILL = window.CB_ILL || {}, $ = (s) => document.querySelector(s);
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], MEALS = ['breakfast', 'lunch', 'snacks', 'dinner'];
const byId = Object.fromEntries(D.dishes.map((d) => [d.id, d]));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rs = (n) => '\u20B9' + Math.round(n).toLocaleString('en-IN');
const T = CB.fmtTime, cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const round10 = (n) => Math.round(n / 10) * 10;
const listText = (t) => { const a = String(t || '').split(/\s*[,/]\s*/).filter(Boolean).map((x, k) => (k ? x.toLowerCase() : x)); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || ''; };

// ---------- state ----------
// The demo runs in a named sample month, January 2027 (31 days, the 1st is a Friday), so the date sets the weekday.
const MONTH = 'Jan', MONTH_LONG = 'January 2027', wk = (day) => DAYS[(4 + day - 1) % 7];
const fresh = () => ({
  view: 'entry', inChat: false, setupDone: false, setupStep: 0, name: 'Anoop', campus: 'IIT Kharagpur', hostel: 'Azad Hall', diet: 'v', vrat: false,
  budgetMonth: 3500, gate: 23 * 60, mess: JSON.parse(JSON.stringify(D.sampleMess)), messDay: null, week: false,
  timetable: [
    { day: 'Mon', start: 840, name: 'DSA lecture' }, { day: 'Mon', start: 960, name: 'Physics lab' }, { day: 'Tue', start: 540, name: 'Maths' },
    { day: 'Tue', start: 900, name: 'Workshop' }, { day: 'Wed', start: 660, name: 'DSA lecture' }, { day: 'Wed', start: 840, name: 'EE lab' },
    { day: 'Thu', start: 600, name: 'Physics' }, { day: 'Thu', start: 930, name: 'Tutorial' }, { day: 'Fri', start: 540, name: 'Maths' }, { day: 'Fri', start: 840, name: 'Design studio' }],
  history: D.history.map((h) => ({ ...h })), clock: { now: 13 * 60 + 10, weekday: 'Mon', day: 25 },
  chat: [], co: null, placed: null, notif: null, sheet: null, edit: null, nudged: {}, taste: { likes: {}, dislikes: {} }, remind: { breakfast: true, lunch: true, dinner: true },
});
const KEY = 'campusbite4';
let S = fresh(), hadSaved = false, intro = true;
try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.v === 4) { S = { ...S, ...saved.s, sheet: null, notif: null }; hadSaved = S.view !== 'entry' || S.chat.length > 0 || S.history.length !== D.history.length; } } catch (e) {}
const save = () => { try { const { sheet, notif, ...keep } = S; localStorage.setItem(KEY, JSON.stringify({ v: 4, s: keep })); } catch (e) {} };
const ctx = (over = {}) => ({ now: S.clock.now, weekday: S.clock.weekday, day: S.clock.day, daysInMonth: 31, budgetMonth: +S.budgetMonth || 0, diet: S.diet, vrat: S.vrat,
  gate: S.gate, timetable: S.timetable, mess: S.mess, history: S.history, likes: (S.taste || {}).likes || {}, dislikes: (S.taste || {}).dislikes || {}, ...over });
const dateLabel = () => S.clock.weekday + ' ' + S.clock.day + ' ' + MONTH;
const A = { msg: -1, until: 0 };
const animating = (i) => i === A.msg && Date.now() < A.until;

// ---------- icons, brand, pictures ----------
const P = {
  back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', send: '<path d="M5 12h13M12 5l7 7-7 7"/>', chev: '<path d="M6 9l6 6 6-6"/>', right: '<path d="M9 5l7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', check: '<path d="M5 12.5 10 17l9-10"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15zM5 19l7-7"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  pin: '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>', mess: '<path d="M3 12h18a9 9 0 0 1-18 0zM8 4c0 2 2 2 2 4M12 3c0 2 2 2 2 4M16 4c0 2 2 2 2 4"/>',
  up: '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7"/>', down: '<path d="M7 13V4H4v9zM7 13l4 8a2 2 0 0 0 2-2v-4h6a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 4H7"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
};
const ic = (n, sz = 20, col = 'currentColor', w = 2) => '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="' + (n === 'star' && w === 0 ? col : 'none') + '" stroke="' + col + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>';
// CampusBite mark: a plate with a bite taken out, in Swiggy orange
const logo = (sz = 22) => '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" aria-hidden="true"><defs><mask id="bm' + sz + '"><rect width="24" height="24" fill="#fff"/><circle cx="19.5" cy="5" r="4.6" fill="#000"/></mask></defs><g mask="url(#bm' + sz + ')"><circle cx="12" cy="12" r="9.5" fill="#fff"/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#FF5200" stroke-width="2"/></g></svg>';
const ill = (k, cls = '', alt = '') => ILL[k] ? '<span class="ill ' + cls + '"><img src="' + ILL[k] + '" alt="' + esc(alt) + '"' + (alt ? '' : ' aria-hidden="true"') + '></span>' : '';
const CAT_E = { biryani: '\uD83C\uDF5B', rice: '\uD83C\uDF5A', khichdi: '\uD83C\uDF72', bowl: '\uD83E\uDD57', chinese: '\uD83E\uDD61', maggi: '\uD83C\uDF5C', noodles: '\uD83C\uDF5C', north: '\uD83C\uDF5B',
  thali: '\uD83C\uDF71', roll: '\uD83C\uDF2F', momos: '\uD83E\uDD5F', pizza: '\uD83C\uDF55', burger: '\uD83C\uDF54', drink: '\uD83E\uDD64', dessert: '\uD83C\uDF6E', paratha: '\uD83E\uDED3', south: '\uD83E\uDD5E', snack: '\uD83C\uDF5F', side: '\uD83E\uDD63' };
const NAME_E = [[/chai|filter coffee/i, '\u2615'], [/cold coffee|shake/i, '\uD83E\uDD64'], [/lassi/i, '\uD83E\uDD5B'], [/omelette/i, '\uD83C\uDF73'], [/chicken 65/i, '\uD83C\uDF57'], [/garlic bread/i, '\uD83E\uDD56'],
  [/samosa|kachori/i, '\uD83E\uDD5F'], [/chaat|poha/i, '\uD83E\uDD63'], [/lava|brownie/i, '\uD83C\uDF70'], [/fruit/i, '\uD83C\uDF53'], [/gulab|rasgulla/i, '\uD83C\uDF61'], [/jalebi/i, '\uD83E\uDD68'], [/kulfi/i, '\uD83C\uDF68'], [/doi/i, '\uD83C\uDF6E'], [/fish/i, '\uD83D\uDC1F']];
const emo = (d) => { for (const [re, e] of NAME_E) if (re.test(d.name)) return e; return CAT_E[d.cat] || '\uD83C\uDF7D\uFE0F'; };
const dishPic = (d, cls = '') => { const src = IMG[d.id] || IMG[d.cat]; return '<span class="dish ' + cls + '">' + (src ? '<img src="' + esc(src) + '" alt="">' : '<span class="fx" aria-hidden="true">' + emo(d) + '</span>') + '</span>'; };
const vmark = (d) => '<span class="vm ' + (d.diet === 'n' ? 'nv' : d.diet === 'e' ? 'eg' : '') + '" role="img" aria-label="' + ({ v: 'Veg', e: 'Contains egg', n: 'Non-veg' })[d.diet] + '"><i></i></span>';
const DIET = { v: 'Veg', e: 'Veg and egg', n: 'Any food', jain: 'Jain' };
const FI = { mess: 'mess', clock: 'clock', wallet: 'wallet', heart: 'up', star: 'star', spark: 'spark', alert: 'info' };

// ---------- the request, as editable parts ----------
const CATKW = { biryani: 'biryani', momos: 'momos', maggi: 'maggi', pizza: 'pizza', burger: 'burger', roll: 'roll', paratha: 'paratha', thali: 'thali', chinese: 'chinese', south: 'dosa', khichdi: 'khichdi', drink: 'drink', snack: 'snack', rice: 'rice', bowl: 'bowl', dessert: 'dessert' };
function reqOf(p) {
  if (!p) return null;
  let dl = null;
  if (p.classAt) dl = { k: 'class', at: p.classAt };
  else if (p.deadlineWhy && /^within/.test(p.deadlineWhy)) dl = { k: 'within', m: +p.deadlineWhy.match(/\d+/)[0] };
  else if (p.deadline != null) dl = { k: 'by', at: p.deadline };
  return { moods: (p.moods || []).filter((m) => !(m === 'sweet' && (p.cats || []).includes('dessert'))), cats: p.cats || [], ingr: p.ingr || [], excl: p.excl || [], mild: !!p.mild, meal: p.meal || null,
    budget: p.budget || null, total: !!p.budgetTotal, each: !!p.budgetEach, group: p.group || 1, dl, vrat: !!p.vrat, late: !!p.late, novel: !!p.novel, usual: !!p.usual };
}
function buildQ(r) {
  const w = [];
  if (r.usual) w.push('my usual'); if (r.novel) w.push('something different');
  r.moods.forEach((m) => w.push(m === 'sweet' ? 'something sweet' : m));
  r.ingr.forEach((x) => w.push(x)); r.cats.forEach((c) => w.push(CATKW[c] || c)); if (r.meal) w.push(r.meal);
  if (!w.length) w.push('something');
  r.excl.forEach((x) => w.push(x === 'sweet' ? 'nothing sweet' : 'no ' + x));
  if (r.mild) w.push('not spicy'); if (r.vrat) w.push('vrat'); if (r.late) w.push('late night');
  if (r.group > 1) w.push('for ' + r.group);
  if (r.budget) w.push('under \u20B9' + r.budget + (r.group > 1 ? (r.total ? ' total' : ' each') : ''));
  if (r.dl) w.push(r.dl.k === 'class' ? 'before my ' + T(r.dl.at) + ' class' : r.dl.k === 'within' ? 'within ' + r.dl.m + ' min' : 'by ' + T(r.dl.at));
  return cap(w.join(' '));
}
function reqChips(r) {
  if (!r) return [];
  const c = [['diet', DIET[S.diet] + (S.vrat || r.vrat ? ', vrat' : '')]];
  r.ingr.forEach((x) => c.push(['food', cap(x)])); r.cats.forEach((x) => c.push(['food', CB.CAT_LABEL[x] || cap(x)]));
  if (r.meal) c.push(['meal', cap(r.meal)]); r.moods.forEach((m) => c.push(['mood:' + m, cap(m)]));
  r.excl.forEach((x) => c.push(['excl:' + x, x === 'sweet' ? 'No sweets' : 'No ' + x])); if (r.mild) c.push(['mild', 'Mild only']);
  c.push(['budget', r.budget ? 'Up to ' + rs(r.budget) + (r.group > 1 ? (r.total ? ' total' : ' each') : '') : 'Any budget']);
  if (r.group > 1) c.push(['group', 'For ' + r.group]);
  c.push(['time', r.dl ? (r.dl.k === 'class' ? 'By ' + T(r.dl.at - 10) + ', before class' : r.dl.k === 'within' ? 'Within ' + r.dl.m + ' min' : 'By ' + T(r.dl.at)) : 'Any time']);
  return c;
}

// ---------- the agent ----------
function stepsFor(res) {
  const s = [], m = res.mess, mo = res.mo;
  s.push(m ? ['Checked your mess', cap(m.meal) + ' is ' + listText(m.dish) + (m.skip ? ', a likely skip' : '')] : ['Checked your mess', 'Mess is closed now']);
  if (mo) s.push(['Checked your budget', moneyLeft(mo) + (res.budget ? ', cap ' + rs(res.budget) : '')]);
  s.push(res.deadline != null ? ['Checked your timetable', 'At your gate by ' + T(res.deadline)] : ['Checked the hostel gate', 'Gate shuts at ' + T(S.gate)]);
  s.push(['Applied your diet', DIET[S.diet] + (S.vrat ? ', vrat' : '') + ', never relaxed']);
  s.push(res.blocked ? ['Ranked sample dishes', 'None passed every rule', 1] : ['Ranked ' + res.count + ' sample dish' + (res.count === 1 ? '' : 'es'), 'From ' + res.kitchens + ' kitchen' + (res.kitchens === 1 ? '' : 's')]);
  return s;
}
function snapshotRes(res, q, extra = {}) {
  const p = res.p || { moods: [], excl: [] };
  return { q, reason: res.reason, facts: res.facts || [], notes: res.notes || [], chips: res.chips || [], blocked: res.blocked || null, steps: stepsFor(res), count: res.count || 0,
    group: p.group || 1, req: reqOf(res.p), budget: res.budget || null, budgetTotal: !!(p.budgetTotal && (p.group || 1) > 1), sweet: (p.moods || []).includes('sweet') || (p.excl || []).includes('sweet'), seen: [],
    picks: res.picks.map((x) => ({ id: x.d.id, per: x.per, total: x.pr.total, eta: x.eta, arrive: x.arrive, line: x.line, why: x.whyThis || [], ratings: x.ratings })), ...extra };
}
const STEP_MS = 300;
function ask(text, opts = {}) {
  text = (text || '').trim();
  if (!text && !opts.snap) return;
  S.view = 'ai'; S.inChat = true; S.sheet = null;
  const snap = opts.snap || snapshotRes(CB.recommend(text, ctx(), { exclude: opts.seen || [] }), text, { seen: opts.seen || [], refined: !!opts.refine });
  if (text || opts.label) S.chat.push({ role: 'u', text: opts.label || text });
  S.chat.push({ role: 'a', pending: true, steps: snap.steps });
  A.msg = S.chat.length - 1; A.until = Date.now() + 99999;
  render(); scrollEnd();
  setTimeout(() => {
    S.chat[S.chat.length - 1] = { role: 'a', ...snap, via: opts.via || null, viaLabel: opts.viaLabel || null };
    A.msg = S.chat.length - 1; A.until = Date.now() + 1500;
    save(); render(); scrollEnd();
  }, reduce ? 150 : snap.steps.length * STEP_MS + 500);
}
function say(m, label) { S.view = 'ai'; S.inChat = true; S.sheet = null; if (label) S.chat.push({ role: 'u', text: label }); S.chat.push({ role: 'a', ...m }); save(); render(); scrollEnd(); }
const scrollEnd = () => requestAnimationFrame(() => { const last = document.querySelector('.conv > :last-child'); if (last) last.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); });

// ---------- entry: the existing food app, with one new card ----------
function entryView() {
  const rest = ['bb', 'mm', 'hkd', 'pg'].map((id) => D.restaurants[id]).filter(Boolean);
  const cats = [['biryani', 'Biryani'], ['momos', 'Momos'], ['pizza', 'Pizza'], ['roll', 'Rolls'], ['paratha', 'Paratha'], ['maggi', 'Maggi'], ['dessert', 'Desserts'], ['south', 'Dosa']];
  return '<div class="home"><div class="tp"><div class="sp"><b>' + ic('pin', 18, '#FF5200', 2.4) + esc(S.hostel) + ' ' + ic('chev', 16, '#1B1E24', 2.4) + '</b><span>' + esc(S.campus) + '</span></div><div class="av">' + esc(S.name.charAt(0)) + '</div></div>' +
    '<div style="font-size:18px;font-weight:800;margin:2px 0 12px">' + greet() + ', ' + esc(S.name) + '</div>' +
    '<div class="srch">' + ic('search', 20, '#686B78') + '<span>Search for \u2018biryani\u2019</span></div>' +
    '<button class="aic" data-act="enter"><span class="sp"><span class="new">NEW \u00B7 STUDENT MODE</span><h3>Ask CampusBite</h3><p>Food that fits your mess menu, classes and budget.</p><span class="go">Try it ' + ic('send', 15, '#FF5200', 2.6) + '</span></span>' + ill('cook') + '</button>' +
    '<div class="hsec"><h2>What\u2019s on your mind?</h2><div class="cats">' + cats.map(([c, l]) => '<div><span class="dish"><span class="fx">' + CAT_E[c] + '</span></span>' + l + '</div>').join('') + '</div></div>' +
    '<div class="hsec"><h2>Restaurants near your hostel</h2>' + rest.map((r) => { const d = D.dishes.find((x) => x.rid === r.id); return '<div class="rest">' + dishPic(d) + '<div class="sp"><b>' + esc(r.name) + '</b><span>\u2605 ' + r.rating.toFixed(1) + ' \u00B7 ' + CB.eta(r) + ' min \u00B7 ' + r.km + ' km</span><span>' + esc(r.cuisine || '') + '</span></div></div>'; }).join('') + '</div>' +
    '<p class="demo">Stand-in for the existing app home. Only the Ask CampusBite card is new.</p></div>' +
    '<nav class="tabs" aria-hidden="true"><span class="on">' + ic('home', 22) + 'Home</span><span>' + ic('search', 22) + 'Search</span><span>' + ic('bag', 22) + 'Orders</span><span>' + ic('user', 22) + 'Account</span></nav>';
}

// ---------- student home ----------
const demoPill = () => '<button class="pill" data-act="demo" aria-label="Demo menu">' + ic('sliders', 15) + 'Demo</button>';
const bar = () => '<header class="bar"><button class="ib" data-act="' + (S.inChat ? 'home' : 'exit') + '" aria-label="' + (S.inChat ? 'Back to student home' : 'Back to app home') + '">' + ic('back', 20) + '</button>' +
  '<button class="t" data-act="go" data-v="profile" aria-label="Edit hostel and profile"><b>' + esc(S.hostel) + '</b><span>' + esc(S.campus) + ' \u00B7 Student mode</span></button>' + demoPill() + '</header>';
const pageBar = (title) => '<header class="bar"><button class="ib" data-act="go" data-v="ai" aria-label="Back">' + ic('back', 20) + '</button><h2>' + esc(title) + '</h2>' + demoPill() + '</header>';
function greet() { const h = S.clock.now / 60; return h < 4 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Late night'; }
const nextClass = (c) => S.timetable.filter((t) => t.day === c.weekday && t.start > c.now).sort((a, b) => a.start - b.start)[0];
function plan() {
  const c = ctx(), mess = CB.messNow(c), mo = CB.month(c), nc = nextClass(c);
  const meal = mess ? mess.meal : null, capB = mo.perDay < 150 ? Math.max(80, round10(mo.perDay)) : 150;
  const soon = !!(nc && nc.start - c.now <= 180 && nc.start - c.now >= 35);
  const q = (meal === 'snacks' ? 'Snack' : 'Filling ' + (meal || 'food')) + ' under \u20B9' + capB + (soon ? ' before my ' + T(nc.start) + ' class' : '');
  const label = 'Find ' + (meal === 'snacks' ? 'a snack' : meal || 'food') + (soon ? ' by ' + T(nc.start - 10) : ' under \u20B9' + capB);
  return { c, mess, mo, nc, soon, q, label };
}
const status = (skip) => '<span class="tag ' + (skip ? 'bad' : 'ok') + '">' + (skip ? 'Likely skip' : 'Looks OK') + '</span>';
function messCard(P) {
  const m = P.mess;
  if (!m) return '<div class="card mess"><div class="top">' + ill('gate') + '<div class="sp"><div class="k">Mess closed</div><h3>Hungry after dinner?</h3><p class="m">Gate shuts at ' + T(S.gate) + '</p></div></div><button class="btn" data-act="ask" data-q="' + esc(P.q) + '">' + esc(P.label) + '</button></div>';
  return '<div class="card mess"><div class="top">' + ill('thali') + '<div class="sp"><div class="k"><span>' + cap(m.meal) + ' \u00B7 mess</span>' + status(m.skip) + '</div><h3>' + esc(listText(m.dish)) + '</h3><p class="m">' + (P.c.now >= m.start ? 'Serving till ' : 'From ') + T(P.c.now >= m.start ? m.end : m.start) + '</p></div></div>' +
    '<button class="btn" data-act="ask" data-q="' + esc(P.q) + '">' + esc(P.label) + '</button><button class="lnk" style="display:flex;margin:4px auto -8px" data-act="go" data-v="mess">See the full week\u2019s menu ' + ic('right', 14, 'currentColor', 2.6) + '</button></div>';
}
function duo(P) {
  return '<div class="duo"><button class="card mini" data-act="go" data-v="profile">' + ill('clock') + '<span><span class="lb">Next class</span><b>' + (P.nc ? T(P.nc.start) : 'None today') + '</b><span class="m ell">' + (P.nc ? esc(P.nc.name) : 'Free for the day') + '</span></span></button>' +
    '<button class="card mini" data-act="go" data-v="budget">' + ill('wallet') + '<span><span class="lb">' + (P.mo.left < 0 ? 'Over budget' : 'Budget left') + '</span><b>' + rs(Math.abs(P.mo.left)) + '</b><span class="m">' + rs(P.mo.perDay) + '/day \u00B7 ' + P.mo.daysLeft + ' days</span></span></button></div>';
}
function quick(P) {
  return '<div class="sec"><div class="sh"><h2>Quick requests</h2></div><div class="quick"><div class="col">' +
    '<button class="qb" data-act="ask" data-q="Something filling under \u20B9150"><span class="i">' + ic('spark', 17) + '</span>Filling under \u20B9150</button>' +
    (P.nc ? '<button class="qb" data-act="ask" data-q="' + esc('Something filling before my ' + T(P.nc.start) + ' class') + '"><span class="i">' + ic('clock', 17) + '</span>Before my class</button>'
      : '<button class="qb" data-act="ask" data-q="Something light"><span class="i">' + ic('leaf', 17) + '</span>Something light</button>') +
    '</div><button class="sup" data-act="ask" data-q="Surprise me">' + ill('surprise') + 'Surprise me</button></div></div>';
}
function laterCard(P) {
  const order = ['breakfast', 'lunch', 'dinner'], cur = P.mess ? P.mess.meal : null;
  const meal = order[cur ? (cur === 'snacks' ? 2 : order.indexOf(cur) + 1) : 3]; if (!meal) return '';
  const dish = (S.mess[P.c.weekday] || {})[meal]; if (!dish) return '';
  const start = D.messTimes[meal][0], skip = CB.isSkip(dish), on = S.remind[meal] !== false;
  return '<div class="sec"><div class="sh"><h2>Later today</h2></div><div class="card"><div class="later">' + ill('bell', 's') + '<div class="sp"><div class="row" style="justify-content:space-between;gap:8px"><b>' + cap(meal) + ' at ' + T(start) + '</b>' + status(skip) + '</div><p class="s14 mut" style="margin-top:2px">' + esc(listText(dish)) + '</p></div></div>' +
    '<div class="row" style="justify-content:space-between;margin-top:8px"><label class="tog"><input type="checkbox" id="rem" data-meal="' + meal + '"' + (on ? ' checked' : '') + '><i></i>Remind me at ' + T(start - 30) + '</label><button class="lnk" data-act="preview" data-meal="' + meal + '">Preview ' + ic('right', 14, 'currentColor', 2.6) + '</button></div></div></div>';
}
function radarView() {
  const rows = D.radar.filter((r) => r[1] >= 10).sort((a, b) => b[1] - a[1]).slice(0, 4), max = Math.max(...rows.map((r) => r[1]));
  return '<div class="sec"><div class="sh"><h2>Craving Radar</h2><span class="tag">Sample campus orders</span></div><div class="card radar" style="padding:4px 16px">' +
    rows.map(([k, n]) => '<button class="r" data-act="ask" data-q="' + esc(k) + '"><b>' + esc(k) + '</b><span class="n">' + n + '</span><span class="br"><i style="width:' + Math.round((n / max) * 100) + '%"></i></span></button>').join('') + '</div>' +
    '<p class="s12 mut" style="margin-top:8px">Orders in the last hour from ' + esc(S.campus) + ', simulated.</p></div>';
}
const HOLDERS = ['What do you feel like eating?', 'Filling under \u20B9150 before class', 'Momos for 3 under \u20B9400 total', 'Nothing sweet, something light'];
const dock = () => '<div class="dock"><form data-form="ask"><input id="q" name="q" autocomplete="off" enterkeyhint="send" placeholder="' + (S.inChat ? 'Ask for something else' : HOLDERS[0]) + '" aria-label="What do you feel like eating?"><button class="snd">Send</button></form></div>';
function aiView() {
  let h = '<div class="screen">' + bar();
  if (!S.inChat) {
    const P = plan(), last = S.chat.filter((m) => m.role === 'u').slice(-1)[0];
    h += '<div class="hello"><h1>' + greet() + ', ' + esc(S.name) + '</h1><p>' + esc(dateLabel()) + ' \u00B7 ' + T(S.clock.now) + '</p></div>' +
      (S.chat.length ? '<button class="card resume" data-act="resume">' + ic('back', 18) + '<span class="sp"><b class="s14">Resume chat</b><span class="s12 mut ell" style="display:block">' + esc(last ? last.text : 'Your last picks') + '</span></span><span class="lnk" data-act="newchat">Clear</span></button>' : '') +
      messCard(P) + duo(P) + quick(P) + laterCard(P) + radarView() + '<p class="demo">Simulated restaurants, prices and menus.</p>';
  } else {
    h += '<div class="conv">' + S.chat.map(msgView).join('') + '</div><div style="display:flex;justify-content:center;margin-top:24px"><button class="chip" data-act="newchat">' + ic('plus', 16) + 'New chat</button></div>';
  }
  return h + '</div>' + dock();
}

// ---------- replies ----------
const stepsHtml = (steps, still) => '<div class="steps' + (still ? ' still' : '') + '">' + steps.map(([b, s, no], k) => '<div class="st' + (no ? ' no' : '') + '" style="--d:' + (k * STEP_MS / 1000).toFixed(2) + 's"><i>' + ic(no ? 'x' : 'check', 11, 'currentColor', 3.4) + '</i><span><b>' + esc(b) + '</b><span>' + esc(s) + '</span></span></div>').join('') + '</div>';
const BLOCK_ILL = { allergy: 'diet', unknown: 'search', diet: 'diet', group: 'friends', gate: 'gate', time: 'clock', budget: 'wallet' };
function chipBtn(c, i) {
  const [label, q] = Array.isArray(c) ? c : [c, c];
  if (q === '__edit') return '<button class="chip" data-act="edit" data-i="' + i + '">' + ic('edit', 15) + esc(label) + '</button>';
  if (q === '__profile') return '<button class="chip" data-act="go" data-v="profile">' + ic('user', 15) + esc(label) + '</button>';
  return '<button class="chip" data-act="ask" data-q="' + esc(q) + '">' + esc(label) + '</button>';
}
function msgView(m, i) {
  if (m.role === 'u') return '<div class="q">' + esc(m.text) + '</div>';
  if (m.pending) return '<div class="card think" role="status"><div class="hd"><span class="spin"></span>Checking your mess, money and time\u2026</div>' + stepsHtml(m.steps, false) + '</div>';
  if (m.kind) return extraView(m, i);
  const isLast = i === S.chat.length - 1, n = m.group || 1;
  let h = '<div class="ans">';
  if (m.viaLabel) h += '<span class="tag amb" style="align-self:flex-start">' + ic('bell', 13) + ' ' + esc(m.viaLabel) + '</span>';
  const chips = !['unknown', 'allergy', 'group'].includes(m.blocked) ? reqChips(m.req) : [];
  if (chips.length && !m.via) h += '<div class="hs fchips">' + chips.map(([k, l]) => '<button class="chip" data-act="chip" data-i="' + i + '" data-k="' + esc(k) + '" aria-label="Edit: ' + esc(l) + '">' + esc(l) + ic('chev', 14) + '</button>').join('') + '</div>';
  if (m.blocked || !m.picks.length) {
    h += '<div class="blk">' + ill(BLOCK_ILL[m.blocked] || 'nomatch', 's') + '<div class="sp"><h3 class="head">' + esc(m.reason) + '</h3></div></div>' +
      (m.facts && m.facts.length ? '<ul class="facts">' + m.facts.map(([k, t]) => '<li><span class="fi">' + ic(FI[k] || 'check', 13, 'currentColor', 2.4) + '</span>' + esc(t) + '</li>').join('') + '</ul>' : '') +
      (m.notes || []).map((x) => '<div class="note">' + esc(x) + '</div>').join('') +
      '<div class="chips">' + (m.chips || []).map((c) => chipBtn(c, i)).join('') + (isLast && m.refined ? '<button class="chip" data-act="undo">' + ic('back', 15) + 'Undo</button>' : '') + '</div></div>';
    return h;
  }
  h += '<h3 class="head">' + esc(m.reason) + '</h3>' + (m.notes || []).map((x) => '<div class="note">' + esc(x) + '</div>').join('');
  const top = m.picks[0], d = byId[top.id], r = D.restaurants[d.rid], mo = CB.month(ctx());
  const ln = /^At your gate around/.test(top.line) ? '' : top.line;
  const saveTag = mo && top.per <= mo.perDay ? '<span class="tag ok" style="align-self:flex-start">' + ic('wallet', 12) + ' Fits ' + rs(mo.perDay) + '/day budget' + (mo.perDay - top.per >= 10 ? ' \u00B7 saves ' + rs(mo.perDay - top.per) : '') + '</span>' : '';
  h += '<article class="card pick"><div class="pt">' + dishPic(d, 'l') + '<div class="sp"><div class="nm">' + vmark(d) + '<span>' + esc(d.name) + '</span></div>' +
    '<p class="rs"><span class="rt">' + ic('star', 10, '#fff', 0) + r.campus.toFixed(1) + '</span>' + esc(r.name) + '</p><p class="s12 mut" style="margin-top:4px">' + top.ratings + ' ratings \u00B7 ' + r.km + ' km</p></div></div>' +
    '<div class="meta"><div><b>' + rs(top.total) + '</b><span>' + (n > 1 ? rs(top.per) + ' each \u00B7 for ' + n : 'All-inclusive') + '</span></div><div><b>' + T(top.arrive) + '</b><span>Estimated arrival</span></div></div>' +
    saveTag +
    (ln ? '<p class="ln">' + ic('clock', 15, 'currentColor', 2.4) + esc(ln) + '</p>' : '') +
    '<button class="btn" data-act="add" data-i="' + i + '" data-k="0">Order for ' + rs(top.total) + '</button>' +
    '<button class="lnk" style="align-self:center;margin-top:-6px" data-act="why" data-i="' + i + '" aria-expanded="' + !!m.whyOpen + '">' + (m.whyOpen ? 'Hide details' : 'Why this pick?') + ic('chev', 14, 'currentColor', 2.6).replace('<svg', '<svg style="transform:rotate(' + (m.whyOpen ? 180 : 0) + 'deg)"') + '</button>' +
    (m.whyOpen ? '<div class="why"><ul class="facts">' + top.why.map(([k, t]) => '<li><span class="fi">' + ic(FI[k] || 'check', 13, 'currentColor', 2.4) + '</span>' + esc(t) + '</li>').join('') + '<li><span class="fi">' + ic('wallet', 13, 'currentColor', 2.4) + '</span>' + esc(feeText(top.id, n)) + '</li></ul>' + (m.steps ? stepsHtml(m.steps, true) : '') + '</div>' : '') + '</article>';
  if (m.picks.length > 1) h += '<p class="lbl">Other options</p>' + m.picks.slice(1).map((p, k) => { const dd = byId[p.id], diff = p.total - top.total, dt = p.arrive - top.arrive;
    const cmp = (diff ? rs(Math.abs(diff)) + (diff < 0 ? ' cheaper' : ' more') : 'Same price') + ' \u00B7 ' + (dt ? Math.abs(dt) + ' min ' + (dt < 0 ? 'sooner' : 'later') : 'same time');
    return '<button class="card alt" data-act="add" data-i="' + i + '" data-k="' + (k + 1) + '">' + dishPic(dd, 's') + '<span class="sp"><span class="nm">' + vmark(dd) + '<span class="ell">' + esc(dd.name) + '</span></span><span class="rs ell" style="display:block">' + esc(D.restaurants[dd.rid].name) + '</span><span class="tag df">' + cmp + '</span></span><span class="ap"><b>' + rs(p.total) + '</b><span>at ' + T(p.arrive) + '</span></span></button>'; }).join('');
  const rf = [];
  if (!m.via) {
    const nb = m.budgetTotal ? Math.max(100, round10(m.budget * n - 100)) : m.budget ? Math.max(60, round10(m.budget - 40)) : 150;
    rf.push('<button class="chip" data-act="refine" data-i="' + i + '" data-r="budget" data-b="' + nb + '">Under ' + rs(nb) + (m.budgetTotal ? ' total' : '') + '</button>');
    if (!m.sweet) rf.push('<button class="chip" data-act="dessert" data-i="' + i + '">Add dessert</button>');
    rf.push('<button class="chip" data-act="refine" data-i="' + i + '" data-r="different">Different meals</button>');
  } else rf.push('<button class="chip" data-act="focus">Ask for something else</button>');
  if (isLast && m.refined) rf.push('<button class="chip" data-act="undo">' + ic('back', 15) + 'Undo</button>');
  h += '<p class="lbl">Refine</p><div class="hs">' + rf.join('') + '</div>';
  h += '<div class="fb"><span>Good picks?</span><button data-act="fb" data-i="' + i + '" data-v="up" aria-pressed="' + (m.fb === 'up') + '" aria-label="Good picks">' + ic('up', 18) + '</button><button data-act="fb" data-i="' + i + '" data-v="down" aria-pressed="' + (m.fb === 'down') + '" aria-label="Not for me">' + ic('down', 18) + '</button>' + (m.fb && m.picks[0] ? '<span>' + (m.fb === 'up' ? 'More like this next time' : 'Less of this next time') + '</span>' : '') + '</div></div>';
  return h;
}
function feeText(id, n, extra) { const b = CB.bill(extra ? [id, extra] : [id], n); return rs(b.food) + ' food + ' + rs(b.total - b.food) + ' packaging, ' + (b.delivery ? 'delivery' : 'free delivery') + ', platform fee and tax'; }
function extraView(m, i) {
  const isLast = i === S.chat.length - 1;
  let h = '<div class="ans"><h3 class="head">' + esc(m.reason) + '</h3>';
  if (m.kind === 'pickmeal') h += m.opts.map((o) => { const d = byId[o.id]; return '<button class="card alt" data-act="dessertfor" data-i="' + m.src + '" data-id="' + o.id + '">' + dishPic(d, 's') + '<span class="sp"><span class="nm">' + vmark(d) + '<span class="ell">' + esc(d.name) + '</span></span><span class="rs ell" style="display:block">' + esc(D.restaurants[d.rid].name) + '</span></span><span class="ap"><b>' + rs(o.total) + '</b></span></button>'; }).join('');
  if (m.kind === 'addon') {
    h += '<p class="s14 mut">' + esc(m.capLine) + '</p>' + m.opts.map((o) => { const d = byId[o.x]; return '<button class="card alt" data-act="addwith" data-i="' + i + '" data-x="' + o.x + '">' + dishPic(d, 's') + '<span class="sp"><span class="nm">' + vmark(d) + '<span class="ell">' + esc(d.name) + '</span></span><span class="tag df ' + (o.over > 0 ? 'bad' : 'ok') + '">' + (o.over > 0 ? 'Over cap by ' + rs(o.over) : 'Fits your cap') + '</span></span><span class="ap"><b>+' + rs(o.add) + '</b><span>' + rs(o.total) + ' total</span></span></button>'; }).join('') +
      '<div class="chips"><button class="chip" data-act="addwith" data-i="' + i + '" data-x="">Order the meal alone</button></div>';
  }
  if (isLast) h += '<div class="chips"><button class="chip" data-act="undo">' + ic('back', 15) + 'Undo</button></div>';
  return h + '</div>';
}

// ---------- mess menu ----------
function messView() {
  const c = ctx(), now = CB.messNow(c), day = S.messDay || c.weekday, menu = S.mess[day] || {};
  const all = DAYS.flatMap((d) => MEALS.map((m) => S.mess[d]?.[m] || '')).filter(Boolean), skips = all.filter((t) => CB.isSkip(t)).length;
  let h = '<div class="screen nodock">' + pageBar('Mess menu') + '<div class="page"><div class="card row">' + ill('clipboard', 's') + '<div class="sp"><b class="s14">' + esc(S.hostel) + ' weekly menu</b><p class="s12 mut">' + skips + ' of ' + all.length + ' meals look skippable</p></div></div>' +
    '<div class="hs days" role="tablist">' + DAYS.map((d) => '<button class="chip" role="tab" data-act="mday" data-d="' + d + '" aria-pressed="' + (d === day) + '">' + d + (d === c.weekday ? ' \u00B7 today' : '') + '</button>').join('') + '</div>' +
    '<div class="stack" style="margin-top:16px">' + MEALS.map((m) => { const t = menu[m] || '', sk = t && CB.isSkip(t), isNow = day === c.weekday && now && now.meal === m, [a, b] = D.messTimes[m];
      return '<div class="card meal' + (isNow ? ' now' : '') + '"><div class="hd"><b>' + cap(m) + (isNow ? ' <span class="tag or" style="margin-left:6px">Now</span>' : '') + '</b><span class="m">' + T(a) + '\u2013' + T(b) + '</span></div>' +
        '<div class="row" style="align-items:flex-start;justify-content:space-between"><p class="dsh sp">' + esc(t ? listText(t) : 'Not added') + '</p>' + (t ? status(sk) : '') + '</div>' +
        '<div class="acts"><button class="chip" data-act="editcell" data-d="' + day + '" data-m="' + m + '">' + ic('edit', 15) + 'Edit</button>' +
        (m !== 'snacks' ? '<button class="chip" data-act="remtog" data-m="' + m + '" aria-pressed="' + (S.remind[m] !== false) + '">' + ic('bell', 15) + (S.remind[m] !== false ? 'Reminder on' : 'Reminder off') + '</button>' : '') +
        (day === c.weekday && sk && m !== 'snacks' ? '<button class="chip" data-act="preview" data-meal="' + m + '">' + ic('spark', 15) + 'Find a swap</button>' : '') + '</div></div>'; }).join('') + '</div>' +
    '<div class="sec"><button class="lnk" data-act="week">' + ic('grid', 16) + (S.week ? 'Hide weekly overview' : 'Show weekly overview') + '</button>';
  if (S.week) h += '<div class="wk" style="margin-top:8px"><span></span>' + ['Bfast', 'Lunch', 'Snacks', 'Dinner'].map((x) => '<span class="h">' + x + '</span>').join('') +
    DAYS.map((d) => '<span class="d">' + d + '</span>' + MEALS.map((m) => { const t = S.mess[d]?.[m] || ''; return '<span class="c' + (t && CB.isSkip(t) ? ' sk' : '') + (d === c.weekday && now && now.meal === m ? ' nw' : '') + '">' + esc(t || '\u2014') + '</span>'; }).join('')).join('') + '</div>';
  h += '</div><div class="sec"><div class="sh"><h2>Update the menu</h2></div><div class="two"><button class="btn gh sm" data-act="samplemenu">Use sample menu</button><button class="btn gh sm" data-act="pastemenu">Paste menu text</button></div></div></div></div>';
  return h;
}
// ---------- budget ----------
function budgetView() {
  const c = ctx(), mo = CB.month(c), pct = Math.max(0, Math.min(1, mo.left / Math.max(1, S.budgetMonth)));
  const R = 86, L = +(2 * Math.PI * R).toFixed(1), late = mo.runsOutDay <= 31, used = Math.round((mo.spent / Math.max(1, S.budgetMonth)) * 100);
  const orders = S.history.filter((o) => o.day <= S.clock.day).slice().reverse();
  return '<div class="screen nodock">' + pageBar('Budget planner') + '<div class="page"><p class="s14 mut" style="text-align:center">' + MONTH_LONG + ' \u00B7 sample month</p>' +
    '<div class="ring"><svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true"><circle cx="100" cy="100" r="' + R + '" fill="none" stroke="#2A2A33" stroke-width="14"/><circle class="arc" cx="100" cy="100" r="' + R + '" fill="none" stroke="#FF5200" stroke-width="14" stroke-linecap="round" style="--len:' + L + ';--off:' + (L * (1 - pct)).toFixed(1) + '"/></svg><div class="c"><b>' + rs(Math.abs(mo.left)) + '</b><span>' + (mo.left < 0 ? 'over' : 'left') + '</span></div></div>' +
    '<div class="tri"><div class="card stat"><span>Spent</span><b>' + rs(mo.spent) + '</b></div><div class="card stat"><span>Budget</span><b>' + rs(S.budgetMonth) + '</b></div><div class="card stat"><span>Days left</span><b>' + mo.daysLeft + '</b></div></div>' +
    '<div class="two" style="margin-top:var(--gap)"><div class="card stat"><span>Daily guide</span><b>' + rs(mo.perDay) + '</b><p>Advice, not a cap</p></div><div class="card stat"><span>At your pace</span><b class="' + (late ? 'bad' : 'ok') + '">' + (late ? 'Short by ' + mo.runsOutDay + ' ' + MONTH : 'On track') + '</b><p>' + rs(mo.avgSoFar) + '/day so far</p></div></div>' +
    '<div class="card" style="margin-top:var(--gap)"><div class="row" style="justify-content:space-between"><b class="s14">Month used</b><span class="s14 mut">' + used + '%</span></div><div class="bar2"><i style="width:' + Math.min(100, used) + '%"></i></div></div>' +
    '<div class="card row" style="margin-top:var(--gap)">' + ill('scales', 's') + '<p class="s14 sp">' + (late ? (mo.perDay < 100 ? 'Picks will show the cheapest real meals first.' : 'Picks will favour filling meals under ' + rs(mo.perDay) + ' so money lasts.') : 'You can spend about ' + rs(mo.perDay) + ' a day and still finish the month.') + '</p></div>' +
    '<div class="field"><label for="bm">Monthly food budget (\u20B9)</label><input id="bm" type="number" inputmode="numeric" min="500" step="100" value="' + esc(S.budgetMonth) + '"></div>' +
    '<div class="sec"><div class="sh"><h2>Orders this month</h2><span class="s14 mut">' + orders.length + '</span></div><div class="card" style="padding:0 16px">' +
    (orders.length ? orders.map((o) => { const d = byId[o.dish]; return '<div class="ord">' + (d ? dishPic(d, 's') : '<span></span>') + '<div class="sp"><b class="ell">' + esc(d ? d.name : 'Order') + '</b><span class="ell" style="display:block">' + o.day + ' ' + MONTH + ' \u00B7 ' + esc(d ? D.restaurants[d.rid].name : '') + '</span></div><span class="p">' + rs(o.paid) + '</span></div>'; }).join('') : '<p class="s14 mut" style="padding:16px 0">No orders yet.</p>') + '</div></div></div></div>';
}
// ---------- profile ----------
const dietSeg = () => '<div class="seg">' + [['v', 'Veg'], ['e', 'Egg'], ['n', 'Non-veg'], ['jain', 'Jain']].map(([v, l]) => '<button data-act="diet" data-v="' + v + '" aria-pressed="' + (S.diet === v) + '">' + l + '</button>').join('') + '</div>';
const gateSel = () => '<select id="gt">' + [21, 22, 22.5, 23, 23.5, 24].map((h) => Math.round(h * 60)).map((g) => '<option value="' + g + '"' + (S.gate === g ? ' selected' : '') + '>' + T(g) + '</option>').join('') + '</select>';
function profileView() {
  const tt = S.timetable.slice().sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start - b.start);
  return '<div class="screen nodock">' + pageBar('Profile') + '<div class="page"><p class="lead">Saved preferences. Every pick follows them; a chat never changes them.</p>' +
    '<div class="field"><label for="nm">Name</label><input id="nm" value="' + esc(S.name) + '"></div>' +
    '<div class="two"><div class="field"><label for="cp">Campus</label><input id="cp" value="' + esc(S.campus) + '"></div><div class="field"><label for="hs">Hostel</label><input id="hs" value="' + esc(S.hostel) + '"></div></div>' +
    '<div class="field"><label>Diet</label>' + dietSeg() + '</div>' +
    '<label class="tog" style="margin-top:12px"><input type="checkbox" id="vr"' + (S.vrat ? ' checked' : '') + '><i></i>Fasting today (vrat)</label>' +
    '<div class="field"><label for="gt">Hostel gate shuts at</label>' + gateSel() + '</div>' +
    '<div class="sec"><div class="sh"><h2>Class timetable</h2><span class="s14 mut">' + tt.length + ' classes</span></div><div class="card" style="padding:0 8px 0 16px">' +
    tt.map((t) => '<div class="tt"><b>' + t.day + '</b><span class="tm">' + T(t.start) + '</span><span class="nm ell">' + esc(t.name) + '</span><button class="x" data-act="rmclass" data-d="' + t.day + '" data-s="' + t.start + '" aria-label="Remove ' + esc(t.name) + '">' + ic('trash', 17) + '</button></div>').join('') + '</div>' +
    '<form data-form="addclass" class="addc"><select id="ad" aria-label="Day">' + DAYS.map((d) => '<option' + (d === S.clock.weekday ? ' selected' : '') + '>' + d + '</option>').join('') + '</select><input id="at" type="time" value="15:00" aria-label="Time">' +
    '<div class="full"><input id="an" placeholder="Class name" aria-label="Class name"><button class="btn">' + ic('plus', 18, '#fff', 2.6) + 'Add</button></div></form>' +
    '<p class="s14 mut" style="margin-top:12px">Picks aim to reach your gate 10 minutes before class.</p></div>' +
    '<p class="demo">Planned, not in this demo: shared budgets with friends, exam-week mode.</p></div></div>';
}
// ---------- onboarding ----------
function setupView() {
  const st = S.setupStep;
  const steps = [
    ['idcard', 'Welcome to CampusBite', 'Food that fits your mess menu, classes and budget.',
      '<div class="field"><label for="nm">Your name</label><input id="nm" value="' + esc(S.name) + '"></div><div class="two"><div class="field"><label for="cp">College</label><input id="cp" value="' + esc(S.campus) + '"></div><div class="field"><label for="hs">Hostel</label><input id="hs" value="' + esc(S.hostel) + '"></div></div>'],
    ['wallet', 'Your budget and diet', 'These become hard rules. A pick never breaks them.',
      '<div class="field"><label for="bm">Monthly food budget (\u20B9)</label><input id="bm" type="number" inputmode="numeric" value="' + esc(S.budgetMonth) + '"></div><div class="field"><label>Diet</label>' + dietSeg() + '</div>'],
    ['clock', 'Your day', 'So food reaches you before class and before the gate shuts.',
      '<div class="field"><label for="gt">Hostel gate shuts at</label>' + gateSel() + '</div><div class="card inf" style="margin-top:16px">' + ill('planner', 's') + '<span class="sp"><b class="s14">Timetable</b><span class="s12 mut" style="display:block">' + S.timetable.length + ' sample classes, editable in Profile</span></span></div>' +
      '<div class="card inf" style="margin-top:var(--gap)">' + ill('thali', 's') + '<span class="sp"><b class="s14">Mess menu</b><span class="s12 mut" style="display:block">Sample hostel menu loaded</span></span></div>'],
  ][st];
  return '<div class="ob"><header class="bar"><button class="ib" data-act="' + (st ? 'prev' : 'exit') + '" aria-label="' + (st ? 'Previous step' : 'Close') + '">' + ic(st ? 'back' : 'x', 20) + '</button><div class="prog">' + [0, 1, 2].map((k) => '<i class="' + (k <= st ? 'on' : '') + '"></i>').join('') + '</div><span class="s14 mut" style="width:44px;text-align:right">' + (st + 1) + '/3</span></header>' +
    '<div class="body">' + ill(steps[0], 'xl') + '<h1>' + steps[1] + '</h1><p class="lead">' + steps[2] + '</p>' + steps[3] + '</div>' +
    '<div class="foot"><button class="btn" data-act="next">' + (st < 2 ? 'Continue' : 'Start using CampusBite') + '</button>' + (st === 0 ? '<button class="btn tx" data-act="skipsetup">Use the demo student</button>' : '') + '</div></div>';
}

// ---------- sheets ----------
function coView() {
  const c = S.co, d = byId[c.id], x = c.extra ? byId[c.extra] : null, r = D.restaurants[d.rid], pr = CB.bill(x ? [d.id, x.id] : [d.id], c.qty), mo = CB.month(ctx()), arrive = S.clock.now + CB.eta(r);
  const after = mo.left - pr.total, changed = c.qty !== c.qty0, fees = pr.total - pr.food;
  const note = changed ? 'Updated for ' + c.qty + ' portion' + (c.qty > 1 ? 's' : '') + (c.qty === 1 ? '. One portion now carries the full ' + rs(pr.platform) + ' platform fee.' : '.') : c.qty > 1 ? rs(pr.total / c.qty) + ' each for ' + c.qty + '. You pay the full amount.' : 'Same price you saw on the pick.';
  return '<h2>Review order</h2><div class="row" style="margin-top:16px">' + dishPic(d) + '<div class="sp"><div class="row" style="gap:6px">' + vmark(d) + '<b class="ell">' + esc(d.name) + '</b></div><p class="s14 mut ell">' + esc(r.name) + (x ? ' \u00B7 + ' + esc(x.name) : '') + '</p></div>' +
    '<div class="qty" aria-label="Portions"><button data-act="qty" data-v="-1" aria-label="One less">\u2212</button><span>' + c.qty + '</span><button data-act="qty" data-v="1" aria-label="One more">+</button></div></div>' +
    '<div class="card" style="margin-top:16px"><div class="pay"><div><p class="s14 mut">You pay</p><b>' + rs(pr.total) + '</b></div><div style="text-align:right"><p class="s14 mut">Arrives</p><b style="font-size:20px">' + T(arrive) + '</b></div></div>' +
    '<p class="s14 mut" style="margin-top:8px">' + esc(note) + '</p>' +
    '<div style="border-top:1px solid var(--line);margin-top:12px;padding-top:6px"><div class="li"><span>Food</span><span>' + rs(pr.food) + '</span></div><div class="li"><button class="lnk" style="min-height:24px;color:var(--ink);font-weight:500;font-size:15px" data-act="fees">Fees and tax ' + ic('chev', 14, 'currentColor', 2.4).replace('<svg', '<svg style="transform:rotate(' + (c.fees ? 180 : 0) + 'deg)"') + '</button><span>' + rs(fees) + '</span></div>' +
    (c.fees ? '<div class="s14 mut" style="padding:0 0 4px 12px"><div class="li"><span>Packaging</span><span>' + rs(pr.pack) + '</span></div><div class="li"><span>Delivery</span><span>' + (pr.delivery ? rs(pr.delivery) : 'Free') + '</span></div><div class="li"><span>Platform fee</span><span>' + rs(pr.platform) + '</span></div><div class="li"><span>Tax on food</span><span>' + rs(pr.gst) + '</span></div></div>' : '') + '</div></div>' +
    '<div class="card left" style="margin-top:var(--gap)">' + ic('wallet', 22, 'var(--green)') + '<div class="sp"><b>' + rs(after) + ' left after this</b><p class="s14 mut">' + rs(Math.max(0, after / mo.daysLeft)) + ' a day for ' + mo.daysLeft + ' days</p></div></div>' +
    '<div style="display:grid;gap:8px;margin-top:16px"><button class="btn" data-act="place">Place demo order \u00B7 ' + rs(pr.total) + '</button><button class="btn tx" data-act="close">Cancel</button></div><p class="demo" style="margin-top:4px">Demo checkout. No payment is taken.</p>';
}
function chipSheet() {
  const { i, k } = S.chipEdit, m = S.chat[i], r = m.req, nc = nextClass(ctx());
  let h = '';
  const opt = (label, v, on) => '<button class="chip" data-act="chipset" data-v="' + esc(v) + '" aria-pressed="' + !!on + '">' + esc(label) + '</button>';
  if (k === 'budget') h = '<h2>Budget</h2><p class="s14 mut" style="margin-top:4px">All-inclusive' + (r.group > 1 ? (r.total ? ', for the whole order' : ', per person') : '') + '.</p><div class="chips" style="margin-top:16px">' + [100, 120, 150, 200, 250].map((b) => opt(rs(b), 'b:' + b, r.budget === b)).join('') + opt('No limit', 'b:0', !r.budget) + '</div>';
  else if (k === 'time') h = '<h2>Arrival</h2><div class="chips" style="margin-top:16px">' + (nc ? opt('Before my ' + T(nc.start) + ' class', 't:class', r.dl && r.dl.k === 'class') : '') + opt('Within 30 min', 't:30', r.dl && r.dl.m === 30) + opt('Within 45 min', 't:45', r.dl && r.dl.m === 45) + opt('Any time', 't:0', !r.dl) + '</div>';
  else if (k === 'food') h = '<h2>Food</h2><div class="chips" style="margin-top:16px">' + opt('Anything', 'f:', !r.cats.length && !r.ingr.length) + ['paratha', 'thali', 'rice', 'khichdi', 'biryani', 'momos', 'roll', 'south', 'chinese', 'burger', 'pizza', 'maggi'].map((c) => opt(CB.CAT_LABEL[c], 'f:' + c, r.cats.includes(c))).join('') + '</div>';
  else if (k === 'diet') h = '<h2>Diet</h2><p class="s14 mut" style="margin-top:4px">Your diet comes from your profile: ' + DIET[S.diet] + '. A chat never changes it.</p><button class="btn gh" style="margin-top:16px" data-act="go" data-v="profile">Open profile</button>';
  else h = '<h2>' + esc((reqChips(r).find((c) => c[0] === k) || [0, 'Filter'])[1]) + '</h2><button class="btn gh" style="margin-top:16px" data-act="chipset" data-v="rm">Remove this filter</button>';
  return h + '<button class="btn tx" style="margin-top:8px" data-act="close">Close</button>';
}
function sheetView() {
  if (!S.sheet) return '';
  let b = '';
  if (S.sheet === 'demo') {
    b = '<h2>Demo menu</h2><p class="s14 mut" style="margin-top:4px">For presenters. ' + esc(dateLabel()) + ', ' + T(S.clock.now) + '.</p><div class="chips" style="margin-top:16px">' + SCENES.map(([dd, t, l], k) => '<button class="chip" data-act="preset" data-k="' + k + '" aria-pressed="' + (S.clock.now === t && S.clock.day === dd) + '">' + l + '</button>').join('') + '</div>' +
      '<div class="two"><div class="field"><label for="dd">Date</label><select id="dd">' + Array.from({ length: 31 }, (_, k) => k + 1).map((n) => '<option value="' + n + '"' + (n === S.clock.day ? ' selected' : '') + '>' + wk(n) + ' ' + n + ' ' + MONTH + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="dt">Time</label><input id="dt" type="time" value="' + String(Math.floor(S.clock.now / 60)).padStart(2, '0') + ':' + String(S.clock.now % 60).padStart(2, '0') + '"></div></div>' +
      '<div style="display:grid;gap:8px;margin-top:24px"><button class="btn" data-act="notes">Product notes &amp; trade-offs</button><button class="btn gh" data-act="nudge">Show the next mess reminder</button><button class="btn gh" data-act="restart">Reset to the demo start</button><button class="btn tx" data-act="close">Done</button></div>';
  }
  if (S.sheet === 'notes') {
    b = '<h2>Product notes &amp; trade-offs</h2><p class="s14 mut" style="margin-top:4px">Built by Anoop \u00B7 Student Mode prototype</p>' +
      '<div class="card" style="margin-top:16px"><b class="s14">1. 1+2 picks over open-ended chat</b><p class="s13 mut" style="margin-top:4px">Returns 1 primary pick + 2 alternatives with all-in price &amp; gate ETA to cut decision fatigue between classes.</p></div>' +
      '<div class="card" style="margin-top:10px"><b class="s14">2. Proactive context over manual filters</b><p class="s13 mut" style="margin-top:4px">Injects mess menu, timetable, curfew, and monthly budget automatically, with 1-tap editable chips.</p></div>' +
      '<div class="card" style="margin-top:10px"><b class="s14">3. Embedded entry over standalone app</b><p class="s13 mut" style="margin-top:4px">Lives inside the existing food-app home screen to win distribution where students already order.</p></div>' +
      '<div style="display:grid;gap:8px;margin-top:16px"><button class="btn" data-act="close">Done</button></div>';
  }
  if (S.sheet === 'edit') { const { d, m } = S.edit; b = '<h2>' + d + ' ' + m + '</h2><div class="field"><label for="ec">What the mess is serving</label><input id="ec" value="' + esc(S.mess[d]?.[m] || '') + '"></div><div style="display:grid;gap:8px;margin-top:24px"><button class="btn" data-act="savecell">Save</button><button class="btn tx" data-act="close">Cancel</button></div>'; }
  if (S.sheet === 'paste') b = '<h2>Paste the menu</h2><p class="s14 mut" style="margin-top:4px">One line per day, for example: Mon: Poha | Rajma Rice | Samosa | Lauki Chana Roti</p><div class="field"><label for="pm">Menu text</label><textarea id="pm" rows="6" placeholder="Mon: breakfast | lunch | snacks | dinner"></textarea></div><div style="display:grid;gap:8px;margin-top:24px"><button class="btn" data-act="readpaste">Read menu</button><button class="btn tx" data-act="close">Cancel</button></div>';
  if (S.sheet === 'co') b = coView();
  if (S.sheet === 'chip') b = chipSheet();
  if (S.sheet === 'placed') {
    const p = S.placed, d = byId[p.id], r = D.restaurants[d.rid], mo = CB.month(ctx());
    b = '<div class="done">' + ill('cart', 'xl') + '<h2>Order placed</h2><p class="mut">' + esc(d.name) + (p.extra ? ' + ' + esc(byId[p.extra].name) : '') + ' \u00B7 ' + rs(p.paid) + '</p></div>' +
      '<div class="card" style="margin-top:16px"><div class="tl"><div><i class="on"></i><b>Placed</b>now</div><div><i></i><b>Cooking</b>' + r.prep + ' min</div><div><i></i><b>On the way</b>' + r.km + ' km</div><div><i></i><b>At gate</b>~' + T(p.arrive) + '</div></div></div>' +
      '<div class="card left" style="margin-top:var(--gap)">' + ic('wallet', 22, 'var(--green)') + '<div class="sp"><b>' + moneyLeft(mo) + '</b><p class="s14 mut">New daily guide ' + rs(mo.perDay) + '</p></div></div>' +
      '<div class="card" style="margin-top:var(--gap)"><b class="s14">Was it filling?</b><div class="chips" style="margin-top:12px">' + ['Yes', 'It was OK', 'Still hungry'].map((t, k) => '<button class="chip" data-act="rate" data-v="' + k + '" aria-pressed="' + (p.rated === k) + '">' + t + '</button>').join('') + '</div>' + (p.rated != null ? '<p class="s14 mut" style="margin-top:8px">' + ['Noted. You\u2019ll see more like this.', 'Thanks, noted.', 'Noted. This dish drops down your list.'][p.rated] + '</p>' : '') + '</div>' +
      '<div style="display:grid;gap:8px;margin-top:16px"><button class="btn" data-act="close">Done</button><button class="btn tx" data-act="go" data-v="budget">Open budget planner</button></div>';
  }
  return '<div class="sheet" data-act="closebg"><div role="dialog" aria-modal="true"><div class="grab"></div>' + b + '</div></div>';
}
const bannerView = () => S.notif ? '<button class="banner" data-act="opennudge"><span class="lg">' + logo(22) + '</span><span class="sp"><span class="t"><span>CampusBite</span><span>now</span></span><b>' + esc(S.notif.title) + '</b><p>' + esc(S.notif.body) + '</p></span></button>' : '';
const introView = () => !intro ? '' : '<div class="intro" role="dialog" aria-modal="true" aria-labelledby="introh"><div><div class="brand"><span class="logo">' + logo(24) + '</span>CampusBite</div>' +
  '<h2 id="introh">Swiggy\u2019s student mode, in your hand</h2><p>See what to eat around your hostel mess, your classes and your monthly budget, then order in two taps.</p>' +
  '<div class="sim">' + ic('info', 18) + '<span>This prototype uses simulated restaurants, prices and menus, and a simple demo engine, so the picks are illustrations. Explore the experience, not the accuracy.</span></div>' +
  '<div style="display:grid;gap:8px;margin-top:24px"><button class="btn" data-act="intro" data-v="fresh">Start exploring</button>' + (hadSaved ? '<button class="btn tx" data-act="intro" data-v="keep">Continue where I left off</button>' : '') + '</div></div></div>';

// desktop side panel: what this is, and the demo scenes
const SCENES = [[25, 13 * 60 + 10, 'Lunch before class'], [25, 8 * 60, 'Breakfast'], [25, 19 * 60 + 25, 'Before mess dinner'], [25, 22 * 60 + 15, 'Late night'], [25, 23 * 60 + 20, 'After gate shuts'], [5, 13 * 60 + 10, 'Start of month']];
function sideView() {
  return '<div class="brand"><span class="logo">' + logo(24) + '</span>CampusBite</div><h1>Student mode for Swiggy</h1><p>Picks food around a student\u2019s hostel mess, timetable and monthly budget. Interactive prototype with simulated data.</p>' +
    '<div class="card"><p class="lbl">Jump to a moment</p><div class="scn">' + SCENES.map(([dd, t, l], k) => '<button data-act="preset" data-k="' + k + '"><b style="font-weight:600">' + l + '</b><span>' + wk(dd) + ' ' + dd + ' \u00B7 ' + T(t) + '</span></button>').join('') + '</div></div>' +
    '<div class="two"><button class="btn gh sm" data-act="nudge">Send reminder</button><button class="btn gh sm" data-act="restart">Reset demo</button></div>';
}

// ---------- render and events ----------
let toastMsg = null;
function render() {
  const v = S.view;
  const html = v === 'entry' ? entryView() : v === 'setup' ? setupView() : v === 'mess' ? messView() : v === 'budget' ? budgetView() : v === 'profile' ? profileView() : aiView();
  document.body.dataset.v = v; const sbt = document.getElementById('sbt'); if (sbt) sbt.textContent = T(S.clock.now).replace(/ ?[ap]m$/, '');
  $('#app').innerHTML = html + sheetView() + bannerView() + introView() + (toastMsg ? '<div class="toast" role="status">' + esc(toastMsg) + '</div>' : '');
  const side = $('#side'); if (side) side.innerHTML = sideView();
  window.claude?.hot?.snapshot?.(() => { const { notif, ...k } = S; return k; });
}
const toast = (t) => { toastMsg = t; render(); clearTimeout(toast.h); toast.h = setTimeout(() => { toastMsg = null; render(); }, 2400); };
const readFields = () => {
  const g = (id) => document.getElementById(id);
  if (g('nm')) S.name = g('nm').value.trim() || S.name;
  if (g('cp')) S.campus = g('cp').value.trim() || S.campus;
  if (g('hs')) S.hostel = g('hs').value.trim() || S.hostel;
  if (g('bm') && +g('bm').value > 0) S.budgetMonth = +g('bm').value;
  if (g('gt')) S.gate = +g('gt').value;
};
function sendNudge(auto) {
  const n = CB.nudge(ctx());
  if (!n) { if (!auto) toast('No skippable meal left today.'); return; }
  if (S.remind[n.meal] === false) { if (!auto) toast('Reminders for ' + n.meal + ' are off.'); return; }
  const key = S.clock.day + n.meal;
  if (auto && (S.nudged[key] || n.at - S.clock.now > 35 || n.at - S.clock.now < -30)) return;
  if (n.at > S.clock.now) S.clock.now = n.at;
  const n2 = CB.nudge(ctx());
  S.nudged[key] = 1; S.notif = { title: n2.title, body: n2.body, snap: snapshotRes(n2.res, ''), meal: n2.meal }; S.sheet = null; save(); render();
  clearTimeout(sendNudge.h); sendNudge.h = setTimeout(() => { if (S.notif) { S.notif = null; render(); } }, 9000);
}
function parseMenu(text) {
  const out = {};
  for (const ln of text.split(/\n+/)) {
    const m = ln.match(/^\s*(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*[:\-\u2013]?\s*(.*)$/i); if (!m) continue;
    const day = m[1][0].toUpperCase() + m[1].slice(1, 3).toLowerCase(), parts = {};
    m[2].split(/\s*[|;]\s*/).forEach((x, i) => { if (x && MEALS[i]) parts[MEALS[i]] = x.trim(); });
    out[day] = { ...(S.mess[day] || {}), ...parts };
  }
  return out;
}
// Feedback the student taps: a like lifts that kind of food, a dislike pushes that dish down. Tapping again undoes it.
const learn = (id, v, sign) => { const t = S.taste = S.taste || { likes: {}, dislikes: {} }, d = byId[id]; if (!d || !v) return;
  if (v === 'up') t.likes[d.cat] = (t.likes[d.cat] || 0) + sign; else { t.dislikes[id] = Math.max(0, (t.dislikes[id] || 0) + sign); t.likes[d.cat] = (t.likes[d.cat] || 0) - sign * 0.5; } };
const moneyLeft = (mo) => (mo.left < 0 ? rs(-mo.left) + ' over budget' : rs(mo.left) + ' left for ' + mo.daysLeft + ' days');
const setDay = (day) => { S.clock.day = day; S.clock.weekday = wk(day); S.messDay = null; };
const app = $('#app');
const goTop = () => { window.scrollTo(0, 0); app.scrollTop = 0; };
const focusAsk = (val) => requestAnimationFrame(() => { const q = document.getElementById('q'); if (!q) return; if (val != null) q.value = val; q.focus(); });
function dessertFor(src, id) {
  const m = S.chat[src], p = m.picks.find((x) => x.id === id), n = m.group || 1, d = byId[id], r = D.restaurants[d.rid];
  const ad = CB.addOn(id, { n, diet: S.diet, vrat: S.vrat }), mo = CB.month(ctx());
  const capT = m.budget ? m.budget * n : null, left = (capT != null ? capT : mo.perDay) - p.total;
  const capLine = (capT != null ? 'Your ' + rs(capT) + ' cap' : 'Today\u2019s ' + rs(mo.perDay) + ' guide') + ' leaves ' + rs(Math.max(0, left)) + ' after this meal.';
  const opts = ad.opts.map((o) => ({ x: o.x.id, add: o.add, total: o.total, over: o.total - (capT != null ? capT : mo.perDay) }));
  say({ kind: 'addon', src, id, reason: opts.length ? 'Desserts from ' + r.name : r.name + ' has no desserts here.', capLine, opts, refined: true }, 'Add dessert to ' + d.name);
}
function applyChip(v) {
  const { i, k } = S.chipEdit, m = S.chat[i], r = JSON.parse(JSON.stringify(m.req)), nc = nextClass(ctx());
  let label = '';
  if (v.startsWith('b:')) { const b = +v.slice(2); r.budget = b || null; if (r.group > 1 && b && !r.total) r.each = true; label = b ? 'Under ' + rs(b) : 'No budget limit'; }
  else if (v.startsWith('t:')) { const t = v.slice(2); r.dl = t === 'class' ? (nc ? { k: 'class', at: nc.start } : null) : +t ? { k: 'within', m: +t } : null; label = t === 'class' ? 'Before my class' : +t ? 'Within ' + t + ' min' : 'Any time'; }
  else if (v.startsWith('f:')) { const c = v.slice(2); r.cats = c ? [c] : []; r.ingr = []; label = c ? CB.CAT_LABEL[c] : 'Anything'; }
  else if (v === 'rm') {
    if (k.startsWith('mood:')) r.moods = r.moods.filter((x) => x !== k.slice(5)); else if (k.startsWith('excl:')) r.excl = r.excl.filter((x) => x !== k.slice(5));
    else if (k === 'mild') r.mild = false; else if (k === 'meal') r.meal = null; else if (k === 'group') r.group = 1;
    label = 'Remove ' + ((reqChips(m.req).find((c) => c[0] === k) || [0, 'filter'])[1]).toLowerCase();
  }
  S.sheet = null; ask(buildQ(r), { label, refine: true });
}
const SCN = (k) => { const [dd, t] = SCENES[k]; setDay(dd); S.clock.now = t; S.sheet = null; S.inChat = false; if (S.view === 'entry' || S.view === 'setup') { S.setupDone = true; S.view = 'ai'; } };
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'closebg' && e.target !== el) return;
  if (a === 'intro') { intro = false; if (el.dataset.v === 'fresh') S = fresh(); else { S.inChat = false; S.sheet = null; } }
  else if (a === 'enter') { S.view = S.setupDone ? 'ai' : 'setup'; S.inChat = false; goTop(); }
  else if (a === 'exit') { S.view = 'entry'; S.sheet = null; goTop(); }
  else if (a === 'home') { S.inChat = false; goTop(); }
  else if (a === 'resume') { S.inChat = true; save(); render(); scrollEnd(); return; }
  else if (a === 'go') { readFields(); S.view = el.dataset.v; S.sheet = null; if (S.view === 'ai') S.inChat = S.inChat && S.chat.length > 0; goTop(); }
  else if (a === 'ask') { ask(el.dataset.q); return; }
  else if (a === 'chip') { S.chipEdit = { i: +el.dataset.i, k: el.dataset.k }; S.sheet = 'chip'; }
  else if (a === 'chipset') { applyChip(el.dataset.v); return; }
  else if (a === 'refine') { const m = S.chat[+el.dataset.i];
    if (el.dataset.r === 'budget') { const b = +el.dataset.b; ask(CB.withBudget(m.q || 'something', b), { label: 'Under ' + rs(b) + (m.budgetTotal ? ' total' : ''), refine: true }); }
    else ask(m.q || 'something', { seen: (m.seen || []).concat(m.picks.map((p) => p.id)), label: 'Different meals', refine: true });
    return; }
  else if (a === 'dessert') { const i = +el.dataset.i, m = S.chat[i];
    if (m.picks.length === 1) { dessertFor(i, m.picks[0].id); return; }
    say({ kind: 'pickmeal', src: i, reason: 'Which meal should I add dessert to?', opts: m.picks.map((p) => ({ id: p.id, total: p.total })), refined: true }, 'Add dessert'); return; }
  else if (a === 'dessertfor') { dessertFor(+el.dataset.i, el.dataset.id); return; }
  else if (a === 'addwith') { const m = S.chat[+el.dataset.i], src = S.chat[m.src]; S.co = { id: m.id, extra: el.dataset.x || null, qty: src.group || 1, qty0: src.group || 1 }; S.sheet = 'co'; }
  else if (a === 'undo') { S.chat.pop(); if (S.chat.length && S.chat[S.chat.length - 1].role === 'u') S.chat.pop(); if (!S.chat.length) S.inChat = false; save(); render(); scrollEnd(); return; }
  else if (a === 'edit') { focusAsk(S.chat[+el.dataset.i].q || ''); return; }
  else if (a === 'focus') { focusAsk(''); return; }
  else if (a === 'newchat') { S.chat = []; S.inChat = false; goTop(); }
  else if (a === 'why') { const m = S.chat[+el.dataset.i]; m.whyOpen = !m.whyOpen; }
  else if (a === 'add') { const m = S.chat[+el.dataset.i], p = m.picks[+el.dataset.k]; S.co = { id: p.id, extra: null, qty: m.group || 1, qty0: m.group || 1 }; S.sheet = 'co'; }
  else if (a === 'qty') S.co.qty = Math.max(1, Math.min(8, S.co.qty + +el.dataset.v));
  else if (a === 'fees') S.co.fees = !S.co.fees;
  else if (a === 'place') { const d = byId[S.co.id], r = D.restaurants[d.rid], pr = CB.bill(S.co.extra ? [d.id, S.co.extra] : [d.id], S.co.qty); S.history.push({ day: S.clock.day, dish: d.id, extra: S.co.extra, paid: pr.total }); S.placed = { id: d.id, extra: S.co.extra, paid: pr.total, arrive: S.clock.now + CB.eta(r), rated: null }; S.co = null; S.sheet = 'placed'; }
  else if (a === 'rate') { const p = S.placed, as = (k) => (k === 0 ? 'up' : k === 2 ? 'down' : null), v = +el.dataset.v; if (p.rated != null) learn(p.id, as(p.rated), -1); p.rated = v; learn(p.id, as(v), 1); }
  else if (a === 'fb') { const m = S.chat[+el.dataset.i]; const v = el.dataset.v, top = m.picks[0]; if (top) { learn(top.id, m.fb, -1); m.fb = m.fb === v ? null : v; learn(top.id, m.fb, 1); } }
  else if (a === 'demo') S.sheet = 'demo';
  else if (a === 'notes') S.sheet = 'notes';
  else if (a === 'close' || a === 'closebg') { S.sheet = null; S.co = null; }
  else if (a === 'preset') { SCN(+el.dataset.k); save(); render(); goTop(); sendNudge(true); return; }
  else if (a === 'restart') { S = fresh(); S.setupDone = true; S.view = 'ai'; intro = false; save(); render(); goTop(); toast('Back to the demo start.'); return; }
  else if (a === 'nudge') { if (S.view === 'entry' || S.view === 'setup') { S.setupDone = true; S.view = 'ai'; } sendNudge(); return; }
  else if (a === 'opennudge') { const n = S.notif; S.notif = null; S.chat = []; ask('', { snap: n.snap, via: 'nudge', viaLabel: 'From your ' + n.meal + ' reminder' }); return; }
  else if (a === 'preview') { const meal = el.dataset.meal, n = CB.nudge(ctx(), meal); if (!n) { toast('Nothing reaches you by ' + meal + ' time.'); return; }
    S.view = 'ai'; ask('', { snap: snapshotRes(n.res, ''), via: 'preview', viaLabel: cap(meal) + ' swap for ' + T(D.messTimes[meal][0]) }); return; }
  else if (a === 'mday') S.messDay = el.dataset.d;
  else if (a === 'week') S.week = !S.week;
  else if (a === 'remtog') { const m = el.dataset.m; S.remind[m] = S.remind[m] === false; }
  else if (a === 'editcell') { S.edit = { d: el.dataset.d, m: el.dataset.m }; S.sheet = 'edit'; }
  else if (a === 'savecell') { const { d, m } = S.edit; S.mess[d] = { ...(S.mess[d] || {}), [m]: document.getElementById('ec').value.trim() }; S.sheet = null; }
  else if (a === 'pastemenu') S.sheet = 'paste';
  else if (a === 'readpaste') { const got = parseMenu(document.getElementById('pm').value), n = Object.keys(got).length; if (!n) { toast('Start each line with a day, like Mon:'); return; } S.mess = { ...S.mess, ...got }; S.sheet = null; save(); toast('Read ' + n + ' day' + (n > 1 ? 's' : '') + '. Tap Edit to fix any meal.'); return; }
  else if (a === 'samplemenu') { S.mess = JSON.parse(JSON.stringify(D.sampleMess)); save(); toast('Sample menu loaded.'); return; }
  else if (a === 'diet') S.diet = el.dataset.v;
  else if (a === 'rmclass') S.timetable = S.timetable.filter((t) => !(t.day === el.dataset.d && t.start === +el.dataset.s));
  else if (a === 'next') { readFields(); if (S.setupStep < 2) S.setupStep++; else { S.setupDone = true; S.view = 'ai'; S.inChat = false; } goTop(); }
  else if (a === 'prev') S.setupStep = Math.max(0, S.setupStep - 1);
  else if (a === 'skipsetup') { S.setupDone = true; S.view = 'ai'; S.inChat = false; goTop(); }
  save(); render();
});
app.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.form === 'ask') ask(e.target.q.value);
  if (e.target.dataset.form === 'addclass') { const t = document.getElementById('at').value.split(':'), nm = document.getElementById('an').value.trim(); if (!nm) { toast('Add a class name.'); return; } S.timetable.push({ day: document.getElementById('ad').value, start: +t[0] * 60 + +(t[1] || 0), name: nm }); save(); render(); }
});
app.addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'rem') { S.remind[e.target.dataset.meal] = e.target.checked; save(); toast(e.target.checked ? 'Reminder on.' : 'Reminder off.'); return; }
  if (id === 'vr') S.vrat = e.target.checked;
  if (id === 'dd') setDay(+e.target.value);
  if (id === 'dt' && e.target.value) { const [h, m] = e.target.value.split(':'); S.clock.now = +h * 60 + +m; }
  if (['bm', 'gt', 'nm', 'cp', 'hs'].includes(id)) readFields();
  if (['vr', 'dd', 'dt', 'bm', 'gt', 'nm', 'cp', 'hs'].includes(id)) { save(); if (S.view !== 'setup') render(); if (['dd', 'dt'].includes(id)) sendNudge(true); }
});
// header gets a hairline once content scrolls under it
const onScroll = () => { const b = document.querySelector('.bar'); if (b) b.style.borderBottomColor = (app.scrollTop || window.scrollY) > 4 ? 'var(--line)' : 'transparent'; };
app.addEventListener('scroll', onScroll, { passive: true }); addEventListener('scroll', onScroll, { passive: true });
let hold = 0;
setInterval(() => { const q = document.getElementById('q'); if (!q || q.value || document.activeElement === q || S.inChat) return; hold = (hold + 1) % HOLDERS.length; q.placeholder = HOLDERS[hold]; }, 3200);

// Fit the phone to what can be seen. The page's frame can be taller than the window, so the screen height caps it too.
const fit = () => {
  const visH = Math.min(innerHeight, (screen.availHeight || innerHeight) - 240);
  const sideW = innerWidth >= 960 ? 420 : 0;
  const s = Math.max(0.5, Math.min(1, (visH - 32) / 876, (innerWidth - 32 - sideW) / 417));
  const r = document.documentElement.style; r.setProperty('--s', s.toFixed(3));
  const st = document.querySelector('.stagew'); if (st) { st.style.height = visH + 'px'; }
};
addEventListener('resize', fit); fit();
const start = (d) => { if (d && d.view) { S = { ...S, ...d, notif: null }; intro = false; } render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
