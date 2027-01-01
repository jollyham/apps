import { S, U, init, save, saveMeta, reload, recs, failed, latestAnswers, Sync, syncOn, onSync, schedule, run, connect, disconnect } from './state.js';
import { backup, readBackup, plan as planImport, apply, uid } from './records.js';
import { F, tenScore } from './content.js';
import { today, plus, f, YEAR_END, weekFor, quarterFor } from './dates.js';
import { $, I, ar, G, W, Hb, live, qNow, cur, jan, setScore, low, grow } from './ui.js';
import { T, X, doChg, okChg, syncLine } from './screens.js';
import { freshCheckin, finishWeekly, finishQuarterly, finPage, wSteps, qSteps } from './checkin.js';
import { startSetup, setupScreen, setupActions } from './setup.js';

const app = $('#app'), P0 = () => U.stack.at(-1);
let tT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 1800) };
const inSetup = () => U.stack.some(e => e.v === 'setup');
// During setup, scores and ten-question answers count toward the January line.
const source = () => inSetup() ? 'setup' : 'manual';

function draw(fresh) {
  const p = P0(), fk = !fresh && document.activeElement && (document.activeElement.dataset.a || document.activeElement.dataset.m);
  const html = p ? (p.v === 'setup' ? setupScreen(p) : p.fin ? finPage(p) : X[p.v](p))
    : T[U.tab]() + `<nav aria-label="Main">${['today', 'goals', 'wheel'].map(t => `<button data-a="tab|${t}" ${U.tab === t ? 'aria-current="page"' : ''}>${I[t]}${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</nav>`;
  app.innerHTML = html; grow();
  if (fresh) scrollTo(0, 0); else if (fk) [...app.querySelectorAll('[data-a],[data-m]')].find(e => (e.dataset.a || e.dataset.m) === fk)?.focus({ preventScroll: true });
}

/* check-ins: answers are saved as they're made, so they can be left and picked up later */
const isCheckin = v => v === 'weekly' || v === 'quarterly';
const finished = p => (p.v === 'weekly' ? S.weeks : S.quarters)[p.key];
const draftKey = p => `${p.v}-${p.key}`;
function loadDraft(p) {
  const was = S.draft[draftKey(p)], fresh = freshCheckin(p.v);
  p.d = was ? { ...fresh, ...JSON.parse(JSON.stringify(was.d)) } : fresh;
  p.step = p.v === 'quarterly' ? was?.step || 0 : 0; // the weekly starts at its first page, answers filled in
}
function keep() {
  const p = P0(); if (!p || !isCheckin(p.v) || p.fin) return;
  if (Array.isArray(finished(p))) return; // finished on another device
  p.touched = 1; S.draft[draftKey(p)] = { d: p.d, step: p.step }; save(4000);
}
const move = n => { const p = P0(), steps = p.v === 'weekly' ? wSteps(p) : qSteps(p); p.step = Math.max(0, Math.min(steps.length - 1, p.step + n)); keep(); draw(1) };

const KINDS = ['check', 'note', 'passage', 'number'];
const go = (v, ...a) => {
  const e = { v, id: a[0], d: {} };
  if (v === 'add') e.d = { kind: a[2] === 'low' ? null : ({ goal: 0, growth: 1, habit: 2 })[a[0]], a: a[1] || (a[0] === 'habit' ? 'faith' : U.tab === 'wheel' ? U.sel : S.areas[0].id), term: 0, k: 0, aim: 0, pa: a[1] || '' };
  if (isCheckin(v)) {
    e.key = v === 'weekly' ? weekFor(S.today, S.weeks) : quarterFor(S.today, S.quarters);
    const done = finished(e);
    if (Array.isArray(done)) { e.fin = 1; e.r = done } else loadDraft(e);
  }
  if (v === 'edithabit') { const h = Hb(a[0]); e.d = { n: h.n, a: h.a, k: Math.max(0, KINDS.indexOf(h.k)), u: h.k === 'number' ? h.u || '' : '', aim: h.aim || 0 } }
  if (v === 'ten') e.d = { a: [...(S.qa?.[a[0]]?.a || Array(10).fill(0))] };
  if (v === 'add' && a[2] === 'low') e.d.t = e.d.from = low(a[1]);
  if (v === 'entry') { const day = a[1] || S.today; e.d = { day, ...((S.log[a[0]] || {})[day] || {}) } }
  U.stack.push(e); draw(1); if (v === 'verse' && a[0]) $('.blk.' + a[0])?.scrollIntoView({ block: 'center' });
};

function parsePassage(t) {
  const out = [];
  for (const line of t.split('\n')) { const s = line.trim(); if (!s) continue; const m = s.match(/^(\d+)[\s.:]+(.*)$/); if (m) out.push([+m[1], m[2]]); else if (out.length) out.at(-1)[1] += ' ' + s; else out.push([1, s]) }
  return out;
}
const setP = (path, val) => {
  const k = path.split('.');
  if ((k[0] === 'goal' && !G(k[2])) || (k[0] === 'growth' && !W(k[2]))) return; // removed on another device
  if (k[0] === 'S') S.pref.show = ['all', ...S.plan.verses.map(v => String(v[0]))][val];
  else if (k[0] === 'goal') { const g = G(k[2]); if (k[1] === 'st' && g.st !== val) { const l = g.h[0], st = ['On track', 'At risk', 'Off track'][val] + '.'; if (l?.k && l.d === S.today) l.t = st; else g.h.unshift({ d: S.today, k: 1, t: st }) } g[k[1]] = val }
  else if (path === 'plan.passage') S.plan.verses = parsePassage(val);
  else if (k[0] === 'plan') S.plan[k[1]] = val;
  else if (k[0] === 'growth') W(k[2])[k[1]] = val;
  else if (k[0] === 'habit') { const h = Hb(k[2]); if (!h) return; if (val) h.s = 1; else delete h.s }
  else if (k[0] === 'area') { if (String(val).trim()) ar(k[1]).n = String(val).trim() }
  else { let o = P0().d; for (const x of k.slice(1, -1)) o = o[x] ||= {}; o[k.at(-1)] = val }
  if (P0() && isCheckin(P0().v) && path.startsWith('d.')) return keep();
  save();
};

async function exportFile() {
  save();
  const name = `Keel-backup-${today()}.json`, json = backup(recs);
  const done = () => { U.meta.lastBackup = today(); saveMeta(); draw(); toast('Backup saved') };
  try { const file = new File([json], name, { type: 'application/json' }); if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return done() } }
  catch (e) { if (e.name === 'AbortError') return }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); done() }
  catch (e) { toast('Couldn’t save the file') }
}
async function importFile(file) {
  try { const x = planImport(recs, readBackup(await file.text())); U.stack.push({ v: 'imp', d: { x, name: file.name } }); draw(1) }
  catch (e) { toast(e.message) }
}

const A = {
  home: () => { U.stack = []; U.tab = 'today'; draw(1) },
  wnext: () => move(1),
  wb: (id, n) => { const p = P0(), now = p.d.sc[id] ?? cur()[id], v = Math.max(1, Math.min(10, now == null ? 5 : now + +n)); p.d.sc[id] = v; keep(); draw() },
  wsave: () => { const p = P0(); finishWeekly(p); save(); draw(1) },
  qnext: () => { const p = P0(), steps = qSteps(p); if (p.step >= steps.length - 2) { finishQuarterly(p); save(); return draw(1) } move(1) },
  qback: () => move(-1),
  qadd: () => { const d = P0().d; if (!d.nt?.trim()) return; d.new.push({ t: d.nt.trim(), a: d.na }); d.nt = ''; keep(); draw() },
  qdel: i => { P0().d.new.splice(+i, 1); keep(); draw() },
  tab: t => { U.tab = t; U.stack = []; draw(1) }, open: (...a) => go(...a), back: () => { U.stack.pop(); draw(1) },
  set: (m, i) => { setP(m, +i); draw() }, inc: (m, n) => { const o = P0().d, k = m.slice(2); o[k] = Math.max(0, Math.min(99, (o[k] || 0) + +n)); draw() },
  area: id => { U.sel = id; draw() },
  bump: (id, n) => { const s = cur()[id], v = s == null ? 5 : Math.max(1, Math.min(10, s + +n)); if (v === s) return; setScore(id, v); save(); draw() },
  aim: (id, n) => { const h = Hb(id); h.aim = Math.max(0, Math.min(h.k === 'number' ? 99 : 7, (h.aim || 0) + +n)); save(); draw() },
  tick: id => { const h = Hb(id), l = S.log[id] ||= {}, e = l[S.today]; if (!e) { if (h.k === 'note' || h.k === 'number') return go('entry', id); l[S.today] = {} } else if (e.t || e.p || e.n) return go('entry', id); else delete l[S.today]; save(); draw() },
  entry: id => { const d = P0().d, o = {}; for (const k of ['p', 't', 'n']) if (String(d[k] ?? '').trim()) o[k] = String(d[k]).trim(); (S.log[id] ||= {})[d.day] = o; save(); U.stack.pop(); draw(1); toast('Saved') },
  unentry: id => { delete S.log[id][P0().d.day]; save(); U.stack.pop(); draw(1); toast('Cleared') },
  stepdone: id => { const g = G(id); g.h.unshift({ d: S.today, t: `Did: ${g.next}.` }); g.next = ''; save(); go('goal', id); toast('Done. What’s next?'); setTimeout(() => $('[data-m^="goal.next"]')?.focus({ preventScroll: true }), 50) },
  finish: id => { const g = G(id); g.end = 'done'; g.endD = S.today; g.h.unshift({ d: S.today, t: 'Finished.' }); save(); draw(1); toast('Finished. Well done.') },
  reopen: id => { const g = G(id); delete g.end; delete g.endD; g.st = 0; save(); draw(1) },
  change: id => { doChg(G(id), P0().d); save(); U.stack.pop(); draw(1); toast('Changed') },
  delgoal: id => { const p = P0(); if (!p.d.sure) { p.d.sure = 1; return draw() } S.goals = S.goals.filter(g => g.id !== id); save(); U.stack.pop(); draw(1); toast('Deleted') },
  delpursuit: id => { const p = P0(); if (!p.d.sure) { p.d.sure = 1; return draw() } S.growth = S.growth.filter(g => g.id !== id); save(); U.stack.pop(); draw(1); toast('Deleted') },
  gnote: id => { W(id).notes.unshift({ d: S.today, t: P0().d.note.trim() }); P0().d.note = ''; save(); draw(); toast('Saved') },
  drop: id => { const p = P0(); if (!p.d.sure) { p.d.sure = 1; return draw() } Hb(id).off = 1; save(); U.stack.pop(); draw(1); toast('Removed') },
  fold: () => { if (S.pref.fold) delete S.pref.fold; else S.pref.fold = 1; save(); draw() },
  edit: () => { const d = P0().d; d.edit = !d.edit; draw() },
  ans: (i, v) => { P0().d.a[i] = +v; draw() },
  tensave: () => { const p = P0(), n = tenScore(p.d.a), a = ar(p.id); S.assess[`${p.id}|${S.today}`] = p.d.a; latestAnswers(); setScore(p.id, n, source()); save(); U.stack.pop(); draw(1); toast(`${a.n} is a ${n}`) },
  ideas: () => { const p = P0(); p.ideas = !p.ideas },
  idea: i => { const p = P0(), x = F(p.d.a); p.d.t = (p.d.kind === 2 ? x.habits : x.goals)[i]; draw() },
  walk: () => { const have = new Set([...live(), ...S.growth].map(g => g.a)), w = S.areas.filter(a => !have.has(a.id)).map(a => a.id); if (!w.length) return toast('Every area has something'); U.stack.push({ v: 'add', walk: w, i: 0, d: { kind: 0, a: w[0], term: 0, k: 0, aim: 0 } }); draw(1) },
  skip: () => { const p = P0(); if (p.i < p.walk.length - 1) { p.i++; p.d = { kind: 0, a: p.walk[p.i], term: 0, k: 0, aim: 0 } } else U.stack.pop(); draw(1) },
  add: () => { const p = P0(), d = p.d, t = d.t.trim();
    if (d.kind === 0) S.goals.push({ id: 'g' + uid(), t, a: d.a, due: d.term ? YEAR_END : qNow(), st: 0, next: (d.next || '').trim(), why: (d.why || '').trim(), h: [] });
    if (d.kind === 1) S.growth.push({ id: 'w' + uid(), t, a: d.pa || '', ask: '', want: (d.want || '').trim(), notes: [], q: [] });
    if (d.kind === 2) { const id = 'h' + uid(); S.habits.push({ id, n: t, a: d.a, k: KINDS[d.k], aim: d.aim, u: d.k === 3 ? (d.u || '').trim() : 'days', ...(d.s ? { s: 1 } : {}) }); S.log[id] = {} }
    save(); toast('Added'); if (p.walk) return A.skip(); U.stack.pop(); if (d.kind < 2 && U.tab === 'today' && !U.stack.length) U.tab = 'goals'; draw(1) },
  theme: v => { window.keelTheme.set(v); draw() },
  savehabit: id => { const h = Hb(id), d = P0().d; if (!h || !d.n.trim()) return;
    const k = KINDS[d.k], was = h.k;
    h.n = d.n.trim(); h.a = d.a; h.k = k; h.aim = k === 'number' ? d.aim : Math.min(7, d.aim);
    if (k === 'number') h.u = d.u.trim(); else if (was === 'number') h.u = 'days';
    save(); U.stack.pop(); draw(1); toast('Saved') },
  syncnow: () => run(),
  syncoff: () => { const p = P0(); if (!p.d.sure) { p.d.sure = 1; return draw() } p.d.sure = 0; disconnect(); draw(); toast('Sync is off') },
  syncon: async () => { const p = P0(), d = p.d, cfg = { owner: (d.owner || '').trim(), repo: (d.repo || '').trim(), token: (d.token || '').trim() };
    if (!cfg.owner || !cfg.repo || !cfg.token) { d.msg = 'Fill in all three.'; return draw() }
    d.busy = 1; d.msg = ''; draw();
    try { await connect(cfg); d.token = ''; if (P0() === p) { U.stack.pop(); afterSync(); draw(1); toast(Sync.state === 'ok' ? 'Sync is on' : Sync.msg) } }
    catch (e) { d.busy = 0; d.msg = e instanceof TypeError ? 'Couldn’t reach GitHub. Check your connection.' : e.message; draw() } },
  setup: () => { U.stack = [startSetup(S.pref.setup ? 'plan' : S.pref.setupStep)]; draw(1) },
  export: exportFile,
  doimport: () => { apply(recs, P0().d.x.ops); reload(); U.stack.pop(); const p = P0(); if (p?.v === 'setup' && p.name === 'start') p.name = 'plan'; if (S.pref.setup && p?.v === 'setup') U.stack = []; draw(1); toast('Imported') }
};
Object.assign(A, setupActions({ draw, P0, toast, setScoreFor: setScore }));

app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [n, ...a] = b.dataset.a.split('|'); A[n]?.(...a) });
app.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })) } });
addEventListener('keydown', e => { if (e.key === 'Escape' && U.stack.length) A.back() });
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.r) { // a rating slider on the quarterly
    P0().d.sc[t.dataset.r] = +t.value; const o = app.querySelector(`[data-o="${t.dataset.r}"]`); if (o) o.textContent = t.value; t.classList.remove('un'); return keep();
  }
  if (!t.dataset.m) return; setP(t.dataset.m, t.value);
  // switch the button on or off without rebuilding the field being typed in
  const p = P0(); if (!p) return; const d = p.d, b = app.querySelector('.end .btn');
  if (p.v === 'add' && b) b.disabled = !(d.kind != null && d.t?.trim());
  if (p.v === 'growth') { const n = app.querySelector('[data-a^=gnote]'); if (n) n.disabled = !d.note?.trim() }
  if (p.v === 'change' && b) b.disabled = !okChg(d);
  if (p.v === 'edithabit' && b) b.disabled = !d.n.trim();
  if (p.v === 'weekly' && t.dataset.m.startsWith('d.ch') && b) b.disabled = !okChg(d.ch[t.dataset.m.split('.')[2]]);
  if (p.v === 'quarterly') { const n = app.querySelector('[data-a=qadd]'); if (n) n.disabled = !d.nt?.trim() }
});
// Tapping a slider without dragging it still counts as an answer.
app.addEventListener('click', e => { const t = e.target, p = P0(); if (t.dataset?.r && p && p.d.sc[t.dataset.r] == null) { p.d.sc[t.dataset.r] = +t.value; keep(); draw() } });
app.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.r) return draw(); // the eighth rating brings the old scores into view
  if (t.hasAttribute('data-file')) { const file = t.files[0]; t.value = ''; if (file) importFile(file); return }
  if (t.dataset.m === 'd.day') { const p = P0(), day = t.value || S.today, d = (S.log[p.id] || {})[day] || {}; p.d = { day, p: d.p, t: d.t, n: d.n }; draw() }
});

// The date follows the phone: on return to the app, and at midnight.
function newDay() { if (S.today !== today()) { S.today = today(); draw() } }
function atMidnight() { const n = new Date(); setTimeout(() => { newDay(); atMidnight() }, new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2) - n) }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') newDay() });
addEventListener('pageshow', () => { if (S) newDay() });

// A device that was mid-setup and has now received a finished year goes straight to it.
function afterSync() { if (S.pref.setup && U.stack.some(e => e.v === 'setup')) U.stack = U.stack.filter(e => e.v !== 'setup' && e.v !== 'syncsetup') }
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
onSync(got => {
  const line = $('#syline'); if (line) { line.textContent = syncLine(); line.classList.toggle('err', Sync.state === 'error') }
  if (!got) return;
  afterSync();
  const p = P0();
  if (p && isCheckin(p.v) && !p.fin) { const done = finished(p); if (Array.isArray(done)) { p.fin = 1; p.r = done } else if (!p.touched) loadDraft(p) }
  if (!typing()) draw(); // never rebuild the screen under someone's thumbs
});
addEventListener('online', () => schedule(200));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(200) });

if (window.top === window.self) failed(() => toast('Couldn’t save on this phone'));
if (window.top === window.self) init().then(() => {
  if (!S.pref.setup) U.stack = [startSetup(S.pref.setupStep)];
  draw(1); atMidnight(); navigator.storage?.persist?.(); schedule(50);
}).catch(() => { app.innerHTML = '<div class="pad"><h1>Keel</h1><p>This phone wouldn’t open the app’s storage. Close the app and open it again.</p></div>' });
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
