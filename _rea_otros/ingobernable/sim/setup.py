# Prepares ../client: extracts the JSON catalogs and maps engine method names to wasm table slots.
# Usage: python setup.py   (needs UnityPy; layout verified on build 1.3.8+e255fbd, IL2CPP metadata v108)
import json, os, struct, sys

C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client')
sys.path.insert(0, os.path.join(C, 'pylib'))
os.chdir(C)

# UnityWebData container
raw = open('Web.data', 'rb').read()
assert raw.startswith(b'UnityWebData1.0\0')
o, end = 20, struct.unpack_from('<I', raw, 16)[0]
while o < end:
    off, size, n = struct.unpack_from('<3I', raw, o)
    name = raw[o + 12:o + 12 + n].decode(); o += 12 + n
    dst = os.path.join('data', name)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, 'wb').write(raw[off:off + size])

# TextAsset catalogs
import UnityPy
os.makedirs('assets', exist_ok=True)
for obj in UnityPy.load('data/data.unity3d').objects:
    if obj.type.name == 'TextAsset':
        d = obj.read()
        txt = d.m_Script
        data = txt.encode('utf-8', 'surrogateescape') if isinstance(txt, str) else bytes(txt)
        open(os.path.join('assets', d.m_Name + '.txt'), 'wb').write(data)

# IL2CPP metadata (v108 layout)
b = open('data/Il2CppData/Metadata/global-metadata.dat', 'rb').read()
ver = struct.unpack_from('<I', b, 4)[0]
assert ver == 108, 'unsupported metadata version %d' % ver
h = [struct.unpack_from('<3I', b, 8 + 12 * i) for i in range(41)]
so = h[2][0]
def S(i): return b[so + i:b.index(b'\0', so + i)].decode('utf-8', 'replace')
def rec(k, i):
    o, s, c = h[k]; n = s // c; return b[o + i * n:o + i * n + n]
u16 = lambda r, o: struct.unpack_from('<H', r, o)[0]
u32 = lambda r, o: struct.unpack_from('<I', r, o)[0]
types = []
for i in range(h[19][2]):
    r = rec(19, i); types.append(dict(name=S(u32(r, 0)), ns=S(u32(r, 4)), byval=u16(r, 8), decl=u16(r, 10), m=[]))
for i in range(h[5][2]):
    r = rec(5, i); types[u16(r, 4)]['m'].append(dict(name=S(u32(r, 0)), ps=u32(r, 12), tok=u32(r, 18), pc=u16(r, 28)))
byval = {t['byval']: t for t in types}
def full(t):
    n = t['name']
    while t['decl'] in byval:
        t = byval[t['decl']]; n = t['name'] + '/' + n
    return n
def tn(i): return byval[i]['name'] if i in byval else '#%d' % i
images = {}
for i in range(h[21][2]):
    r = rec(21, i); images[S(u32(r, 0))] = (u16(r, 8), u32(r, 10))

# Wasm sections: signatures, function table and initial memory
W = open('Web.wasm', 'rb').read()
def leb(o):
    r = s = 0
    while True:
        x = W[o]; o += 1; r |= (x & 0x7f) << s; s += 7
        if x < 0x80: return r, o
def sleb(o):
    r = s = 0
    while True:
        x = W[o]; o += 1; r |= (x & 0x7f) << s; s += 7
        if x < 0x80: return (r - (1 << s) if x & 0x40 else r), o
def skipname(o):
    n, o = leb(o); return o + n
def lim(o):
    f, o = leb(o); _, o = leb(o)
    if f & 1: _, o = leb(o)
    return o
def expr(o):
    v, o = sleb(o + 1); assert W[o] == 0x0b; return v, o + 1
secs, o = {}, 8
while o < len(W):
    i = W[o]; n, o = leb(o + 1); secs.setdefault(i, o); o += n
n, o = leb(secs[1]); sigs = []
for _ in range(n):
    o += 1; k, o = leb(o); p = W[o:o + k]; o += k; k, o = leb(o); r = W[o:o + k]; o += k
    c = {0x7f: 'i', 0x7e: 'j', 0x7d: 'f', 0x7c: 'd', 0x7b: 'V'}
    sigs.append((''.join(c[x] for x in r) or 'v') + ''.join(c[x] for x in p))
n, o = leb(secs[2]); ft = []
for _ in range(n):
    o = skipname(skipname(o)); k = W[o]; o += 1
    if k == 0: t, o = leb(o); ft.append(t)
    elif k == 1: o = lim(o + 1)
    elif k == 2: o = lim(o)
    elif k == 3: o += 2
    elif k == 4: _, o = leb(o + 1)
n, o = leb(secs[3])
for _ in range(n): t, o = leb(o); ft.append(t)
n, o = leb(secs[9]); table = {}
for _ in range(n):
    f, o = leb(o); assert f == 0
    base, o = expr(o); k, o = leb(o)
    for j in range(k): table[base + j], o = leb(o)
n, o = leb(secs[11]); segs = []
for _ in range(n):
    f, o = leb(o); assert f == 0
    base, o = expr(o); k, o = leb(o); segs.append((base, W[o:o + k])); o += k
mem = bytearray(max(a + len(s) for a, s in segs) + 16)
for a, s in segs: mem[a:a + len(s)] = s

# Method pointers from each Il2CppCodeGenModule
out = {}
for img in ('Arg.Sim.dll', 'mscorlib.dll'):
    a = mem.find(img.encode() + b'\0'); pat = struct.pack('<I', a); p = mem.find(pat)
    while p >= 0:
        cnt, ptr = u32(mem, p + 4), u32(mem, p + 8)
        if 0 < cnt < 100000 and 0 < ptr < len(mem): break
        p = mem.find(pat, p + 1)
    st, n = images[img]
    for t in types[st:st + n]:
        cn = full(t)
        if img == 'mscorlib.dll' and not (t['ns'] == 'System' and cn in ('String', 'GC')): continue
        for m in t['m']:
            x = u32(mem, ptr + 4 * ((m['tok'] & 0xffffff) - 1))
            if not x: continue
            ps = ','.join(tn(u16(rec(10, m['ps'] + j), 8)) for j in range(m['pc']))
            out['%s.%s(%s)' % (cn, m['name'], ps)] = [x, sigs[ft[table[x]]]]
json.dump(out, open('methods.json', 'w'))
print(len(out), 'methods mapped')
