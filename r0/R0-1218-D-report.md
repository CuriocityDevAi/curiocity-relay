R0-1218-D · relay #359 APPROVE · blocker 0 nit 2 · 본 head 99a0a78383f65f96f83aab5d37846a1f8ec60d22

- 정말 됩니다. 지금 실제 데이터로 main 은 "CI 기록 빠짐" 거짓 경고가 뜨고, PR 은 안 뜹니다.
- 진짜 빠짐 · 진짜 멈춤 경고는 정상 조회 때 그대로 뜹니다. 저장소 상태 조회가 실패한 회차에만 그 저장소 판정이 빠집니다(nit 1).
- 머지해도 됩니다. 머지는 하지 않았습니다.

## 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/359#pullrequestreview-6408184062 (COMMENT · 본문 첫 줄 `판정: APPROVE`)
- 올리기 전후로 리포 `CuriocityDevAi/curiocity-relay` · PR #359 · head 일치 확인.

## 실행한 것 (node v26.15.0 · 임시 워크트리 2개, 확인 뒤 제거)
- `node --test scripts/__tests__/tower-computed.test.mjs scripts/test/ci-watch-*.test.mjs`
  - origin/main(465f00480): exit 1 · tests 401 · pass 396 · fail 5
  - PR head: exit 1 · tests 406 · pass 401 · fail 5
  - 실패 목록 diff 없음 → PR 에만 있는 실패 0: ci-watch-m2-1129-k.test.mjs(파일) · T-K1 · T-N1 · T-N2 · T-W6
  - M1 리포트의 실패 6(T-Q1 포함)과 1건 다름. T-Q1 은 이번엔 양쪽 모두 통과했고 까닭은 확인하지 않음.
- `node cases.mjs <워크트리>` (두 쪽 모두 exit 0 · 아래는 PR 결과)

| 경우 | 빠짐 경고 | 멈춤 의심 |
|---|---|---|
| (가) storeport 정말 빠짐 | 뜸 | 안 뜸 |
| fork 정말 빠짐 | 뜸 | 안 뜸 |
| (나) relay 만 새것 | 안 뜸 | 45분 전 (대기 1건을 함께 넣음) |
| (다) storeport 45분 · relay 1분 · 대기 1 | 안 뜸 | 45분 전 (main 은 안 뜸) |
| (라) `repos_scanned` 빔, storeport 빠짐 | 뜸 (기본 두 저장소) | 안 뜸 |
| (라) `repos_scanned` 없음 | 안 뜸 | 45분 전 |
| (라) `[fork]` 만, storeport 빠짐 | **안 뜸** (main 은 뜸) | 200분 전 |
| (라) `[fork]` 만, storeport 1분 · fork 45분 | 안 뜸 | **45분 전 (거짓)** |

- 실데이터 `collectData({skipNotify:true})` (격리 HOME · origin/main 의 status/ci/2026-12-18.jsonl 을 잠시 넣고 원복): main `ciLogLeak=true` → PR `false`. 저장소별 마지막 CI 는 storeport · fork · relay 3줄 그대로.
- `lastCiByRepo` 의 다른 쓰임(ci-watch-render 의 "마지막 완료 CI" · tower-export 의 `last_by_repo`)은 거르지 않은 목록을 받음. 화면을 눈으로 그려 보는 확인은 미검증.
- 망가뜨리기(커밋 안 함 · 원복함): `ciLogLeak:` 줄의 거르기를 빼고 전체 시험 → exit 1 · 401 pass · 5 fail (망가뜨리기 전과 같은 숫자).
- `git diff --stat origin/main...<head>`: scripts/tower.mjs · scripts/lib/ci-health.mjs · scripts/test/ci-watch-w158.test.mjs 3개뿐.
- `git merge-tree --write-tree origin/main <head>`: exit 0 · 충돌 0.
- `gh pr view 359`: charter · sim-unit · dup-gate 3개 SUCCESS.
- storeport · fork 저장소의 CI 판정: 이 PR 은 두 저장소의 파일을 건드리지 않음. `ci-health.mjs` 는 export 한 단어만 추가.

## nit
1. 상태 조회가 실패한(또는 10초 초과로 못 본) 저장소는 그 회차 판정에서 빠져, 위 표의 굵은 두 칸이 생김. 다음 조회가 성공하면 풀림. 권장: 판정 목록은 항상 `DEFAULT_REPOS`. 실제로 얼마나 자주 생기는지는 미검증(runner-status 에 기록이 1개뿐).
2. `collectData` 의 연결을 지키는 시험이 없음. 거르기를 빼도 시험 결과가 같음.

## 선택
- 선택지: nit 1 을 blocker(CHANGES)로 / nit 로(APPROVE).
- 채택: nit.
- 이유: 조회 실패 때만의 일시 상태이고, M1 지시서가 `repos_scanned` 를 쓰라고 정했으며, main 의 거짓 경고를 끄는 효과는 실데이터로 확인됨.

## 그 밖
- 이연 순증감: 0 (원장에 새로 올린 것 없음 · nit 2건은 PR 리뷰에만 적음)
- 코드 수정 · 커밋 · push · 머지 없음.
- iMac ci-watch-web 반영은 머지 뒤라 미검증.
