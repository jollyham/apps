import { fromRecords, toFlat, stamp } from './records.js';
import * as store from './store.js';
import { today } from './dates.js';

export let S, recs = {};
export const U = { tab: 'today', stack: [], sel: 'family', meta: {} };
let onFail = () => {};
export const failed = fn => { onFail = fn };
const rebuild = () => { S = fromRecords(recs); S.today = today(); S.weeks = {}; S.quarters = {}; latestAnswers() };
export const latestAnswers = () => { S.qa = {}; for (const k of Object.keys(S.assess).sort()) { const [a, d] = k.split('|'); S.qa[a] = { d, a: S.assess[k] } } };
export async function init() { recs = (await store.load('records')) || {}; U.meta = (await store.load('meta')) || {}; rebuild() }
export function save() { if (stamp(recs, toFlat(S))) store.put('records', recs).catch(onFail) }
export function reload() { store.put('records', recs).catch(onFail); rebuild() }
export function saveMeta() { store.put('meta', U.meta).catch(onFail) }
