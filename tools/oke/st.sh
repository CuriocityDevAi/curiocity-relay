cd /home/claude/curiocity-relay; git pull -q --rebase; date -u
python3 - <<'E'
import os,re,json
for h in 'm0 m1 m2 m3 r0'.split():
  for f in sorted(os.listdir('queue/'+h)):
    m=re.match(r'\w\w-12(19|21)-([AB][A-Z]|[A-Z]|C[A-Z])\.md$',f)
    if not m: continue
    c=f'status/claims/{f[:-3]}.json'
    if not os.path.exists(c): print(h,f[:-3],'QUEUED'); continue
    d=json.load(open(c))
    if d['state']=='blocked' and d['at']<os.environ.get('SINCE',''): continue
    if d['state']!='done' or d['at']>os.environ.get('SINCE','2026-12-20T15:26'):
      r=f'{h}/{f[:-3]}-report.md'; print(h,f[:-3],d['state'],d['at'][11:16],'|',open(r).readline().strip()[:260] if os.path.exists(r) else '')
E
for p in $(gh api "repos/CuriocityDevAi/storeport/pulls?state=open&per_page=40" --jq '.[]|select(.number>=650)|"\(.number):\(.head.sha):\(.head.ref)"'); do IFS=: read n s r <<<"$p"; echo "#$n $r ${s:0:8} $(gh api "repos/CuriocityDevAi/storeport/commits/$s/check-runs?per_page=60" --jq '[.check_runs[]|select(.conclusion!="success" and .conclusion!="skipped")|"\(.name)=\(.status)/\(.conclusion)"]|unique|join(" ")') $(gh api repos/CuriocityDevAi/storeport/pulls/$n --jq '.mergeable_state')"; done
gh api "repos/CuriocityDevAi/curiocity-relay/pulls?state=open&per_page=20" --jq '.[]|select(.number>=386)|[.number,.head.ref,.head.sha[0:9],.title[0:60]]|@tsv'
for j in disk-low worktree-sweep; do for p in $(gh api "repos/CuriocityDevAi/curiocity-relay/git/trees/runner-status?recursive=1" --jq ".tree[].path" 2>/dev/null | grep "$j.json"); do echo "$j: $(gh api "repos/CuriocityDevAi/curiocity-relay/contents/$p?ref=runner-status" --jq .content | base64 -d | tr -d '\n' | cut -c1-300)"; done; done
