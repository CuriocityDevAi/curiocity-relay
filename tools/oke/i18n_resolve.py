import json,sys
def res(p):
    L=open(p).read().split('\n'); out=[]; i=0; n=0
    while i<len(L):
        if L[i].startswith('<<<<<<<'):
            b=next(k for k in range(i,len(L)) if L[k].startswith('======='))
            c=next(k for k in range(b,len(L)) if L[k].startswith('>>>>>>>'))
            ours=L[i+1:b]; theirs=L[b+1:c]
            sep=[] if ours[-1].strip().endswith(',') else ['  },']
            out+=ours+sep+theirs; i=c+1; n+=1
        else: out.append(L[i]); i+=1
    s='\n'.join(out); json.loads(s); open(p,'w').write(s); return n
def keys(d,p=''):
    o=set()
    for k,v in d.items(): o|=keys(v,p+k+'.') if isinstance(v,dict) else {p+k}
    return o
B='apps/wing/src/wing/i18n/messages/'
for l in ['en','id','ja','ko']:
    print(l,res(B+l+'.json'),end=' ')
K=[keys(json.load(open(B+l+'.json'))) for l in ['en','id','ja','ko']]
print([len(k) for k in K], 'same' if all(k==K[0] for k in K) else 'DIFF')
