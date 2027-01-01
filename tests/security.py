#!/usr/bin/env python3
"""Security regression tests. Made-up data only.  Run:  python3 tests/security.py"""
import base64, hashlib, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
JSC = shutil.which('jsc') or '/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc'
failed = []

def check(name, ok):
    print(('ok   ' if ok else 'FAIL ') + name)
    if not ok: failed.append(name)

def read(rel): return (ROOT / rel).read_text()

def run_js(rel, asserts):
    """Run the file's safety block, then the assertions, in JavaScriptCore."""
    block = re.search(r'/\* safety:start \*/(.*?)/\* safety:end \*/', read(rel), re.S)
    if not block: return check(rel + ': has a safety block', False)
    js = block.group(1) + "\nconst t=(n,ok)=>print((ok?'1 ':'0 ')+n);\n" + asserts
    with tempfile.NamedTemporaryFile('w', suffix='.js') as f:
        f.write(js); f.flush()
        p = subprocess.run([JSC, f.name], capture_output=True, text=True)
    check(rel + ': safety tests ran', p.returncode == 0 and p.stdout.strip() != '')
    for line in p.stdout.splitlines(): check(rel + ': ' + line[2:], line[0] == '1')

def csp(rel):
    m = re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', read(rel))
    return m.group(1) if m else ''

def hash_matches(rel):
    s = read(rel)
    body = re.findall(r'<script>(.*?)</script>', s, re.S)
    want = "'sha256-%s'" % base64.b64encode(hashlib.sha256(body[0].encode()).digest()).decode()
    check(rel + ': policy hash matches the script (if not, the app will not start)', len(body) == 1 and want in csp(rel))
    check(rel + ': no inline event handlers', not re.search(r'<[a-z][^<>]*\son[a-z]+="', s.split('<script>')[0]))

BAD = """const X='<img src=x onerror=alert(1)>';"""
run_js('f150/index.html', BAD + """
const good={fuel:[{id:'a',date:'2026-01-02',odometer:10,gallons:1.5,price:null,total:4}],service:[{id:'s',date:'2026-01-02',partsCost:1,laborCost:null}],vehicle:{name:'T',purchaseDate:'',purchasePrice:null}};
t('good data is untouched', cleanDoc(good)===good);
const d=cleanDoc({fuel:[{id:'a',date:X,odometer:X,gallons:X,price:X,total:X},null,{id:'b',odometer:'12'}],service:[{id:'s',date:'2026-01-02',partsCost:X,laborCost:X}],vehicle:{purchaseDate:X,purchasePrice:X}});
t('markup is removed', !JSON.stringify(d).includes('<'));
t('numeric text becomes a number', d.fuel[1].odometer===12);
t('a record with no date keeps a usable one', d.fuel[1].date==='2000-01-01');
t('wrong shapes do not throw', cleanDoc(null)===null && cleanDoc({fuel:5}).fuel.length===0);
""")
run_js('lift/index.html', BAD + """
const good={sessions:{x:{id:'2026-01-02_legs',date:'2026-01-02',day:'legs',notes:'',ex:[{n:'Squat',sets:[{w:'45'}]}]}},gear:{bars:[{id:'oly',name:'Bar',w:45}],gear:{},updatedAt:1}};
t('good data is untouched', cleanDoc(good).sessions===good.sessions && cleanDoc(good).gear===good.gear);
const s=cleanDoc({sessions:{x:{id:'x',day:5,ex:[null,{n:7}]},y:null}}).sessions;
t('a broken session is repaired', s.x.date==='2000-01-01' && s.x.day==='legs' && s.x.ex.length===1 && Array.isArray(s.x.ex[0].sets));
t('an empty entry is dropped', !('y' in s));
t('broken bar settings are dropped', !('gear' in cleanDoc({gear:{bars:5}})));
""")

for app in ('f150', 'lift'):
    page, sw = read(app + '/index.html'), read(app + '/sw.js')
    hash_matches(app + '/index.html')
    check(app + ': frame check', 'window.top !== window.self' in page)
    check(app + ': every sync checks the repo is private', re.search(r'await this\.test\(this\.cfg\)', page) and 'private !== true' in page.replace('private!==true', 'private !== true'))
    check(app + ': service worker ignores other sites', 'url.origin !== location.origin' in sw)

sys.exit(1 if failed else 0)
