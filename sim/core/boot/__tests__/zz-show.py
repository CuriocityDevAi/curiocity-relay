# 임시(R0-1219-FX) — 떨어진 판만 짧게
import json,re,sys
W=open('/tmp/zz-wait.log',errors='replace').read().split('\n'); d=json.JSONDecoder(); n=0
for f in sys.argv[1:]:
    try: s=open(f).read()
    except OSError: continue
    i=0
    while i<len(s):
        while i<len(s) and (s[i].isspace()): i+=1
        if i>=len(s): break
        if s.startswith('OFF LEFT ',i): i+=9
        o,i=d.raw_decode(s,i)
        if 'k' not in o or 'trace' not in o or n>=6: continue
        n+=1; print('BAD',o['k'],o['ms'],'ok',o['ok'],'code',o['o']['code'],json.dumps(o['o']['out'],ensure_ascii=False)[:300],'허브',json.dumps(o['hr'],ensure_ascii=False)[:200])
        T=[x for x in o['trace'] if re.match(r'\d{13}',x)]
        if not T: continue
        a=int(T[0][:13])-3000; b=int(T[-1][:13])+500; home=re.search(r'(h-\w{6})/up',' '.join(T))[1]
        E=[(int(x[:13]),re.sub(r'\S*/up ','',x[14:])[:170]) for x in T if re.search(r'wing o(n|ff) |--keep',x)]
        E+=[(int(x[:13]),'DS '+re.sub(r'/tmp/\S*(h-\w{6})\S*/',' ',x[14:])[:600]) for x in W if home in x and a<=int(x[:13])<=b]
        for t,x in sorted(E): print('   ',t-a-3000,x)
