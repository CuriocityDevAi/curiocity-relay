R0-1212-B · PR #239 · APPROVE · 차단 0

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/239#issuecomment-7635816868
대상: head 800c0c204 (M1-1211-I). 코드 수정 없음. 리뷰용 worktree 는 끝나고 제거함.

## 결과
1. 러너: resolveItemModel 을 pick·spawn 이 같이 쓴다. 큐 투입·claim·self-update 경로 변경 없음. preflight selftest 32개를 임시 HOME 으로 직접 실행했고 전부 exit 0 (m1211i-model-pick OK). 실제 ~/.hub-runner/bin/hub-runner.mjs 링크는 실행 전후 같다 (curiocity-relay/scripts/hub-runner-v8.11.mjs).
2. 링크 보호: ensureSymlink 가 ~/.hub-runner 아래 링크를 linked worktree 로 바꾸면 throw. --dry-run 은 self-update 생략, selftest 는 ci-watch 배포 생략. 링크를 바꾸는 호출은 selfUpdateEnsureSymlink(5734·5818·5824)와 deployCiWatch 뿐이고 모두 ensureSymlink 를 거친다.
3. fetch: 5분 간격(하한 60초) → 시간당 12회 이하. 화면 새로고침은 메모리 사본만 읽는다. r 키만 수동 fetch(60초 중복 억제). tower 에 maybeGitFetch 없음(buildExtendedView 는 skipFetch:true) → 중복 주기 없음.
4. 판정: fetch 실패 → "확인 불가" · 성공+10분 이상 오래됨 → 진짜 경보 · MBP 러너 OFF → "꺼짐(정상)" · iMac → main status/ci-box/imac.json heartbeat(12분).
5. 테스트: PR 전용 35/35 통과. 전체 1082개 중 pass 1060·fail 22. 같은 방법의 origin/main 은 1054개 중 fail 21 (날짜 의존 기존 실패, 목록 동일). 22번째 W-sha-1 은 다른 세션의 origin/main fetch 와 겹친 경합이고, 단독 재실행하면 PR·main 모두 통과.

## 차단
없음.

## 비차단 메모
- scripts/hub-runner-install.sh:96-102 는 ln -s 를 직접 쓴다. worktree 에서 install 을 돌리면 링크 보호를 안 거친다. 수동 스크립트라 위험은 낮다.
- scripts/watch/runner-alerts.mjs:17 의 heartbeat_timeout 은 now 기준 10분이고 머리줄은 fetch 성공 시각 기준이다. fetch 시점 hb 가 6~9분이면 최대 5분 동안 경보가 먼저 뜰 수 있다. 러너 push 주기가 2분이라 드물다.

## 로그 요약
- selftest 32/32 exit 0
- node --test (scripts/__tests__ + scripts/test): PR ℹ pass 1060 · fail 22 / main ℹ pass 1033 · fail 21 (fail 이름 집합 동일, W-sha-1 은 경합으로 제외)
