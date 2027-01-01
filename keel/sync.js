// Sync with a private GitHub data repo, the way Glovebox and Chalk do it.
// Read data.json, merge record by record, write it back; if another device saved first, merge again.
import { readBackup, backup } from './records.js';

const b64e = str => { const b = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) };
const b64d = x => new TextDecoder().decode(Uint8Array.from(atob(String(x).replace(/\s/g, '')), c => c.charCodeAt(0)));
const base = c => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`;
const headers = (c, more) => ({ Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...more });

async function problem(res) {
  if (res.status === 401) return new Error('GitHub rejected the token. It may have expired.');
  if (res.status === 403) return new Error('GitHub refused. Check that the token has Contents: Read and write.');
  if (res.status === 404) return new Error('Can’t see that repo. Check its name and that the token includes it.');
  return new Error('GitHub error ' + res.status + '. It will try again.');
}

export async function check(c, net = fetch) {
  const res = await net(base(c), { headers: headers(c), cache: 'no-store' });
  if (!res.ok) throw await problem(res);
  const r = await res.json();
  if (r.private !== true) throw new Error('That repo is public. Use a private repo so your year stays private.');
  if (r.permissions && !r.permissions.push) throw new Error('The token can read this repo but not write to it. Give it Contents: Read and write.');
}

// get() returns the live local records; take(remote) folds newer remote records into them.
export async function syncOnce(c, get, take, net = fetch) {
  await check(c, net); // stop at once if the repo has since been made public
  const url = base(c) + '/contents/data.json';
  for (let i = 0; i < 5; i++) {
    const res = await net(url + '?t=' + Date.now(), { headers: headers(c), cache: 'no-store' });
    let remote = {}, sha;
    if (res.ok) {
      const j = await res.json(); sha = j.sha;
      // Files over 1 MB come back without their contents; ask for the raw text.
      let text = j.content ? b64d(j.content) : '';
      if (!text && j.size) { const raw = await net(url, { headers: headers(c, { Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' }); if (!raw.ok) throw await problem(raw); text = await raw.text() }
      if (text.trim()) remote = readBackup(text);
    } else if (res.status !== 404) throw await problem(res);
    take(remote);
    const mine = get();
    if (!Object.keys(mine).length || Object.keys(mine).every(k => same(mine[k], remote[k]))) return;
    const put = await net(url, { method: 'PUT', headers: headers(c, { 'Content-Type': 'application/json' }), body: JSON.stringify({ message: 'Keel sync', content: b64e(backup(mine)), ...(sha ? { sha } : {}) }) });
    if (put.ok) return;
    if (put.status !== 409 && put.status !== 422) throw await problem(put);
  }
  throw new Error('Another device kept changing the data. It will try again.');
}
const same = (a, b) => !!a && !!b && a.u === b.u && JSON.stringify(a) === JSON.stringify(b);
