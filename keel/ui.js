// Helpers and the pieces screens are built from, including the wheel.
import { S } from './state.js';
import { D, f, mon, plus, qTarget, streak } from './dates.js';
import { F } from './content.js';
export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
export const GR = { H: 'Health', W: 'Work', R: 'Relationships' };
export const ST = ['On track', 'At risk', 'Off track'];

/* the passage: **stars** are never used; *one star* each side marks the italic words */
const words = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
export const verse = (size, show = 'all') => `<p class="serif vs" style="font-size:${size}px">${S.plan.verses.filter(v => show === 'all' || v[0] == show).map(v => `<sup>${esc(v[0])}</sup>${words(v[1])}`).join(' ')}</p>`;
export const shown = () => { const s = S.pref.show || 'all'; return S.plan.verses.some(v => v[0] == s) ? s : 'all' };
export const refOf = show => esc(show === 'all' ? S.plan.ref : S.plan.ref.replace(/:.*$/, ':' + show));

/* history lines made in one go still sort in the order they were written */
let last = 0; export const stamp = () => last = Math.max(Date.now(), last + 1);

/* lookups */
export const ar = id => S.areas.find(a => a.id === id), G = id => S.goals.find(g => g.id === id), W = id => S.growth.find(g => g.id === id), Hb = id => S.habits.find(h => h.id === id);
export const live = () => S.goals.filter(g => !g.end), qNow = () => qTarget(S.today, S.quarters), isQ = g => g.due <= qNow();
const RANK = { setup: 0, weekly: 1, quarterly: 2, manual: 3 };
export const cur = () => { const out = {}, best = {}; for (const [k, n] of Object.entries(S.sc)) { const [d, src, a] = k.split('|'), at = d + RANK[src]; if (!best[a] || at >= best[a]) { best[a] = at; out[a] = n } } return out };
export const jan = () => { const out = {}; for (const [k, n] of Object.entries(S.sc)) { const [, src, a] = k.split('|'); if (src === 'setup') out[a] = n } return out };
// A score set again the same day replaces the earlier one, whichever screen set it.
export const setScore = (a, n, src = 'manual') => { for (const o of ['weekly', 'quarterly', 'manual']) delete S.sc[`${S.today}|${o}|${a}`]; S.sc[`${S.today}|${src}|${a}`] = n };
export const low = id => { const a = S.qa?.[id]?.a; if (!a) return null; const m = Math.min(...a); return m < 4 ? F(id).q[a.indexOf(m)] : null };
export const wk = (h, m) => Object.keys(S.log[h.id] || {}).filter(d => d >= m && d < plus(m, 7)).sort();
export function tally(h, m = mon(S.today)) { const d = wk(h, m), unit = esc(h.u || '');
  if (h.k === 'number') { const t = d.reduce((n, x) => n + (+S.log[h.id][x].n || 0), 0); return (h.aim ? `${t} of ${h.aim}` : t) + (unit && unit !== 'days' ? ' ' + unit : '') }
  const u = n => n === 1 ? unit.replace(/s$/, '') : unit; return h.aim ? (d.length > h.aim ? `${d.length} ${unit}, aim ${h.aim}` : `${d.length} of ${h.aim} ${unit}`) : `${d.length} ${u(d.length)}` }
// Nothing at all is shown when there's no streak.
export const run = h => { if (!h.s) return ''; const x = streak(h, S.log[h.id], S.today); return x.n ? `${x.n} ${x.unit} in a row` : '' };
export const I={gear:'<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',x:'<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',back:'<svg width="24" height="24" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
 today:'<svg width="26" height="26" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.5 2.5 4.6-5.2"/></svg>',goals:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/></svg>',wheel:'<svg width="26" height="26" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.5M12 12l7.4 4.2M12 12l-7.4 4.2"/></svg>'};
export const chev='<svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="var(--bd)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M2 2l6 6-6 6"/></svg>';
export const tag=id=>{const a=ar(id);return a?`<span class="tag ${a.g}"><i></i>${esc(a.n)}</span>`:''};
export const status=i=>`<span class="st"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${['M3.5 9.5l4 4 7-8.5','M4 9h10','M4.5 4.5l9 9M13.5 4.5l-9 9'][i]}"/></svg>${ST[i]}</span>`;
export const seg=(m,o,v)=>`<div class="seg" role="group">${o.map((t,i)=>`<button data-a="set|${m}|${i}" aria-pressed="${v===i}">${t}</button>`).join('')}</div>`;
export const chips=(m,o,v)=>`<div class="chips" role="group">${o.map((t,i)=>`<button data-a="set|${m}|${i}" aria-pressed="${v===i}">${t}</button>`).join('')}</div>`;
export const area=(m,v,ph='',r=0)=>`<textarea data-m="${m}" ${r?`rows="${r}"`:''} placeholder="${esc(ph)}">${esc(v)}</textarea>`;
export const text=(m,v,ph='')=>`<input type="text" data-m="${m}" value="${esc(v)}" placeholder="${esc(ph)}">`;
export const pick=(m,v,none)=>`<select data-m="${m}">${none?`<option value="">No area</option>`:''}${Object.keys(GR).map(g=>`<optgroup label="${GR[g]}">${S.areas.filter(a=>a.g===g).map(a=>`<option value="${a.id}" ${a.id===v?'selected':''}>${esc(a.n)}</option>`).join('')}</optgroup>`).join('')}</select>`;
export const top=(t,sub,ic='x')=>ic==='back'?`<div class="stk" style="gap:2px"><button class="ic" data-a="back" aria-label="Back" style="margin-left:-12px">${I.back}</button><h1>${t}</h1>${sub?`<div class="s">${sub}</div>`:''}</div>`:`<div class="row" style="align-items:flex-start"><div><h1>${t}</h1>${sub?`<div class="s">${sub}</div>`:''}</div><button class="ic" data-a="back" aria-label="Close" style="margin:-4px -10px 0 0">${I.x}</button></div>`;
export const MIC='Type it, or use the mic on your keyboard';
export const waves=`<svg class="wv" viewBox="0 0 430 84" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--sky1)" d="M0 34C52 8 118 2 186 22S330 58 430 14V84H0Z"/><path fill="var(--sky2)" d="M0 52C74 28 132 26 204 42S352 70 430 38V84H0Z"/><path fill="var(--sky3)" d="M0 66C60 52 138 44 216 58S366 80 430 58V84H0Z"/><path fill="var(--page)" d="M0 78C82 66 150 62 232 72S378 84 430 74V84H0Z"/></svg>`;
export const und=()=>`<svg class="und" aria-hidden="true" width="100%" height="14" viewBox="0 0 200 14" preserveAspectRatio="none" style="display:block;margin-top:2px"><path pathLength="1" d="M3 9C48 3 120 2 197 6" fill="none" stroke="#f7c340" stroke-width="4" stroke-linecap="round"/></svg>`;

/* ---------- wheel ---------- */
const P=(r,a)=>{a*=Math.PI/180;return(r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2)};
export const sect=(r0,r1,a,b)=>`M${P(r0,a)}L${P(r1,a)}A${r1} ${r1} 0 0 1 ${P(r1,b)}L${P(r0,b)}A${r0} ${r0} 0 0 0 ${P(r0,a)}Z`;
const arc=(r,a,b)=>`M${P(r,a)}A${r} ${r} 0 0 1 ${P(r,b)}`;
const R0=20,PER=10,rOf=n=>R0+PER*n;
export function wheel(now,then,sel,tap=true){
  const n=S.areas.length,w=360/n;
  return`<svg class="wh" viewBox="-186 -176 372 352" ${tap?'':`role="img" aria-label="Wheel of life. ${S.areas.map(a=>esc(a.n)+' '+(now[a.id]??'not scored')).join(', ')}"`}>${S.areas.map((x,i)=>{
    const first=!i||S.areas[i-1].g!==x.g,last=i===n-1||S.areas[i+1].g!==x.g,a=-45+w*i+(first?2.6:.9),b=-45+w*(i+1)-(last?2.6:.9),m=(a+b)/2,s=now[x.id],r=rOf(s??0),L=rOf(10)+36,lx=L*Math.cos(m*Math.PI/180),ly=(L-4)*Math.sin(m*Math.PI/180);
    return`<g ${tap?`data-a="area|${x.id}" role="button" tabindex="0" aria-label="${esc(x.n)}, ${s==null?'not scored':s+' out of 10'}"`:''}><path d="${sect(R0,rOf(10),a,b)}" fill="var(--${x.g}t)"/><path class="fl" data-w="${x.id}|${s}|${a}|${b}" d="${sect(R0,r,a,b)}" fill="var(--${x.g})"/><path class="ed" d="${arc(r,a,b)}" fill="none" stroke="${s==null?'none':'var(--ink)'}" stroke-width="2.6"/>${then&&then[x.id]!=null&&s!=null&&then[x.id]!==s?`<path d="${arc(rOf(then[x.id]),a,b)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 4"/>`:''}<path class="rim" d="${sect(R0,rOf(10),a,b)}" fill="transparent" stroke="${sel===x.id?'var(--ink)':'none'}" stroke-width="3" stroke-linejoin="round"/><rect x="${lx-36}" y="${ly-22}" width="72" height="44" fill="transparent"/><text x="${lx.toFixed(0)}" y="${(ly-3).toFixed(0)}" text-anchor="middle" font-size="21" font-weight="700">${s??'–'}</text><text x="${lx.toFixed(0)}" y="${(ly+15).toFixed(0)}" text-anchor="middle" font-size="16" font-weight="600">${esc(x.n)}</text></g>`}).join('')}</svg>`;
}
export const key=`<div class="row s" style="justify-content:center;gap:8px"><svg width="30" height="4" aria-hidden="true"><path d="M1 2H29" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 4"/></svg>Where you were in January</div>`;
const seen={};
export function grow(){ // slide a slice to its new score
  document.querySelectorAll('.fl').forEach(p=>{const[id,s,a,b]=p.dataset.w.split('|'),to=rOf(+s),from=seen[id]??to,e=p.nextElementSibling;seen[id]=to;
    if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const t0=performance.now(),go=t=>{const k=Math.min(1,(t-t0)/420),r=from+(to-from)*(1-(1-k)**3);p.setAttribute('d',sect(R0,r,+a,+b));e.setAttribute('d',arc(r,+a,+b));if(k<1&&p.isConnected)requestAnimationFrame(go)};go(t0)});
}

