M0-1213-O · ci-summary 최신 실행만 · 검증 4/4 · PR #573

## 결과
- PR: https://github.com/CuriocityDevAi/storeport/pull/573 (head `b000948` · OPEN · MERGEABLE · 머지 안 함)
- 바꾼 파일: `.github/workflows/ci-summary.yml` 1개 (+10 -2) · 제품 코드 0줄
- #570 코멘트가 실제로 "❌ 7 failed" → "✅ all green" 으로 바뀜
- 워크플로 이름별 최신 실행 1개만 셈 (`run_number` → `created_at`). 최신이 안 끝났으면 ⏳. 뺀 개수는 표 아래 한 줄
- stale-SHA 가드 · heavy 실패 단계 · 오류 코멘트 · upsert 는 손대지 않음

## 실행 로그
### ① #570 SHA 실데이터 (스크립트 블록을 그대로 실행 · 코멘트 쓰기는 가로채 안 올림)
```
[옛 코드] CI: ❌ 7 failed
[새 코드] CI: ✅ all green  ·  옛 실행 2개는 셈에서 뺐어요
남는 실행: cancel-on-close #143 (49059003950) success
           ci #1212 (49059005663) success
           feature-map-check #706 (49059005682) success
뺀 실행:   ci #1211 (49059003649) cancelled · feature-map-check #705 (49059003588) cancelled
```
### ② 가짜 입력
```
옛 success · 새 failure      → CI: ❌ 1 failed  (ci / route ❌) · 옛 실행 1개 제외
옛 success · 새 in_progress  → CI: ⏳ 1 pending (ci (running))  · 옛 실행 1개 제외
```
### ③ actionlint
```
actionlint 1.7.12 -shellcheck "" .github/workflows/*.yml → exit 0
PR #573 의 actionlint 검사 → pass (18s)
```
### ④ 자기 브랜치 워크플로 실제 실행
```
gh workflow run ci-summary.yml --ref M0-1213-O -f run_id=49059005663
run 49068307822 → completed success (branch M0-1213-O)
#570 코멘트 7664769571: CI: ✅ all green · 8줄 · "옛 실행 2개는 셈에서 뺐어요" (04:50 UTC)
```
### check:pr
```
PASS=5 FAIL=0 (lint · typecheck · 단위 테스트는 변경 패키지 없어 스킵)
```
첫 실행은 origin/main 1 커밋 뒤처짐으로 FAIL 1 → rebase 후 PASS.

## 미확인
- PR #573 의 `heavy-mac-cd` · `heavy-mac-pos` 는 05:01 UTC 현재 pending (10분 넘게 기다리고 중단). 통과 여부 미검증. 나머지 검사는 pass, heavy-cloud 는 skip

## 알아둘 것
- #573 머지 전에는 #570 에서 새 워크플로 실행이 끝나면 main 의 옛 코드가 코멘트를 다시 "❌" 로 덮을 수 있음
- `ci` 를 수동(`workflow_dispatch`)으로 일부만 돌리면 그 실행이 최신이 되어 직전 PR 실행의 실패를 가릴 수 있음 (지시한 "이름별 최신" 기준의 한계)
- fork `agilo-medusa-pos-fork` 의 ci-summary 도 같은 문제 있음 (PR 본문에 한 줄 · 고치지 않음 · 담당 m3)
- 작업 worktree: `/Users/kyu.lee/curiocity-live/storeport-wts/M0-1213-O` (남겨 둠)

## 이연 순증감
- 원장(EPIC-STATE) 순증감 0 (추가 0 · 종결 0). fork 수정은 m3 인계 대상
