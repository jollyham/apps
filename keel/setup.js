// First run. Each step can be skipped, and setup can be opened again from Settings.
import { S, U, save } from './state.js';
import { DAY_ONE } from './content.js';
import { esc, GR, I, top, area, verse, cur, live, tag } from './ui.js';
import { passageFields, elementFields } from './screens.js';

const STEPS = ['start', 'plan', 'ask', 'score', 'goals', 'habits'];
const toAsk = p => S.growth.filter(g => !g.ask && !p.d.skipped?.[g.id]);
export const startSetup = from => ({ v: 'setup', name: from || 'start', d: {} });
const foot = (label, act = 'snext', ghost) => `<div class="end"><button class="btn ${ghost ? 'o' : ''}" data-a="${act}">${label}</button></div>`;

export function setupScreen(p) {
  if (p.name === 'start') return `<div class="pad">${top('Set up your year', 'Each step can be skipped and come back to.')}
    <p>Your year stays on this phone. If you have your plan file, import it first.</p>
    <div class="end"><label class="btn">Import my plan file<input type="file" accept=".json,application/json" data-file></label><button class="btn o" data-a="open|syncsetup">Sync from GitHub</button><button class="txt" data-a="snext">Start without a file</button></div></div>`;
  if (p.name === 'plan') { const has = S.plan.verses.length, ed = p.d.edit || !has;
    return `<div class="pad">${top('Your year', 'Confirm the passage and the five elements.')}
    ${ed ? passageFields() : `<div class="pan" style="padding:18px">${verse(19)}<div class="row" style="margin-top:8px"><b style="font-size:15px">${esc(S.plan.ref)}</b><button class="lnk" data-a="edit">Edit</button></div></div>`}
    ${elementFields()}
    <div class="stk"><h2>Pursue</h2><div class="hr">${S.growth.map(g => `<div style="padding:10px 0"><b style="font-weight:600">${esc(g.t)}</b>${g.ask ? `<div class="s">${esc(g.ask)}</div>` : ''}</div>`).join('') || '<p class="s">Nothing yet.</p>'}</div><button class="lnk" data-a="open|add|growth">Add something to pursue</button></div>
    ${foot('Next')}</div>` }
  if (p.name === 'ask') { const g = toAsk(p)[0];
    return `<div class="pad">${top('Pursuing ' + esc(g.t.toLowerCase()), 'What will you ask yourself?')}<label><h2>Your question</h2>${area('growth.ask.' + g.id, g.ask, 'What will you ask yourself about ' + g.t.toLowerCase() + '?', 3)}</label><div class="end"><button class="btn" data-a="sask|${g.id}">Next</button><button class="txt" data-a="sask|${g.id}">Skip for now</button></div></div>` }
  if (p.name === 'score') { const c = cur();
    return `<div class="pad" style="gap:10px">${top('Where are you today?', 'Score each area from 1 to 10. This becomes your January line.')}${Object.keys(GR).map(g => `<div class="stk" style="gap:0"><span class="gh" style="background:var(--${g})">${GR[g]}</span>${S.areas.filter(a => a.g === g).map(a => `<div class="row" style="min-height:54px"><span><b style="font-weight:600;display:block">${esc(a.n)}</b><button class="lnk" data-a="open|ten|${a.id}" style="font-size:15px;font-weight:550">Ten questions</button></span><div class="step"><button data-a="sbump|${a.id}|-1" aria-label="Lower ${esc(a.n)}">−</button><b>${c[a.id] ?? '–'}</b><button data-a="sbump|${a.id}|1" aria-label="Raise ${esc(a.n)}">+</button></div></div>`).join('')}</div>`).join('')}${foot('Next')}</div>` }
  if (p.name === 'goals') { const L = live();
    return `<div class="pad">${top('Add your goals', 'Go area by area. Skip any you like.')}
    <button class="btn" data-a="walk">Go through the areas one at a time</button>
    <div class="hr">${L.map(g => `<button class="row" data-a="open|goal|${g.id}" style="width:100%;min-height:52px"><span>${esc(g.t)}</span>${tag(g.a)}</button>`).join('') || '<p class="s">No goals yet.</p>'}</div>
    ${foot('Next', 'snext', true)}</div>` }
  const want = p.d.pick ||= { dev: 1, pray: 1, grat: 1 }, other = S.habits.filter(h => !h.off && !DAY_ONE.some(x => x.id === h.id));
  return `<div class="pad">${top('Pick your habits', 'Tap to leave one out.')}
    <div class="chips" role="group">${DAY_ONE.map(h => `<button data-a="spick|${h.id}" aria-pressed="${S.habits.some(x => x.id === h.id && !x.off) || !!want[h.id]}">${h.n}</button>`).join('')}</div>
    ${other.length ? `<div class="hr">${other.map(h => `<div style="padding:10px 0">${esc(h.n)}</div>`).join('')}</div>` : ''}
    <button class="lnk" data-a="open|add|habit">Add your own</button>
    ${foot('Finish')}</div>`;
}

export function setupActions({ draw, P0, toast, setScoreFor }) {
  const go = name => { const p = P0(); p.name = name; p.d.edit = false; S.pref.setupStep = name; save(); draw(1) };
  const next = () => {
    const p = P0(); let i = STEPS.indexOf(p.name) + 1;
    if (STEPS[i] === 'ask' && !toAsk(p).length) i++;
    if (i < STEPS.length) return go(STEPS[i]);
    for (const h of DAY_ONE) { const have = S.habits.find(x => x.id === h.id), want = p.d.pick?.[h.id]; if (have) { if (want) delete have.off } else if (want) { S.habits.push({ ...h, a: 'faith', aim: 0, u: 'days' }) } }
    S.pref.setup = 1; delete S.pref.setupStep; save(); U.stack = []; U.tab = 'today'; draw(1); toast('You’re set up');
  };
  return {
    snext: next,
    sask: id => { const p = P0(); (p.d.skipped ||= {})[id] = 1; if (toAsk(p).length) draw(1); else next() },
    sbump: (a, n) => { setScoreFor(a, Math.max(1, Math.min(10, cur()[a] == null ? 5 : cur()[a] + +n)), 'setup'); save(); draw() },
    spick: id => { const p = P0(), h = S.habits.find(x => x.id === id); if (h) { if (h.off) delete h.off; else h.off = 1; p.d.pick[id] = h.off ? 0 : 1; save() } else p.d.pick[id] = p.d.pick[id] ? 0 : 1; draw() }
  };
}
