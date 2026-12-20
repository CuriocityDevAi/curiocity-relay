# usage: mm.sh branch
cd /home/claude/curiocity-relay; B=$1; F=.github/workflows/sim-unit-floor.txt; fl(){ git show $1:$F | grep -E '^[0-9]+$'; }
git fetch -q --depth=400 origin main $B:refs/remotes/origin/$B; git checkout -q -B $B origin/$B; MB=$(git merge-base origin/main HEAD); a=$(fl $MB); m=$(fl origin/main); h=$(fl HEAD); N=$((m+h-a)); echo "base $a main $m head $h -> $N"
git merge origin/main 2>&1 | grep CONFLICT; U=$(git diff --name-only --diff-filter=U); [ -n "$U" ] && [ "$U" != "$F" ] && { echo "다른 충돌: $U"; exit 1; }
git checkout --theirs $F 2>/dev/null || true
sed -i "s/^[0-9]\+$/$N/" $F; git add $F; git commit -q -m "merge: origin/main 맞춤 · sim-unit 바닥 $N" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git -c push.negotiate=true push origin $B 2>&1 | tail -1; H=$(git rev-parse HEAD); echo HEAD $H
for i in $(seq 15); do sleep 20; R=$(gh api repos/CuriocityDevAi/curiocity-relay/commits/$H/check-runs --jq '.check_runs[]|[.id,.name,.status,.conclusion]|@tsv'); [ $(echo "$R"|grep -c completed) -ge 3 ] && ! echo "$R"|grep -q 'in_progress\|queued' && break; done; echo "$R"
gh api repos/CuriocityDevAi/curiocity-relay/actions/jobs/$(echo "$R"|grep sim-unit|cut -f1)/logs | grep '돈 시험' | tail -1
