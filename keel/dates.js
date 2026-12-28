// Local calendar dates as YYYY-MM-DD. Never use toISOString(): it shifts the day by timezone.
export const PLAN_START = '2027-01-01', YEAR_END = '2027-12-31';
export const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) };
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const today = (now = new Date()) => iso(now);
export const plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d) };
export const mon = s => plus(s, -((D(s).getDay() + 6) % 7));
export const days = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const qEnd = s => { const d = D(s); return iso(new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 0, 12)) };
// The quarter new goals belong to. Before January 1, 2027 that is the first quarter of 2027.
export const qTarget = (day, done = {}) => { const e = qEnd(day < PLAN_START ? PLAN_START : day), n = done[e] ? qEnd(plus(e, 1)) : e; return n > YEAR_END ? YEAR_END : n };
export const f = (s, o = { month: 'long', day: 'numeric' }, now = today()) => D(s).toLocaleDateString('en-US', s.slice(0, 4) === now.slice(0, 4) ? o : { ...o, year: 'numeric' });
export const wd = s => f(s, { weekday: 'long', month: 'long', day: 'numeric' });
