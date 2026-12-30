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

export function fromRecords(recs) {
  const S = { plan: { ref: '', verses: [], purpose: '', intention: '', abandon: '', goal: '' }, areas: AREAS.map(([id, n, g]) => ({ id, n, g })),
    sc: {}, assess: {}, weeks: {}, quarters: {}, draft: {}, goals: [], growth: [], habits: [], log: {}, yr: [], pref: {} };
  const hist = {}, notes = {}, looks = {};
  for (const [key, r] of Object.entries(recs)) {
    if (r.del) continue;
    const [type, ...p] = key.split('/'), v = JSON.parse(JSON.stringify(r.v));
    if (type === 'plan') S.plan[p[0]] = v;
    else if (type === 'area') { const a = S.areas.find(x => x.id === p[0]); if (a) a.n = v }
    else if (type === 'score') S.sc[p[0]] = v;
    else if (type === 'assess') S.assess[p[0]] = v;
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
