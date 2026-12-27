# 이번 틱 뒤에 생긴 리포트 앞부분 보기: rep.sh <SINCE ISO> [글자수]
cd /home/claude/curiocity-relay
for f in $(git log --since="$1" --name-only --format= | grep -E '^(m[0-3]|r0)/.*-report\.md$' | sort -u); do echo "##### $f"; head -c ${2:-3200} $f; echo; done
