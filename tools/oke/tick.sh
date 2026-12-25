# usage: tick.sh <since-hhmm UTC iso> ; 끝난 것만 리포트 머리를 보인다
cd /home/claude/curiocity-relay; git checkout -q main; git pull -q --rebase
python3 - "$1" <<'PY'
import json,glob,sys,os
s=sys.argv[1]
for f in sorted(glob.glob('status/claims/*-1219-*.json')):
    try:d=json.load(open(f))
    except Exception:continue
    i=d['id']
    if d['state']!='done' and d['at']>s[:11]+'00' and (d['state']=='started' or d['at']>s): print(i,d['state'],d['at'],d.get('note','')[:60] if d['state']!='started' else '')
    if d['state']=='done' and d['at']>s:
        print('######## DONE',i,d['at']); p=f"{i[:2].lower()}/{i}-report.md"
        if os.path.exists(p): print('\n'.join(l[:480] for l in open(p).read().split('\n')[:24]))
for h in 'm0 m1 m2 r0'.split():
    w=[q[:-3] for q in sorted(os.listdir(f'queue/{h}')) if '1219-' in q and not os.path.exists(f'status/claims/{q[:-3]}.json')]
    print(h,'wait',w)
PY
SINCE=$1 bash /home/claude/oke/st.sh 2>&1 | cut -c1-190 | head -14; date -u +%H:%MZ
