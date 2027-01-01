// The three tabs and every other screen. Markup and wording follow the approved prototype.
import { S, U, Sync, syncOn } from './state.js';
import { F, F8, tenScore } from './content.js';
import { YEAR_END, days, f, wd, mon, plus, qEnd, iso } from './dates.js';
import * as u from './ui.js';
import { quarterDue, quarterFor, weekDue, weekFor } from './dates.js';
import { weekly, quarterly, qName } from './checkin.js';
const { esc, GR, ST, verse, shown, refOf, ar, G, W, Hb, live, qNow, isQ, cur, jan, low, wk, tally, run, I, chev, tag, status, seg, chips, area, text, pick, top, MIC, waves, key, wheel } = u;
export const optB=(m,i,v,t,s)=>`<button class="opt" data-a="set|${m}|${i}" aria-pressed="${v===i}"><b>${t}</b><span>${s}</span></button>`;
export const note=(d,t)=>`<div style="padding:11px 0"><div class="s">${d}</div><div>${esc(t)}</div></div>`;
const readPassage = open => S.plan.verses.length ? `<details ${open ? 'open' : ''}><summary>${open ? esc(S.plan.ref) : 'Read ' + esc(S.plan.ref)}</summary><div class="pan">${verse(open ? 17 : 18)}</div></details>` : '';
export const passageText = () => S.plan.verses.map(v => v[0] + ' ' + v[1]).join('\n');
export const passageFields = () => `<label><h2>Reference</h2>${text('plan.ref', S.plan.ref, 'Book, chapter and verses')}</label><label><h2>Passage (KJV)</h2>${area('plan.passage', passageText(), 'One verse to a line, starting with its number', 8)}<span class="s">Put *stars* around words in italics.</span></label>`;
const BLOCKS = [['purpose', 'Purpose', 7], ['intention', 'Intention', 2], ['abandon', 'Abandon', 2], ['goal', 'Goal', 3]];
export const elementFields = () => BLOCKS.map(([k, h, n]) => `<label><h2>${h}</h2>${area('plan.' + k, S.plan[k], '', n)}</label>`).join('');

export const syncLine = () => {
  if (!syncOn()) return 'Off on this phone.';
  if (Sync.state === 'syncing') return 'Syncing…';
  if (Sync.state === 'error' || Sync.state === 'offline') return Sync.msg;
  const m = Sync.cfg.lastSync ? Math.round((Date.now() - Sync.cfg.lastSync) / 6e4) : null;
  return m == null ? 'On' : 'Synced ' + (m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : f(iso(new Date(Sync.cfg.lastSync))));
};
const syncPanel = d => syncOn() ? `<div class="pan stk"><h2>Sync</h2><p id="syline" style="font-size:16px" class="${Sync.state === 'error' ? 'err' : ''}" aria-live="polite">${esc(syncLine())}</p><span class="s">${esc(Sync.cfg.owner)}/${esc(Sync.cfg.repo)}</span></div>
  <button class="btn o" data-a="syncnow">Sync now</button><button class="txt" data-a="syncoff">${d.sure ? 'Tap again to turn sync off' : 'Turn off sync on this phone'}</button>`
  : `<button class="btn" data-a="open|syncsetup">Sync with GitHub</button>`;
const owner = () => location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';

export const T = {
today() {
  const done = h => !!(S.log[h.id] || {})[S.today], steps = live().filter(g => g.next), show = shown(), big = show === 'all' ? 20 : 26, fold = S.pref.fold;
  const blocks = [['p','Purpose',S.plan.purpose],['i','Intention',S.plan.intention],['a','Abandon',S.plan.abandon],['u','Pursue',S.growth.map((g, i) => i ? g.t.toLowerCase() : g.t).join(', ')],['g','Goal',S.plan.goal]];
  // A waiting quarterly and this week's check-in can both be on offer.
  const qd = quarterDue(S.today, S.quarters), wk0 = weekDue(S.today, S.weeks, S.quarters), qk = quarterFor(S.today, S.quarters);
  const due = [qd && ['quarterly', qName(qd) + ' check-in', 'Take your time. You can stop and come back.'], wk0 && ['weekly', 'Weekly check-in', wk0 < mon(S.today) ? 'For last week. About 4 minutes' : 'About 4 minutes']].filter(Boolean);
  const rows = [['weekly', 'Weekly check-in', S.weeks[weekFor(S.today, S.weeks)] ? 'Done this week' : 'Opens Friday'], ['quarterly', 'Quarterly check-in', S.quarters[qk] ? 'Done' : 'Due ' + f(qk)]];
  return `<div class="hero"><div class="row"><span class="s">${wd(S.today)}</span><button class="ic" data-a="open|settings" aria-label="Settings" style="margin-right:-10px">${I.gear}</button></div>
   <button data-a="open|verse" style="display:block;width:100%;margin-top:4px" aria-label="Open your verse and your year">${S.plan.verses.length ? `${verse(big, show)}<b style="display:block;font-size:15px;margin-top:8px">${refOf(show)}</b>` : '<p class="serif vs" style="font-size:24px">Add your passage</p>'}</button>${waves}</div>
  <div class="pad tabbed" style="padding-top:6px;gap:12px">
   ${S.pref.setup ? '' : '<button class="btn" data-a="setup">Finish setting up</button>'}
   ${due.map(x => `<button class="btn" data-a="open|${x[0]}" style="text-align:left;border-radius:24px;padding:12px 18px"><b style="display:block">${x[1]}</b><span style="font-size:15px;font-weight:450;opacity:.8">${x[2]}</span></button>`).join('')}
   <div class="col"><div class="row"><h2>Your year</h2><button class="lnk" data-a="fold" aria-expanded="${!fold}">${fold ? 'Show' : 'Hide'}</button></div>
   ${fold ? '' : `<div class="mini">${blocks.map(x => `<button class="blk ${x[0]}" data-a="open|verse|${x[0]}"><b>${x[1]}</b><span class="serif">${esc(x[2]) || 'Not written yet'}</span></button>`).join('')}</div>`}</div>
   <div class="col"><div class="row" style="margin-top:${fold ? 0 : 8}px"><h2>Habits</h2><button class="lnk" data-a="open|add|habit">Add</button></div>
   <div class="hab">${S.habits.filter(h => !h.off).map(h => { const on = done(h), g = ar(h.a)?.g || 'H'; return `<div class="hb ${g} ${on ? 'on' : ''}"><button class="ck" data-a="tick|${h.id}" aria-pressed="${on}" aria-label="${esc(h.n)} today"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.4" fill="${on ? '#1f1a2b' : 'none'}" stroke="${on ? '#1f1a2b' : 'var(--bd)'}" stroke-width="1.8"/>${on ? `<path d="M9 15.5l4.2 4.2L21.5 11" fill="none" stroke="var(--${g})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg></button><button class="go" data-a="open|habit|${h.id}">${esc(h.n)}<span>${tally(h)}${h.aim || h.k === 'number' ? '' : ' this week'}${run(h) ? `<br>${run(h)}` : ''}</span></button></div>` }).join('') || '<p class="s">No habits yet.</p>'}</div>
   <h2 style="margin-top:8px">Next steps</h2>
   <div class="hr">${steps.map(g => `<div class="row" style="min-height:54px;gap:4px"><button class="ic" data-a="stepdone|${g.id}" aria-label="Mark done: ${esc(g.next)}" style="margin-left:-8px"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.4" fill="none" stroke="var(--bd)" stroke-width="1.8"/></svg></button><button data-a="open|goal|${g.id}" style="flex:1;min-height:54px">${esc(g.next)}</button>${tag(g.a)}</div>`).join('') || '<p class="s">Nothing waiting. Open a goal to set its next step.</p>'}</div>
   <div class="pan hr" style="padding:2px 16px;margin-top:8px">${rows.map(x => `<button class="row" data-a="open|${x[0]}" style="width:100%;min-height:52px"><b style="font-weight:600">${x[1]}</b><span class="row s" style="gap:10px">${x[2]}${chev}</span></button>`).join('')}</div></div>
  </div>`},
goals(){
  const L=live(),q=L.filter(isQ),y=L.filter(g=>!isQ(g)),end=S.goals.filter(g=>g.end),w=Math.max(1,Math.round(days(S.today,qNow())/7)),nq=qNow()!==qEnd(S.today);
  const have=new Set([...L,...S.growth].map(g=>g.a)),none=S.areas.filter(a=>!have.has(a.id));
  const row=g=>`<button data-a="open|goal|${g.id}" style="display:block;width:100%;padding:12px 0"><b style="display:block;font-weight:600;line-height:1.28;margin-bottom:7px">${esc(g.t)}</b><span class="row">${tag(g.a)}${g.end?`<span class="s">${g.end==='done'?'Done':'Stopped'} ${f(g.endD,{month:'short',day:'numeric'})}</span>`:`${!isQ(g)&&g.due!==YEAR_END?`<span class="s" style="margin-right:auto">Due ${f(g.due,{month:'short',day:'numeric'})}</span>`:''}${status(g.st)}`}</span></button>`;
  const sec=(t,r,a,no)=>`<section><div class="row"><h2>${t}</h2><span class="s">${r}</span></div><div class="hr">${a.join('')||`<p class="s" style="padding:10px 0">${no}</p>`}</div></section>`;
  return`<div class="pad tabbed"><div class="row"><h1>Goals</h1><button class="lnk" data-a="open|add">Add</button></div>
   <div class="col"><button class="pan row" data-a="open|verse"><span><span class="s" style="display:block">The goal for the year</span><b class="serif" style="display:block;font-size:19px;font-weight:600;line-height:1.3;margin:2px 0 6px">${esc(S.plan.goal)||'Not written yet'}</b><span class="s">${esc(S.plan.ref)}</span></span>${chev}</button>
   ${sec(nq?'Next quarter':'This quarter',nq?'Due '+f(qNow()):w+(w===1?' week left':' weeks left'),q.map(row),'Nothing due by '+f(qNow())+'.')}
   ${sec('This year','By December 31',y.map(row),'No year-long goals yet.')}</div><div class="col">
   ${sec('Pursue','No finish line',S.growth.map(g=>`<button data-a="open|growth|${g.id}" style="display:block;width:100%;padding:12px 0"><b style="display:block;font-weight:600;margin-bottom:${g.ask?3:7}px">${esc(g.t)}</b>${g.ask?`<span style="display:block;font-size:16px;margin-bottom:5px">${esc(g.ask)}</span>`:''}<span class="row">${tag(g.a)}<span class="s">${g.notes[0]?'Last note '+f(g.notes[0].d):'No notes yet'}</span></span></button>`),'Nothing here yet.')}
   ${end.length?sec('Finished and stopped','',end.map(row),''):''}
   ${none.length?`<div class="pan stk"><b style="font-weight:650">No goal yet</b><div class="chips">${none.map(a=>`<button data-a="open|add|goal|${a.id}">${esc(a.n)}</button>`).join('')}</div><button class="lnk" data-a="walk">Go through them one at a time</button></div>`:''}</div>
  </div>`},
wheel(){
  const a=ar(U.sel)||S.areas[0],s=cur()[a.id],j=jan()[a.id],gs=live().filter(g=>g.a===a.id),ws=S.growth.filter(g=>g.a===a.id),hs=S.habits.filter(h=>h.a===a.id&&!h.off);
  const r=(act,l,x)=>`<button class="row" data-a="${act}" style="width:100%;min-height:48px;padding:6px 0"><span>${l}</span>${x}</button>`;
  return`<div class="pad tabbed" style="gap:8px"><div class="row"><h1>Wheel</h1><span class="s">Week of ${f(mon(S.today))}</span></div>
   <div class="col">${wheel(cur(),jan(),a.id)}${Object.keys(jan()).length?key:''}</div>
   <div class="col"><div class="pan" style="margin-top:8px;padding-bottom:4px"><div class="row"><div><h2>${esc(a.n)}</h2><span class="s">${s==null?'Not scored yet':j==null?'No January score':s===j?'Same as January':(s>j?'Up from ':'Down from ')+j+' in January'}</span></div><div class="step"><button data-a="bump|${a.id}|-1" aria-label="Lower ${esc(a.n)}">\u2212</button><b>${s??'–'}</b><button data-a="bump|${a.id}|1" aria-label="Raise ${esc(a.n)}">+</button></div></div>
   <div class="hr" style="margin-top:8px">${gs.map(g=>r('open|goal|'+g.id,`<b style="font-weight:600">${esc(g.t)}</b>`,status(g.st))).join('')}${ws.map(g=>r('open|growth|'+g.id,'Pursuing '+esc(g.t.toLowerCase()),chev)).join('')}${hs.map(h=>r('open|habit|'+h.id,esc(h.n),`<span class="s">${tally(h)}</span>`)).join('')}${low(a.id)?r('open|add||'+a.id+'|low',`<span class="s" style="display:block">Rated lowest. Work on it?</span>${low(a.id)}`,chev):''}<div style="display:flex;flex-wrap:wrap;column-gap:22px"><button class="lnk" data-a="open|add|goal|${a.id}">Add to ${esc(a.n)}</button><button class="lnk" data-a="open|ten|${a.id}">Answer ten questions</button></div></div></div></div></div>`}
};

export const X = {
weekly, quarterly,
verse(p) { const L = S.plan, ed = p.d.edit, B = (c, h, t) => `<section class="blk ${c}"><h2>${h}</h2>${t}</section>`,
   Tx = (k, n) => ed ? `<textarea data-m="plan.${k}" rows="${n}" aria-label="${k}">${esc(L[k])}</textarea>` : `<p class="serif">${esc(L[k]) || 'Not written yet'}</p>`,
   opts = ['all', ...L.verses.map(v => String(v[0]))];
  return `<div class="pad"><div class="row" style="align-items:flex-start">${top('Your year', '', 'back')}<button class="lnk" data-a="edit">${ed ? 'Done' : 'Edit'}</button></div>
  ${ed ? passageFields() : `<div class="pan" style="padding:18px">${L.verses.length ? `${verse(19)}<div class="row" style="margin-top:8px"><b style="font-size:15px">${esc(L.ref)}</b><span class="s">KJV</span></div>` : '<p class="s">Tap Edit to add your passage.</p>'}</div>`}
  <div class="blks">${B('p', 'Purpose', Tx('purpose', 7))}${B('i', 'Intention', Tx('intention', 2))}${B('a', 'Abandon', Tx('abandon', 2))}
   ${B('u', 'Pursue', S.growth.map(g => ed ? `<label style="margin-top:10px"><b>${esc(g.t)}</b><textarea data-m="growth.ask.${g.id}" rows="3" placeholder="Your question">${esc(g.ask)}</textarea></label>` : `<button class="row" data-a="open|growth|${g.id}"><span><b>${esc(g.t)}</b><span>${esc(g.ask || g.want) || '<u>Write your question</u>'}</span></span><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M2 2l6 6-6 6"/></svg></button>`).join('') || '<p class="s" style="color:inherit;padding-bottom:12px">Nothing yet.</p>')}
   ${B('g', 'Goal', Tx('goal', 3))}</div>
  ${S.yr.length ? `<div><h2>Is it true yet?</h2><div class="hr">${S.yr.map(y => note(esc(y.n), y.t)).join('')}</div></div>` : ''}
  ${L.verses.length > 1 ? `<div class="stk"><h2>Show on Today</h2>${chips('S.show', [L.verses.length === 3 ? 'All three' : 'All', ...L.verses.map(v => 'Verse ' + v[0])], opts.indexOf(shown()))}</div>` : ''}</div>`},
goal(p){const g=G(p.id);if(!g)return X.gone();return`<div class="pad">${top(esc(g.t),'','back')}<div class="row" style="justify-content:flex-start">${tag(g.a)}<span class="s">${g.end?(g.end==='done'?'Done ':'Stopped ')+f(g.endD):'Due '+f(g.due)}</span></div>
  ${g.end?`<button class="btn o" data-a="reopen|${g.id}">Reopen</button>`:`<div class="stk"><h2>Can you finish it on time?</h2>${seg('goal.st.'+g.id,ST,g.st)}</div>
  <div class="stk"><h2>Next step</h2>${text('goal.next.'+g.id,g.next,'One thing you could do this week')}</div>`}
  <div class="stk"><h2>How does this come from your verse?</h2>${area('goal.why.'+g.id,g.why,'Optional. In your own words.')}${readPassage()}</div>
  ${g.h.length?`<div><h2>What\u2019s changed</h2><div class="hr">${g.h.map(x=>note(f(x.d),x.t)).join('')}</div></div>`:''}
  <div class="end" style="gap:8px">${g.end?'':`<button class="btn" data-a="finish|${g.id}">Mark it done</button><button class="btn o" data-a="open|change|${g.id}">Change this goal</button>`}<button class="txt" data-a="delgoal|${g.id}">${p.d.sure?'Tap again to delete it for good':'Delete this goal'}</button></div></div>`},
change(p){const g=G(p.id),d=p.d;return`<div class="pad">${top('Change this goal',esc(g.t))}${chg(d,'d.',g)}<div class="end"><button class="btn" data-a="change|${g.id}" ${okChg(d)?'':'disabled'}>Save the change</button></div></div>`},
growth(p){const g=W(p.id);if(!g)return X.gone();const hs=S.habits.filter(h=>h.a===g.a&&!h.off);return`<div class="pad">${top('Pursuing '+esc(g.t.toLowerCase()),'','back')}${g.a?`<div>${tag(g.a)}</div>`:''}
  ${g.ask&&!p.d.edit?`<div class="pan"><div class="row"><span class="s">Your question</span><button class="lnk" data-a="edit" style="margin:-8px 0">Edit</button></div><p class="serif" style="font-size:20px;line-height:1.38">${esc(g.ask)}</p></div>`:g.want&&!p.d.edit?`<div class="pan stk" style="gap:4px"><span class="s">What you want to be different by December</span><p class="serif" style="font-size:20px;line-height:1.38">${esc(g.want)}</p></div>`:`<label><h2>Your question</h2>${area('growth.ask.'+g.id,g.ask,'What will you ask yourself about '+g.t.toLowerCase()+'?',3)}</label>`}
  <div class="stk"><h2>Add a note</h2>${area('d.note',p.d.note,'One honest moment, good or bad')}<button class="btn o" data-a="gnote|${g.id}" ${p.d.note?.trim()?'':'disabled'}>Save note</button></div>
  ${g.q.map(q=>`<div class="pan stk" style="gap:6px"><b style="font-weight:650">${esc(q.n)}</b>${[['Where you grew',q.a],['Where you fell short',q.b],['What you\u2019re working on',q.w]].filter(x=>x[1]).map(x=>`<div><span class="s">${x[0]}</span><div>${esc(x[1])}</div></div>`).join('')}</div>`).join('')}
  <div><h2>Your notes</h2><div class="hr">${g.notes.map(n=>note(wd(n.d),n.t)).join('')||'<p class="s" style="padding:10px 0">Nothing yet.</p>'}</div></div>
  ${hs.length?`<div><h2>What you\u2019ve been doing</h2><div class="hr">${hs.map(h=>`<button class="row" data-a="open|habit|${h.id}" style="width:100%;min-height:48px">${esc(h.n)}${chev}</button>`).join('')}</div></div>`:''}
  <p class="s">You\u2019ll look back on this ${f(qNow())}.</p><button class="txt" data-a="delpursuit|${g.id}">${p.d.sure?'Tap again to delete it for good':'Delete this pursuit'}</button></div>`},
habit(p){const h=Hb(p.id);if(!h)return X.gone();const g=ar(h.a)?.g||'H',m=mon(S.today),first=mon([iso(new Date(h.c||Date.now())),...Object.keys(S.log[h.id]||{})].sort()[0]),ws=[...Array(6)].map((_,i)=>plus(m,-35+7*i)).filter(x=>x>=first);
  const n=x=>h.k==='number'?wk(h,x).reduce((t,d)=>t+(+S.log[h.id][d].n||0),0):wk(h,x).length,mx=Math.max(7,...ws.map(n));
  const es=Object.keys(S.log[h.id]||{}).filter(d=>h.k==='check'?false:1).sort().reverse().filter(d=>{const e=S.log[h.id][d];return e.p||e.t||e.n}).slice(0,p.d.all?999:8),t=(S.log[h.id]||{})[S.today];
  return`<div class="pad">${top(esc(h.n),'','back')}<div>${tag(h.a)}</div>
  ${run(h)?`<div class="pan row"><h2>Streak</h2><b style="font-weight:650">${run(h)}</b></div>`:''}
  <div class="pan"><span class="s">${h.k==='number'?'Total':h.u==='nights'?'Nights':'Days'} each week</span><div class="bars">${ws.map(x=>`<div>${n(x)}<i style="height:${n(x)/mx*78}px;background:var(--${g})"></i><small>${x===m?'Now':f(x,{month:'short',day:'numeric'})}</small></div>`).join('')}</div></div>
  <button class="btn ${h.k==='check'&&t?'o':''}" data-a="${h.k==='check'?'tick|'+h.id:'open|entry|'+h.id}">${h.k==='check'?(t?'Undo today':'Mark today'):t&&(t.p||t.t||t.n)?'Edit today\u2019s entry':'Write today\u2019s entry'}</button>
  ${h.k==='check'?'':`<div class="hr">${es.map(d=>{const e=S.log[h.id][d];return`<button data-a="open|entry|${h.id}|${d}" style="display:block;width:100%;padding:12px 0"><span class="row" style="align-items:baseline"><b style="font-weight:650">${esc(e.p||(e.n?e.n+' '+(h.u==='days'?'':h.u):''))||(e.t?'':'Marked')}</b><span class="s">${d===S.today?'Today':f(d,{weekday:'short',month:'short',day:'numeric'})}</span></span>${e.t?`<span>${esc(e.t)}</span>`:''}</button>`}).join('')||'<p class="s">What you write shows up here.</p>'}</div>`}
  <button class="btn o" data-a="open|entry|${h.id}|${plus(S.today,-1)}">Fill in another day</button>
  <div class="row"><h2>Weekly aim</h2><div class="step"><button data-a="aim|${h.id}|-1" aria-label="Lower aim">\u2212</button><b style="width:58px;font-size:${h.aim?21:16}px">${h.aim||'None'}</b><button data-a="aim|${h.id}|1" aria-label="Raise aim">+</button></div></div>
  <button class="btn o" data-a="open|edithabit|${h.id}">Edit this habit</button>
  <div class="stk"><h2>Streak counter</h2>${seg('habit.s.'+h.id,['Off','On'],h.s?1:0)}</div>
  <button class="txt" data-a="drop|${h.id}">${p.d.sure?'Tap again to remove it':'Remove this habit'}</button></div>`},
edithabit(p){const h=Hb(p.id),d=p.d;if(!h)return X.gone();return`<div class="pad">${top('Edit this habit','','back')}
  <label><h2>What is it?</h2>${text('d.n',d.n,'Prayer')}</label>
  <label><h2>Which area?</h2>${pick('d.a',d.a)}</label>
  <div class="stk"><h2>What do you save?</h2>${chips('d.k',['Just a check','A note','A passage','A number'],d.k)}</div>
  ${d.k===3?`<label><h2>Counted in</h2>${text('d.u',d.u,'miles, pages, minutes')}</label>`:''}
  <div class="row"><h2>Weekly aim</h2><div class="step"><button data-a="inc|d.aim|-1" aria-label="Lower aim">\u2212</button><b style="width:58px;font-size:${d.aim?21:16}px">${d.aim||'None'}</b><button data-a="inc|d.aim|1" aria-label="Raise aim">+</button></div></div>
  <p class="s">Everything you\u2019ve already marked or written stays.</p>
  <div class="end"><button class="btn" data-a="savehabit|${h.id}" ${d.n.trim()?'':'disabled'}>Save</button></div></div>`},
entry(p){const h=Hb(p.id),d=p.d;return`<div class="pad">${top(esc(h.n))}
  <label><h2>Day</h2><input type="date" data-m="d.day" value="${d.day}" max="${S.today}"></label>
  ${h.k==='passage'?`<label><h2>What did you read?</h2>${text('d.p',d.p,'Romans 6')}</label>`:''}
  ${h.k==='number'?`<label><h2>How much?${h.u&&h.u!=='days'?' ('+esc(h.u)+')':''}</h2><input type="number" inputmode="decimal" data-m="d.n" value="${esc(d.n)}"></label>`:''}
  ${h.k==='check'?'<p>This marks the day as done.</p>':`<label><h2>${h.k==='passage'?'What stood out?':h.k==='note'?'What is it today?':'Anything to add?'}</h2>${area('d.t',d.t,'One line is plenty. '+MIC,4)}</label>`}
  <div class="end"><button class="btn" data-a="entry|${h.id}">Save</button>${(S.log[h.id]||{})[d.day]?`<button class="txt" data-a="unentry|${h.id}">Clear this day</button>`:''}</div></div>`},
add(p){const d=p.d,w=p.walk,a=ar(d.a);return`<div class="pad">${w?`<div class="row"><span class="s">Area ${p.i+1} of ${w.length}</span><button class="lnk" data-a="skip">Skip</button></div>${readPassage(1)}<div class="row"><h1>${esc(a.n)}</h1><span class="s">${cur()[a.id]!=null?'You\u2019re at '+cur()[a.id]:''}</span></div>`:top('Which is it?',d.from||'')}
  <div class="stk">${optB('d.kind',0,d.kind,'Something I\u2019ll finish','Done or not. This quarter or all year.')}${optB('d.kind',1,d.kind,'Something I\u2019m pursuing','No finish line. You look back on it.')}${optB('d.kind',2,d.kind,'Something I do regularly','Devotions, prayer, gratitude, or your own')}</div>
  ${d.kind==null?'':`<label><h2>${['What will you go after?','What will you pursue?','What is it?'][d.kind]}</h2>${text('d.t',d.t,['Read twelve books','Patience','Prayer'][d.kind])}${d.kind===0?'<span class="s">Could somebody else tell whether you did it? Aim high, but keep it mostly in your hands.</span>':''}</label>${d.kind===1?'':`<details ${p.ideas?'open':''}><summary data-a="ideas">Ideas for ${esc(ar(d.a).n)}</summary><div class="chips">${(d.kind===2?F(d.a).habits:F(d.a).goals).map((t,i)=>`<button data-a="idea|${i}">${t}</button>`).join('')}</div></details>`}`}
  ${d.kind===0?`${seg('d.term',['This quarter','All year'],d.term)}<label><h2>Next step</h2>${text('d.next',d.next,'Optional')}</label><label><h2>How does this come from your verse?</h2>${area('d.why',d.why,'Optional. It stays with the goal.')}${w?'':readPassage()}</label>`:''}
  ${d.kind===1?`<label><h2>What do you want to be different by December?</h2>${area('d.want',d.want,MIC)}</label>`:''}
  ${d.kind===2?`<div class="stk"><h2>What do you save?</h2>${chips('d.k',['Just a check','A note','A passage','A number'],d.k)}</div>${d.k===3?`<label><h2>Counted in</h2>${text('d.u',d.u,'miles, pages, minutes')}</label>`:''}<div class="row"><h2>Weekly aim</h2><div class="step"><button data-a="inc|d.aim|-1" aria-label="Lower aim">\u2212</button><b style="width:58px;font-size:${d.aim?21:16}px">${d.aim||'None'}</b><button data-a="inc|d.aim|1" aria-label="Raise aim">+</button></div></div><div class="stk"><h2>Streak counter</h2>${seg('d.s',['Off','On'],d.s||0)}</div>`:''}
  ${d.kind!=null&&!w?`<label><h2>Which area?</h2>${d.kind===1?pick('d.pa',d.pa,true):pick('d.a',d.a)}</label>`:''}
  <div class="end"><button class="btn" data-a="add" ${d.kind!=null&&d.t?.trim()?'':'disabled'}>${w&&p.i<w.length-1?'Save and go to '+esc(ar(w[p.i+1]).n):'Save'}</button>${w?'<button class="txt" data-a="skip">Nothing right now</button>':''}</div></div>`},
settings(p) { const last = U.meta.lastBackup; return `<div class="pad">${top('Settings')}
  ${syncPanel(p.d)}
  <div class="stk"><h2>Appearance</h2><div class="seg" role="group">${[['follow', 'Follow phone'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => `<button data-a="theme|${v}" aria-pressed="${window.keelTheme.read() === v}">${t}</button>`).join('')}</div></div>
  <button class="btn o" data-a="open|areas">Rename the areas</button>
  <button class="btn o" data-a="setup">Go through setup again</button>
  <div class="pan stk"><h2>Backup</h2><p style="font-size:16px">${syncOn() ? 'A backup file is a second copy you keep yourself, in Files or OneDrive.' : 'Your year is kept only on this phone for now. Save a backup to Files or OneDrive now and then.'}</p><span class="s">${last ? 'Last backup ' + f(last) : 'No backup saved yet.'}</span></div>
  <button class="btn o" data-a="export">Save a backup</button>
  <label class="btn o">Import a file<input type="file" accept=".json,application/json" data-file></label></div>` },
syncsetup(p) { const d = p.d; d.owner ??= owner(); d.repo ??= 'keel-data'; d.token ??= ''; return `<div class="pad">${top('Sync with GitHub', 'Your year goes to your own private repo.', 'back')}
  <label><h2>GitHub username</h2><input type="text" data-m="d.owner" value="${esc(d.owner)}" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
  <label><h2>Private data repo</h2><input type="text" data-m="d.repo" value="${esc(d.repo)}" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
  <label><h2>Token</h2><input type="password" data-m="d.token" value="${esc(d.token)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"><span class="s">It stays on this phone.</span></label>
  ${d.msg ? `<p class="err" role="alert">${esc(d.msg)}</p>` : ''}
  <div class="end"><button class="btn" data-a="syncon" ${d.busy ? 'disabled' : ''}>${d.busy ? 'Checking…' : 'Turn on sync'}</button></div></div>` },
imp(p) { const x = p.d.x, part = (h, o) => Object.keys(o).length ? `<div class="pan"><b style="font-weight:650">${h}</b>${Object.entries(o).map(([k, n]) => `<div class="row" style="min-height:32px"><span>${k}</span><b>${n}</b></div>`).join('')}</div>` : '';
  return `<div class="pad">${top('Import this file?', esc(p.d.name))}${x.ops.length ? part('Will add', x.add) + part('Will replace what’s here', x.replace) + part('Will delete', x.remove) + '<p class="s">Anything the file doesn’t mention stays as it is.</p>' : '<p>Everything in this file is already here.</p>'}
  <div class="end"><button class="btn" data-a="doimport" ${x.ops.length ? '' : 'disabled'}>Import</button><button class="txt" data-a="back">Cancel</button></div></div>` },
ten(p){const a=ar(p.id),d=p.d,n=d.a.filter(Boolean).length,q=F(p.id).q;return`<div class="pad">${top(esc(a.n),F(p.id).about===a.n?'':F(p.id).about)}<p>How true is each one? 1 is least true, 5 is most true. There are no wrong answers.</p>
  ${q.map((t,i)=>`<div class="stk" style="gap:10px"><b style="font-weight:600;line-height:1.3">${t}</b><div class="seg" role="group" aria-label="${t}">${[1,2,3,4,5].map(v=>`<button data-a="ans|${i}|${v}" aria-pressed="${d.a[i]===v}">${v}</button>`).join('')}</div></div>`).join('')}
  <div class="end"><button class="btn" data-a="tensave" ${n===10?'':'disabled'}>${n===10?`Set ${esc(a.n)} to ${tenScore(d.a)}`:`${n} of 10 answered`}</button></div></div>`},
areas(){return`<div class="pad">${top('Name your areas','Short names fit the wheel best.','back')}${Object.keys(GR).map(g=>`<div class="stk"><span class="gh" style="background:var(--${g})">${GR[g]}</span>${S.areas.filter(a=>a.g===g).map(a=>`<input type="text" maxlength="12" data-m="area.${a.id}" value="${esc(a.n)}" aria-label="${GR[g]} area, now ${esc(a.n)}">`).join('')}</div>`).join('')}</div>`},
gone(){return`<div class="pad">${top('That\u2019s gone','','back')}<p>It was removed.</p></div>`},
};
// Three weeks later unless a date is picked, never past the end of the year.
const moved=g=>{const n=plus(g.due,21);return n>YEAR_END?YEAR_END:n};
export function chg(d,m,g,skip){return`<div class="stk">${optB(m+'c',0,d.c,'Make it smaller','Same date, less of it')}${d.c===0?text(m+'t',d.t??g.t):''}${optB(m+'c',1,d.c,'Move the date','Now due '+f(g.due))}${d.c===1?`<input type="date" data-m="${m}due" value="${d.due||moved(g)}" min="${S.today}" max="${YEAR_END}" aria-label="New date">`:''}${optB(m+'c',2,d.c,'Replace it','Trade it for something better')}${d.c===2?text(m+'t',d.t,'The new goal'):''}${optB(m+'c',3,d.c,'Stop','It gets filed, not deleted')}${skip?optB(m+'c',4,d.c,'Decide next week','Leave it alone for now'):''}</div>${d.c<4?`<label><h2>What do you know now that you didn\u2019t then?</h2>${area(m+'w',d.w,MIC)}</label>`:''}<p class="s">What you first wrote stays on the goal.</p>`}
export const okChg=d=>d&&d.c!=null&&(d.c!==2||d.t?.trim());
export function doChg(g,d){if(!d||d.c==null||d.c===4)return;const w=d.w?.trim()?' '+d.w.trim():'',log=t=>g.h.unshift({d:S.today,t:t+w,c:u.stamp()});
  if(d.c===0&&d.t&&d.t!==g.t){log(`Was \u201c${g.t}.\u201d`);g.t=d.t.trim()}
  if(d.c===1){const n=d.due&&d.due<YEAR_END?d.due:d.due?YEAR_END:moved(g);log(`Moved from ${f(g.due)} to ${f(n)}.`);g.due=n}
  if(d.c===2){log(`Replaced \u201c${g.t}.\u201d`);g.t=d.t.trim();g.next=''}
  if(d.c===3){log('Stopped.');g.end='stop';g.endD=S.today}
  if(d.c<3)g.st=0}
