M1-1207-G · PR #208 · bash3.2 가드 차단 4/4 · 통과 2/2 · rate-guard 연결 ✓(234·1165·4612) · needs_human 깜빡임 0 ✓ · 테스트 25/25

## 커밋

`eb9a7ffb3` → `feat/runner-v8.11` (PR #208 이어서)

## REQ 1 · bash 3.2 가드 차단 (ensureGuards)

`[[ "$arg" =~ ":main$" ]]` → `case "$arg" in main|HEAD:main|refs/heads/main|*:main|*:refs/heads/main) _MAIN=1 ;; esac`

- `/bin/bash` 3.2 에서 따옴표 감싼 `=~` 패턴은 문자열 비교로 처리 → `x:main` 미차단 버그 재현 확인 후 수정
- `case` 패턴으로 교체: `main`, `HEAD:main`, `refs/heads/main`, `*:main`, `*:refs/heads/main` 전부 차단
- `hub-runner-guards.test.mjs` 기존 4개 테스트의 inline 가드 스크립트도 동일하게 수정

## REQ 2 · /bin/bash 3.2 직접 실행 테스트

새 테스트 6개 추가 (차단 4 · 통과 2):
- 차단: `push origin main`, `push --force origin main`, `push origin HEAD:main`, `push --force origin x:main`
- 통과: `push origin feat/x`, `push --force origin feat/x`

## REQ 3 · gh-rate-guard 연결

v8.11 에서 `gh-rate-guard.mjs` 는 주석에만 언급 — 실제 import·호출 없음 → 연결 완료.

| 역할 | 줄 번호 |
|------|---------|
| import | L234 |
| `isThrottled()` 체크 (`collectCiRunnersSync` fallback 직전) | L1165 |
| `refreshRateLimit()` fire-and-forget (tick 내 `safePull()` 직후) | L4612 |

## REQ 4 · needs_human 깜빡임 수정

원인: `writeHeartbeat` IIFE 에서 `gitBase = lastGitState || collectRelayGitState()` 사용 → `lastGitState.needs_human=true` 로 인해 resolution 판단이 항상 false → 영구 미해소 OR 재시작 시 `lastGitState=null` → `collectRelayGitState()` 가 false 반환 → 플리커.

수정:
- `_needsHumanSince` / `_needsHumanReason` / `_needsHumanFiles` 모듈 변수 추가
- `setNeedsHuman(reason, files)` / `clearNeedsHumanState()` 헬퍼 추가
- needs_human=true 세팅 3곳 (safePull 충돌 · main-guard aborted · main-guard after-violation)에 `setNeedsHuman()` 호출 추가
- `writeHeartbeat` IIFE: `collectRelayGitState()` 항상 fresh 호출 → `rebase_in_progress=false && merge_in_progress=false && needs_human=false` 일 때 1회 false 발행 후 클리어
- all.json `git_state`에 `needs_human_reason` · `needs_human_files` · `needs_human_since` 포함

## REQ 5 · --selftest-needs-human-sticky

```
[selftest-needs-human-sticky] OK · 5 tick · needs_human stays true · since=2026-12-07T04:34:36.893Z
[selftest-needs-human-sticky] OK · 충돌 해소 → needs_human false 1회 발행 · since=null
```

5 tick (gitBase.needs_human=true) → true 유지 · clean gitBase → false 1회 · `_needsHumanSince=null` 확인.

## 테스트 결과

```
tests 25 · pass 25 · fail 0
```

node --test scripts/__tests__/hub-runner-guards.test.mjs
