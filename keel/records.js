// The saved form of the data: a flat map of small records, each with its own updated time.
// Deletes leave a marker. This is what lets two devices merge without losing anything.
export const APP = 'keel', SCHEMA = 1;
export const AREAS = [['faith','Faith','H'],['fitness','Fitness','H'],['fulfillment','Fulfillment','H'],['freedom','Freedom','W'],['financial','Financial','W'],['family','Family','R'],['friends','Friends','R'],['fun','Fun','R']];
const PLAN = ['ref', 'purpose', 'intention', 'abandon', 'goal'];
const KNOWN = ['plan', 'area', 'score', 'assess', 'goal', 'hist', 'growth', 'note', 'look', 'habit', 'entry', 'year', 'pref', 'week', 'quarter', 'draft'];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pickv = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined && o[k] !== null).map(k => [k, o[k]]));
const stampIds = x => { x.id ||= uid(); x.c ??= Date.now(); return x };
const GOAL = ['t','a','due','st','next','why','end','endD','c'], GROW = ['t','a','ask','want','c'], HABIT = ['n','a','k','aim','u','off','c','s'];

export function toFlat(S) {
  const o = {}, put = (k, v) => { o[k] = JSON.parse(JSON.stringify(v)) };
  for (const k of PLAN) if (S.plan[k]) put('plan/' + k, S.plan[k]);
  if (S.plan.verses.length) put('plan/verses', S.plan.verses);
  for (const a of S.areas) if (a.n !== AREAS.find(x => x[0] === a.id)[1]) put('area/' + a.id, a.n);
  for (const [k, n] of Object.entries(S.sc)) put('score/' + k, n);
  for (const [k, a] of Object.entries(S.assess)) put('assess/' + k, a);
  for (const g of S.goals) { stampIds(g); put('goal/' + g.id, pickv(g, GOAL)); for (const h of g.h) { stampIds(h); put(`hist/${g.id}/${h.id}`, pickv(h, ['d','t','k','c'])) } }
  for (const g of S.growth) { stampIds(g); put('growth/' + g.id, pickv(g, GROW));
    for (const n of g.notes) { stampIds(n); put(`note/${g.id}/${n.id}`, pickv(n, ['d','t','c'])) }
    for (const q of g.q) { stampIds(q); put(`look/${g.id}/${q.id}`, pickv(q, ['n','a','b','w','c'])) } }
  for (const h of S.habits) { stampIds(h); put('habit/' + h.id, pickv(h, HABIT)) }
  for (const [h, l] of Object.entries(S.log)) for (const [d, e] of Object.entries(l)) put(`entry/${h}/${d}`, e);
  for (const y of S.yr) { stampIds(y); put('year/' + y.id, pickv(y, ['n','t','c'])) }
  for (const k of Object.keys(S.pref)) if (S.pref[k] !== undefined) put('pref/' + k, S.pref[k]);
  for (const [type, m] of [['week', S.weeks], ['quarter', S.quarters], ['draft', S.draft]])
    for (const [k, v] of Object.entries(m || {})) put(type + '/' + k, v);
  return o;
}

/* Nothing read from storage, a backup or the data repo is trusted to have the right shape.
   Anything that doesn't fit is replaced with something harmless, so it can't break a page or add to one. */
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const str = x => typeof x === 'string';
const num = x => typeof x === 'number' && Number.isFinite(x);
const date = x => str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x);
const small = x => typeof x === 'number' || (str(x) && /^\d{1,6}(\.\d{1,3})?$/.test(x));
const fix = (v, ok, fallback, keys) => { for (const k of keys) if (v[k] !== undefined && !ok(v[k])) { if (fallback === undefined) delete v[k]; else v[k] = fallback } };
const rows = v => Array.isArray(v) ? v.filter(r => Array.isArray(r) && str(r[0])).map(r => [r[0].replace(/[<>&"']/g, ''), str(r[1]) || num(r[1]) ? r[1] : '']) : 1;
function draft(v) {
  if (!isObj(v) || !isObj(v.d)) return { d: {}, step: 0 };
  const d = v.d;
  for (const k of ['st', 'why', 'diff', 'next', 'ch', 'sc', 'q', 'g', 'h']) if (d[k] !== undefined && !isObj(d[k])) delete d[k];
  fix(d, str, '', ['year', 'moment', 'nt', 'na']);
  if (d.new !== undefined) d.new = Array.isArray(d.new) ? d.new.filter(x => isObj(x) && str(x.t) && str(x.a)) : [];
  for (const k of Object.keys(d.sc || {})) if (!num(d.sc[k])) delete d.sc[k];
  for (const m of [d.ch, d.q, d.g]) for (const k of Object.keys(m || {})) { if (!isObj(m[k])) delete m[k]; else { fix(m[k], date, undefined, ['due']); fix(m[k], str, '', ['t', 'w', 'a', 'b', 'tt', 'ar']) } }
  for (const k of ['diff', 'next']) for (const id of Object.keys(d[k] || {})) if (!str(d[k][id])) delete d[k][id];
  return { d, step: num(v.step) ? v.step : 0 };
}
export function clean(type, v) {
  if (type === 'plan' || type === 'area' || type === 'score' || type === 'assess') return v; // checked by name below
  if (type === 'week' || type === 'quarter') return rows(v);
  if (type === 'draft') return draft(v);
  if (type === 'pref') return str(v) || num(v) ? v : 0;
  if (!isObj(v)) v = {};
  fix(v, str, '', ['t', 'a', 'b', 'w', 'ask', 'want', 'why', 'next', 'u', 'p']);
  // n and k mean different things in different records
  fix(v, type === 'entry' ? small : str, '', ['n']);
  fix(v, type === 'hist' ? num : str, type === 'hist' ? 1 : 'check', ['k']);
  fix(v, num, 0, ['st', 'aim', 'c', 'off', 's']);
  fix(v, date, '2027-12-31', ['due']);
  fix(v, date, undefined, ['d', 'endD']);
  return v;
}

export function fromRecords(recs) {
  const S = { plan: { ref: '', verses: [], purpose: '', intention: '', abandon: '', goal: '' }, areas: AREAS.map(([id, n, g]) => ({ id, n, g })),
    sc: {}, assess: {}, weeks: {}, quarters: {}, draft: {}, goals: [], growth: [], habits: [], log: {}, yr: [], pref: {} };
  const hist = {}, notes = {}, looks = {};
  for (const [key, r] of Object.entries(recs)) {
    if (r.del) continue;
    const [type, ...p] = key.split('/'), v = clean(type, JSON.parse(JSON.stringify(r.v)));
    if (type === 'plan') { if (p[0] === 'verses') S.plan.verses = (Array.isArray(v) ? v : []).filter(x => Array.isArray(x) && num(x[0]) && str(x[1])); else if (PLAN.includes(p[0])) S.plan[p[0]] = str(v) ? v : '' }
    else if (type === 'area') { const a = S.areas.find(x => x.id === p[0]); if (a && str(v)) a.n = v }
    else if (type === 'score') { if (num(v)) S.sc[p[0]] = Math.max(1, Math.min(10, Math.round(v))) }
    else if (type === 'assess') { if (Array.isArray(v) && v.every(num)) S.assess[p[0]] = v }
    else if (type === 'goal') S.goals.push({ ...v, id: p[0], h: [] });
    else if (type === 'growth') S.growth.push({ ...v, id: p[0], notes: [], q: [] });
    else if (type === 'habit') S.habits.push({ ...v, id: p[0] });
    else if (type === 'entry') (S.log[p[0]] ||= {})[p[1]] = v;
    else if (type === 'hist') (hist[p[0]] ||= []).push({ ...v, id: p[1] });
    else if (type === 'note') (notes[p[0]] ||= []).push({ ...v, id: p[1] });
    else if (type === 'look') (looks[p[0]] ||= []).push({ ...v, id: p[1] });
    else if (type === 'year') S.yr.push({ ...v, id: p[0] });
    else if (type === 'pref') S.pref[p[0]] = v;
    else if (type === 'week') S.weeks[p[0]] = v;
    else if (type === 'quarter') S.quarters[p[0]] = v;
    else if (type === 'draft') S.draft[p[0]] = v;
  }
  const old = (a, b) => a.c - b.c || (a.id < b.id ? -1 : 1), recent = (a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.c - a.c);
  S.goals.sort(old); S.growth.sort(old); S.habits.sort(old); S.yr.sort((a, b) => b.c - a.c);
  for (const g of S.goals) g.h = (hist[g.id] || []).sort(recent);
  for (const g of S.growth) { g.notes = (notes[g.id] || []).sort(recent); g.q = (looks[g.id] || []).sort((a, b) => b.c - a.c) }
  return S;
}

// Record what changed since the last save. Returns true when anything did.
export function stamp(recs, flat, now = Date.now()) {
  let changed = false;
  for (const [k, v] of Object.entries(flat)) { const r = recs[k]; if (!r || r.del || JSON.stringify(r.v) !== JSON.stringify(v)) { recs[k] = { v, u: now }; changed = true } }
  for (const [k, r] of Object.entries(recs)) if (!r.del && !(k in flat) && KNOWN.includes(k.split('/')[0])) { recs[k] = { del: true, u: now }; changed = true }
  return changed;
}

// Folds another copy into this one, newest record wins. Returns how many records changed here.
export function merge(recs, other) {
  let n = 0;
  for (const [k, r] of Object.entries(other)) {
    const mine = recs[k];
    // Two edits in the same millisecond: both devices pick the same one.
    if (!mine || r.u > mine.u || (r.u === mine.u && JSON.stringify(r) > JSON.stringify(mine))) { recs[k] = r; n++ }
  }
  return n;
}

export const backup = recs => JSON.stringify({ app: APP, schema: SCHEMA, exported: new Date().toISOString(), records: recs }, null, 1) + '\n';

export function readBackup(text) {
  let j; try { j = JSON.parse(text) } catch (e) { throw new Error('That file isn’t a Keel backup.') }
  if (!j || j.app !== APP || !j.records || typeof j.records !== 'object') throw new Error('That file isn’t a Keel backup.');
  if (j.schema > SCHEMA) throw new Error('That file is from a newer version of Keel. Update the app first.');
  for (const [k, r] of Object.entries(j.records))
    if (!/^[a-z]+\/[\w|\/-]+$/.test(k) || /__proto__|constructor|prototype/.test(k) || !r || typeof r.u !== 'number' || (!r.del && r.v === undefined)) throw new Error('That file is damaged.');
  return j.records;
}

const LABEL = { plan: 'parts of your year', area: 'area names', score: 'wheel scores', assess: 'sets of ten answers', goal: 'goals', hist: 'history lines', growth: 'pursuits', note: 'pursuit notes', look: 'look-backs', habit: 'habits', entry: 'habit entries', year: 'yearly answers', pref: 'settings', week: 'weekly check-ins', quarter: 'quarterly check-ins', draft: 'check-ins in progress' };
// What importing a file would do. Records the file doesn't mention are left alone.
export function plan(recs, file) {
  const out = { add: {}, replace: {}, remove: {} }, ops = [];
  for (const [k, r] of Object.entries(file)) {
    const mine = recs[k], type = LABEL[k.split('/')[0]];
    if (!type) continue;
    let what;
    if (r.del) { if (mine && !mine.del && r.u > mine.u) what = 'remove' }
    else if (!mine || mine.del) what = 'add';
    else if (JSON.stringify(mine.v) !== JSON.stringify(r.v)) what = 'replace';
    if (what) { out[what][type] = (out[what][type] || 0) + 1; ops.push([k, r]) }
  }
  return { ...out, ops };
}
export function apply(recs, ops, now = Date.now()) { for (const [k, r] of ops) recs[k] = r.del ? { del: true, u: now } : { v: r.v, u: now } }
