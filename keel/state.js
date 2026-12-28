import { fromRecords, toFlat, stamp, merge } from './records.js';
import { check, syncOnce } from './sync.js';
import * as store from './store.js';
import { today } from './dates.js';

export let S, recs = {};
export const U = { tab: 'today', stack: [], sel: 'family', meta: {} };
let onFail = () => {};
export const failed = fn => { onFail = fn };
const rebuild = () => { S = fromRecords(recs); S.today = today(); S.weeks = {}; S.quarters = {}; latestAnswers() };
export const latestAnswers = () => { S.qa = {}; for (const k of Object.keys(S.assess).sort()) { const [a, d] = k.split('|'); S.qa[a] = { d, a: S.assess[k] } } };
export async function init() { recs = (await store.load('records')) || {}; U.meta = (await store.load('meta')) || {}; rebuild() }
export function save() { if (stamp(recs, toFlat(S))) { store.put('records', recs).catch(onFail); schedule() } }
export function reload() { store.put('records', recs).catch(onFail); rebuild(); schedule() }
export function saveMeta() { store.put('meta', U.meta).catch(onFail) }

/* sync. The token is kept on this device and is never part of the data or a backup. */
const KEY = 'keel.sync.v1';
export const Sync = { cfg: null, state: 'idle', msg: '', timer: 0, running: false, again: false, wait: 0 };
try { Sync.cfg = JSON.parse(localStorage.getItem(KEY)) } catch (e) {}
export const syncOn = () => !!(Sync.cfg?.token && Sync.cfg.owner && Sync.cfg.repo);
const keep = () => { if (Sync.cfg) localStorage.setItem(KEY, JSON.stringify(Sync.cfg)); else localStorage.removeItem(KEY) };
let changed = () => {};
export const onSync = fn => { changed = fn };
export function schedule(ms = 1500) { if (!syncOn()) return; clearTimeout(Sync.timer); Sync.timer = setTimeout(run, ms) }
export async function run() {
  if (!syncOn()) return;
  if (Sync.running) { Sync.again = true; return }
  const cfg = Sync.cfg;
  if (!navigator.onLine) { Sync.state = 'offline'; Sync.msg = 'Offline. Changes sync when you’re back online.'; return changed(0) }
  Sync.running = true; Sync.state = 'syncing'; changed(0);
  let got = 0;
  try {
    await syncOnce(cfg, () => recs, remote => { if (Sync.cfg !== cfg) throw new Error('off'); const n = merge(recs, remote); if (n) { got += n; rebuild(); store.put('records', recs).catch(onFail) } });
    if (Sync.cfg === cfg) { cfg.lastSync = Date.now(); keep(); Sync.state = 'ok'; Sync.msg = ''; Sync.wait = 0 }
  } catch (e) {
    if (Sync.cfg === cfg) { Sync.state = 'error'; Sync.msg = e instanceof TypeError ? 'Couldn’t reach GitHub. It will try again.' : e.message;
      Sync.wait = Math.min((Sync.wait || 15000) * 2, 600000); schedule(Sync.wait) }
  } finally { Sync.running = false; if (Sync.again) { Sync.again = false; schedule(300) } changed(got) }
}
export async function connect(cfg) { await check(cfg); Sync.cfg = cfg; keep(); await run() }
export function disconnect() { clearTimeout(Sync.timer); Sync.cfg = null; keep(); Sync.state = 'idle'; Sync.msg = '' }
