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

/* when the check-ins are offered */
export const QUARTERS = ['2027-03-31', '2027-06-30', '2027-09-30', YEAR_END];
const FIRST_WEEK = mon(PLAN_START), LAST_WEEK = mon(YEAR_END);
const lastSeven = (t, e) => t >= plus(e, -6) && t <= e;
// A quarterly opens in its last seven days and then waits until it's done.
export const quarterDue = (t, done = {}) => QUARTERS.find(e => !done[e] && t >= plus(e, -6)) || null;
export const quarterFor = (t, done = {}) => quarterDue(t, done) || qEnd(t < PLAN_START ? PLAN_START : t > YEAR_END ? YEAR_END : t);
// Which week a weekly check-in belongs to. Monday can still finish the week before.
export const weekFor = (t, done = {}) => {
  const now = mon(t), prev = plus(now, -7);
  if (D(t).getDay() === 1 && prev >= FIRST_WEEK && prev <= LAST_WEEK && !done[prev]) return prev;
  return now < FIRST_WEEK ? FIRST_WEEK : now > LAST_WEEK ? LAST_WEEK : now;
};
// Offered Friday to Sunday, and on Monday for the week just past. Not during a quarterly's last seven days.
export const weekDue = (t, weeks = {}, quarters = {}) => {
  if (QUARTERS.some(e => !quarters[e] && lastSeven(t, e))) return null;
  const k = weekFor(t, weeks), day = D(t).getDay(), now = mon(t);
  if (weeks[k]) return null;
  if (day === 1 && k === plus(now, -7)) return k;
  return k === now && [5, 6, 0].includes(day) ? k : null;
};

/* streaks, only for habits that have the counter switched on */
// With a weekly aim: weeks in a row that reached it. Without: days in a row.
// Today, or this week, doesn't break a streak while there is still time.
export const streak = (h, log = {}, t) => {
  let n = 0;
  if (h.aim) {
    const got = m => [0, 1, 2, 3, 4, 5, 6].reduce((sum, i) => { const e = log[plus(m, i)]; return e ? sum + (h.k === 'number' ? +e.n || 0 : 1) : sum }, 0);
    let m = mon(t);
    if (got(m) < h.aim) m = plus(m, -7);
    for (; got(m) >= h.aim; m = plus(m, -7)) n++;
    return { n, unit: n === 1 ? 'week' : 'weeks' };
  }
  let d = log[t] ? t : plus(t, -1);
  for (; log[d]; d = plus(d, -1)) n++;
  return { n, unit: n === 1 ? 'day' : 'days' };
};
