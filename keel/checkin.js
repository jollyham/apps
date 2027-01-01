// The weekly and quarterly check-ins. Markup and wording follow the approved prototype.
import { S } from './state.js';
import { D, f, mon, plus, days, qEnd, PLAN_START, YEAR_END, QUARTERS } from './dates.js';
import { optB, note, chg, okChg, doChg } from './screens.js';
import { esc, GR, ST, verse, shown, refOf, G, W, live, cur, jan, setScore, stamp, isQ, tally, wheel, key, und, I, tag, seg, chips, area, text, pick, top, list, MIC } from './ui.js';
import { uid } from './records.js';

export const qName = s => ['First', 'Second', 'Third', 'Fourth'][Math.floor(D(s).getMonth() / 3)] + ' quarter';
const WHY = ['No time', 'Too tired', 'Waiting on someone', 'Step wasn’t clear', 'Didn’t want to'];
const ASK = ['What’s a smaller step that fits?', 'Which day are you freshest?', 'When will you chase them, and who else can you ask?', 'What do you do first, and where?', 'Is this still your goal? What would make it yours again?'];

export const freshCheckin = v => v === 'weekly'
  ? { st: {}, why: {}, diff: {}, next: {}, ch: {}, sc: {}, moment: '' }
  : { year: '', q: {}, st: {}, next: {}, g: {}, h: {}, sc: {}, new: [], nt: '', na: S.areas[0].id };

const status = (d, g) => d.st[g.id] ?? g.st;
// One pursuit a week, in turn, starting with the first.
const turn = m => { const n = S.growth.length; return n ? S.growth[((Math.round(days(mon(PLAN_START), m) / 7) % n) + n) % n] : null };
export const wSteps = p => ['goals', ...live().filter(g => status(p.d, g)).map(g => g.id), 'wheel'];
// The last quarter has no next quarter, so it has no year-goal or new-goal pages.
export const qSteps = p => { const last = p.key >= YEAR_END; return ['verse', 'q', ...(last ? [] : ['y']), ...S.growth.map(g => g.id), 'h', 'r', ...(last ? [] : ['n']), 'done'] };
// New and carried goals are due at the end of the quarter after this one, or of today's if this one was done late.
const nextDue = e => { const d = qEnd(S.today > plus(e, 1) ? S.today : plus(e, 1)); return d > YEAR_END ? YEAR_END : d };
const due = e => live().filter(g => g.due <= e), later = e => live().filter(g => g.due > e);

export function weekly(p) {
  const d = p.d, m = p.key, L = live(), steps = wSteps(p); p.step = Math.min(p.step, steps.length - 1); const s = steps[p.step];
  if (s === 'goals') {
    const row = g => `<div class="stk" style="padding:10px 0"><b style="font-weight:600;line-height:1.28">${esc(g.t)}</b>${seg('d.st.' + g.id, ST, status(d, g))}</div>`;
    const end = plus(m, 6), q = L.filter(isQ), y = L.filter(g => !isQ(g)), w = turn(m);
    return `<div class="pad">${top('Weekly check-in', f(m) + ' to ' + f(end))}${S.plan.verses.length ? `${verse(17, shown())}<b style="font-size:15px;margin-top:-10px">${refOf(shown())}</b>` : ''}
    <div class="pan" style="padding:8px 16px">${S.habits.filter(h => !h.off).map(h => `<div class="row" style="min-height:36px"><span>${esc(h.n)}</span><b style="font-weight:650">${tally(h, m)}</b></div>`).join('') || '<p class="s">No habits yet.</p>'}</div>
    ${L.length ? `<div><h2>Can you finish these on time?</h2>${q.length ? `<p class="s" style="margin-top:8px">This quarter</p>${q.map(row).join('')}` : ''}${y.length ? `<p class="s" style="margin-top:8px">This year</p>${y.map(row).join('')}` : ''}</div>` : ''}
    ${w ? `<label><h2>Pursuing ${esc(w.t.toLowerCase())}</h2>${w.ask ? `<p class="serif" style="font-size:19px;line-height:1.38">${esc(w.ask)}</p>` : ''}<span>One moment from this week, good or bad?</span>${area('d.moment', d.moment, MIC)}</label>` : ''}
    <div class="end"><button class="btn" data-a="wnext">Next</button></div></div>`;
  }
  if (s === 'wheel') {
    const c = cur();
    return `<div class="pad" style="gap:10px">${top('Has anything moved?', 'Change what’s different. Leave the rest.')}${Object.keys(GR).map(g => `<div class="stk" style="gap:0"><span class="gh" style="background:var(--${g})">${GR[g]}</span>${S.areas.filter(a => a.g === g).map(a => { const v = d.sc[a.id] ?? c[a.id]; return `<div class="row" style="min-height:54px"><span><b style="font-weight:600">${esc(a.n)}</b>${c[a.id] != null && v !== c[a.id] ? ` <span class="s">was ${c[a.id]}</span>` : ''}</span><div class="step"><button data-a="wb|${a.id}|-1" aria-label="Lower ${esc(a.n)}">−</button><b>${v ?? '–'}</b><button data-a="wb|${a.id}|1" aria-label="Raise ${esc(a.n)}">+</button></div></div>` }).join('')}</div>`).join('')}<div class="end"><button class="btn" data-a="wsave">Done for the week</button></div></div>`;
  }
  const g = G(s), i = status(d, g);
  return `<div class="pad">${top(i === 1 ? 'What got in the way?' : 'Change this goal', esc(g.t))}${i === 1 ? `${chips('d.why.' + s, WHY, d.why[s])}<label><h2>${d.why[s] == null ? 'What will you do differently?' : ASK[d.why[s]]}</h2>${area('d.diff.' + s, d.diff[s], MIC)}</label><label><h2>Next step</h2>${text('d.next.' + s, d.next[s] ?? g.next)}</label>` : chg(d.ch[s] ||= {}, 'd.ch.' + s + '.', g, 1)}<div class="end"><button class="btn" data-a="wnext" ${i === 2 && !okChg(d.ch[s]) ? 'disabled' : ''}>Next</button></div></div>`;
}

export function finishWeekly(p) {
  const d = p.d, m = p.key, before = cur(), w = turn(m), L = live();
  const log = (g, t) => g.h.unshift({ d: S.today, t, c: stamp() });
  for (const g of L) {
    const i = status(d, g);
    if (i !== g.st) log(g, ST[i] + '.');
    g.st = i;
    if (i === 1) { const y = d.why[g.id], t = (d.diff[g.id] || '').trim(); if (y != null || t) log(g, (y != null ? WHY[y] + '. ' : '') + t); if (d.next[g.id] != null) g.next = d.next[g.id].trim() }
    if (i === 2) doChg(g, d.ch[g.id]);
  }
  if (d.moment?.trim() && w) w.notes.unshift({ d: S.today, t: d.moment.trim() });
  const moved = S.areas.filter(a => d.sc[a.id] != null && d.sc[a.id] !== before[a.id]);
  for (const a of moved) setScore(a.id, d.sc[a.id], 'weekly');
  const now = live(), next = plus(mon(S.today > plus(m, 6) ? S.today : m), 6);
  p.r = [['On track', now.filter(g => !g.st).length + ' of ' + now.length],
    ['Moved', moved.length ? moved.map(a => before[a.id] == null ? `${a.n} at ${d.sc[a.id]}` : `${a.n} ${before[a.id]} to ${d.sc[a.id]}`).join(', ') : 'Nothing this week'],
    ['Next check-in', f(S.today > plus(m, 6) ? next : plus(m, 13), { weekday: 'long', month: 'long', day: 'numeric' })]];
  S.weeks[m] = p.r; delete S.draft['weekly-' + m]; p.fin = 1;
}

export function quarterly(p) {
  const d = p.d, e = p.key, last = e >= YEAR_END, steps = qSteps(p); p.step = Math.min(p.step, steps.length - 2);
  const s = steps[p.step], ne = nextDue(e), sub = `Quarterly check-in, ${p.step + 1} of ${steps.length - 1}`;
  const nx = (t = 'Next', ok = 1) => `<div class="end"><button class="btn" data-a="qnext" ${ok ? '' : 'disabled'}>${p.step === steps.length - 2 ? 'Finish the quarter' : t}</button>${p.step ? '<button class="txt" data-a="qback">Back</button>' : ''}</div>`;
  if (s === 'verse') return `<div class="pad">${top('Start here', sub)}${S.plan.verses.length ? `<div class="pan" style="padding:18px">${verse(19)}<b style="display:block;font-size:15px;margin-top:8px">${esc(S.plan.ref)}</b></div>` : ''}<div class="blks"><section class="blk g"><h2>The goal for the year</h2><p class="serif">${esc(S.plan.goal) || 'Not written yet'}</p></section></div><label><h2>Is that true yet?</h2>${area('d.year', d.year, 'Say how, or what’s missing. ' + MIC, 3)}</label><button class="lnk" data-a="open|verse">Read your purpose and the rest</button>${nx()}</div>`;
  if (s === 'q') {
    const q = due(e), answered = q.every(g => d.q[g.id]?.r === 0 || d.q[g.id]?.r === 1 && (last || d.q[g.id].n != null));
    return `<div class="pad">${top(q.length > 1 ? 'Did you finish these?' : 'Did you finish it?', sub)}${q.map(g => { const r = d.q[g.id] ||= {}; return `<div class="stk" style="gap:10px"><div>${tag(g.a)}</div><b style="font-size:20px;font-weight:650;line-height:1.28">${esc(g.t)}</b><span class="s">Due ${f(g.due)}</span>${seg('d.q.' + g.id + '.r', ['Done', 'Not done'], r.r)}${r.r === 1 && !last ? `<b style="font-weight:650;margin-top:4px">What now?</b>${optB('d.q.' + g.id + '.n', 0, r.n, 'Carry it over', `New date ${f(ne)}. ${f(g.due)} stays on record.`)}${optB('d.q.' + g.id + '.n', 1, r.n, 'Make it smaller', 'Trim it, then carry it over')}${r.n === 1 ? text('d.q.' + g.id + '.t', r.t ?? g.t) : ''}${optB('d.q.' + g.id + '.n', 2, r.n, 'Stop', 'Say why in a line, then let it go')}${r.n === 2 ? text('d.q.' + g.id + '.w', r.w, 'Why?') : ''}` : ''}</div>` }).join('<div style="height:1px;background:var(--line)"></div>') || '<p>No goals were due this quarter.</p>'}${nx('Next', answered)}</div>`;
  }
  if (s === 'y') return `<div class="pad">${top('Year goals', sub)}${later(e).map(g => `<div class="stk" style="gap:10px"><b style="font-weight:650;line-height:1.28">${esc(g.t)}</b>${seg('d.st.' + g.id, ST, status(d, g))}<label><span class="s">What needs to happen by ${f(ne)}?</span>${text('d.next.' + g.id, d.next[g.id] ?? g.next)}</label></div>`).join('') || '<p>No year-long goals.</p>'}${nx()}</div>`;
  if (s === 'h') return `<div class="pad">${top('Still want these?', sub)}<div class="hr">${S.habits.filter(h => !h.off).map(h => `<div class="stk" style="padding:12px 0"><b style="font-weight:600">${esc(h.n)}</b>${seg('d.h.' + h.id, ['Keep', 'Stop'], d.h[h.id] ?? 0)}</div>`).join('') || '<p>No habits yet.</p>'}</div>${nx()}</div>`;
  if (s === 'r') {
    const c = cur(), all = S.areas.every(a => d.sc[a.id] != null);
    return `<div class="pad" style="gap:8px">${top('Rate it fresh', sub)}<p>Where is each area today, 1 to 10? ${all ? 'Here’s what you said before.' : 'Your old scores stay hidden until you’ve done all ' + S.areas.length + '.'}</p>${Object.keys(GR).map(g => `<div class="stk" style="gap:0;margin-top:6px"><span class="gh" style="background:var(--${g})">${GR[g]}</span>${S.areas.filter(a => a.g === g).map(a => `<div style="padding-top:10px"><span class="row"><b style="font-weight:600">${esc(a.n)}</b><span><b data-o="${a.id}" style="font-size:20px">${d.sc[a.id] ?? '–'}</b>${all && c[a.id] != null && d.sc[a.id] !== c[a.id] ? ` <span class="s">was ${c[a.id]}</span>` : ''}</span></span><input type="range" class="${d.sc[a.id] == null ? 'un' : ''}" min="1" max="10" step="1" value="${d.sc[a.id] ?? 5}" data-r="${a.id}" aria-label="${esc(a.n)}"></div>`).join('')}</div>`).join('')}${nx('Next', all)}</div>`;
  }
  if (s === 'n') {
    const carried = due(e).filter(g => d.q[g.id]?.r === 1 && d.q[g.id].n < 2), have = new Set([...carried, ...later(e)].map(g => g.a).concat(d.new.map(x => x.a)));
    return `<div class="pad">${top('What are you going after?', sub)}<p>By ${f(ne)}.</p>${carried.length || d.new.length ? `<div class="hr">${carried.map(g => `<div class="row" style="min-height:52px"><span>${esc(d.q[g.id].t || g.t)} <span class="s">carried over</span></span>${tag(g.a)}</div>`).join('')}${d.new.map((g, i) => `<div class="row" style="min-height:52px"><span>${esc(g.t)}</span><span class="row" style="gap:0">${tag(g.a)}<button class="ic" data-a="qdel|${i}" aria-label="Remove">${I.x}</button></span></div>`).join('')}</div>` : ''}
    <div class="pan stk" style="gap:12px"><label><h2>Add a goal</h2>${text('d.nt', d.nt, 'Something you’ll finish')}</label>${pick('d.na', d.na)}<button class="btn o" data-a="qadd" ${d.nt?.trim() ? '' : 'disabled'}>Add it</button></div>
    <p class="s">Areas with no goal: ${list(S.areas.filter(a => !have.has(a.id)).map(a => esc(a.n))) || 'none'}. That’s fine if you mean it.</p>${nx()}</div>`;
  }
  const g = W(s), r = d.g[s] ||= {};
  return `<div class="pad">${top('Pursuing ' + esc(g.t.toLowerCase()), sub)}${g.ask ? `<p class="serif" style="font-size:20px;line-height:1.38">${esc(g.ask)}</p>` : ''}<div class="pan"><b style="font-weight:650">What you wrote this quarter</b><div class="hr">${g.notes.filter(n => n.d > (QUARTERS[QUARTERS.indexOf(e) - 1] || '') && (S.today <= e || n.d <= e)).slice().reverse().map(n => note(f(n.d), n.t)).join('') || '<p class="s" style="padding:8px 0">No notes this time.</p>'}</div></div><label><h2>Where have you grown?</h2>${area('d.g.' + s + '.a', r.a, MIC)}</label><label><h2>Where did you fall short?</h2>${area('d.g.' + s + '.b', r.b, MIC)}</label><label><h2>What will you work on next?</h2>${area('d.g.' + s + '.c', r.c, MIC)}</label>${last ? '' : `<div class="stk"><span>Turn that into something?</span>${chips('d.g.' + s + '.to', ['Add a goal', 'Add a habit', 'Leave it as is'], r.to ?? 2)}${(r.to ?? 2) < 2 ? text('d.g.' + s + '.tt', r.tt, r.to === 0 ? 'The goal, in a few words' : 'The habit, in a few words') + pick('d.g.' + s + '.ar', r.ar || g.a || S.areas[0].id) : ''}</div>`}${nx()}</div>`;
}

export function finishQuarterly(p) {
  const d = p.d, e = p.key, last = e >= YEAR_END, ne = nextDue(e), q = due(e), y = later(e), before = cur();
  const log = (g, t) => g.h.unshift({ d: S.today, t, c: stamp() });
  const habit = (n, a) => { const id = 'h' + uid(); S.habits.push({ id, n, a, k: 'check', aim: 0, u: 'days' }); S.log[id] = {} };
  const fresh = [...d.new];
  let won = 0, carried = 0;
  for (const g of q) {
    const r = d.q[g.id] || {};
    if (r.r === 0) { g.end = 'done'; g.endD = S.today; log(g, 'Finished.'); won++ }
    else if (last || r.r !== 1) continue;
    else if (r.n === 2) { g.end = 'stop'; g.endD = S.today; log(g, 'Stopped. ' + (r.w || '')) }
    else { if (r.n === 1 && r.t?.trim() && r.t.trim() !== g.t) { log(g, `Was “${g.t}.”`); g.t = r.t.trim() } log(g, `Carried over. First due ${f(g.due)}.`); g.due = ne; g.st = 0; carried++ }
  }
  const id = 'q' + e, c = D(e).getTime();
  if (d.year?.trim()) S.yr = [{ id, n: qName(e), t: d.year.trim(), c }, ...S.yr.filter(x => x.id !== id)];
  for (const g of y) { const i = status(d, g); if (i !== g.st) log(g, ST[i] + '.'); g.st = i; if (d.next[g.id] != null) g.next = d.next[g.id].trim() }
  for (const g of S.growth) {
    const r = d.g[g.id] || {}, t = (r.tt || '').trim(), a = r.ar || g.a || S.areas[0].id;
    if (r.a || r.b || r.c) g.q = [{ id, n: qName(e), a: r.a, b: r.b, w: r.c, c }, ...g.q.filter(x => x.id !== id)];
    if (t && r.to === 0) fresh.push({ t, a });
    if (t && r.to === 1) habit(t, a);
  }
  for (const h of S.habits) if (d.h[h.id] === 1) h.off = 1;
  if (!last) for (const n of fresh) S.goals.push({ id: 'g' + uid(), t: n.t, a: n.a, due: ne, st: 0, next: '', why: '', h: [] });
  for (const a of S.areas) if (d.sc[a.id] != null) setScore(a.id, d.sc[a.id], 'quarterly');
  const J = jan(), now = cur();
  const big = S.areas.filter(a => J[a.id] != null && now[a.id] != null).sort((x, z) => Math.abs(now[z.id] - J[z.id]) - Math.abs(now[x.id] - J[x.id]))[0];
  p.r = [['Goals finished', q.length ? `${won} of ${q.length}` : 'None due'],
    ...(last ? [] : [['Carried over', carried], ['New for next quarter', fresh.length]]),
    ['Biggest move', !big || J[big.id] === now[big.id] ? 'Holding steady' : `${big.n}, ${J[big.id]} to ${now[big.id]}`]];
  S.quarters[e] = p.r;
  if (S.today <= e) S.weeks[mon(S.today)] ||= 1; // the quarterly stands in for that week's check-in
  delete S.draft['quarterly-' + e]; p.fin = 1;
}

const warm = '<svg class="warm" viewBox="0 0 430 150" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--Wt)" d="M0 62C70 20 150 16 226 48S360 96 430 40V150H0Z"/><path fill="#f7c340" d="M0 92C66 56 146 52 232 82S372 122 430 78V150H0Z"/><path fill="#f4806b" d="M0 124C88 96 158 92 246 114S384 140 430 114V150H0Z"/></svg>';
export const finPage = p => `<div class="pad" style="position:relative;gap:10px;padding-bottom:28px"><div style="align-self:flex-start"><h1 style="font-size:34px;padding-top:8px">${p.v === 'weekly' ? 'Done for the week.' : qName(p.key) + ', done.'}</h1>${und()}</div>${wheel(cur(), jan(), null, false)}${Object.keys(jan()).length ? key : ''}<div class="pan hr" style="padding:4px 16px;position:relative;z-index:1">${p.r.map(x => `<div class="row" style="min-height:44px"><span>${esc(x[0])}</span><b style="font-weight:650;text-align:right">${esc(x[1])}</b></div>`).join('')}</div>${warm}<div class="end" style="position:relative;z-index:1;padding-top:44px"><button class="btn" data-a="home">Close</button></div></div>`;
