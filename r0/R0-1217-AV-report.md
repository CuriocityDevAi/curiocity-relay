R0-1217-AV · relay #343 APPROVE · blocker 0 nit 4 · 본 head 9ab627b7403d484c9432fa946a777cd445685079

- 숫자가 맞습니다: 같은 09:40Z 사본으로 다시 세어 191→128 · iMac 184→123 · 클라우드 PR 4→2 가 리포트와 똑같이 나왔고, 뺀 61건은 PR에 요약 댓글을 다는 일, 2건은 실제로 돌지 않은 잡입니다.
- 경보는 맞게 뜹니다: 실서버 e2e 의 가장 최근 결과가 빨강이면 뜨고 초록이 오면 사라지는 것을 시험 4/4로 확인했습니다. 새로 바깥에 보내는 알림은 없습니다.
- 머지해도 됩니다: 기존 시험에 새로 생긴 실패는 0건, CI 3개 모두 초록, main 과 충돌이 없습니다. 같은 계정이라 APPROVE 가 막혀서 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 남겼습니다.

## PR 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/343#pullrequestreview-6389276980 (state COMMENTED · commit_id = 9ab627b74… · 리포/번호 두 번 확인함)
- `gh pr review 343 --approve` → exit 1 ("Can not approve your own pull request") → `--comment` 로 올림 exit 0

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 결과 |
|---|---|---|
| `gh pr view 343 --json headRefOid` | 0 | head 9ab627b74 (발부 때와 같음 · 리뷰 직후 다시 봐도 같음) |
| 새 워크트리 2개 detach(head · origin/main a226f51a8) | 0 | 러너 폴더에는 아무것도 쓰지 않음 · 끝난 뒤 둘 다 지움 |
| scratch `count.mjs`: 잘린 사본(completed_at ≤ 09:40:00Z · 358줄)을 임시 루트에 놓고 `collectData({offline})` | 0 / 0 | main: 잡 191 · PR 14 · 클라우드 PR 4 · iMac 잡 184 / head: 128 · 14 · 2 · 123 |
| `jq` 로 뺀 것 확인 | 0 | `ci-summary · post` 61건(전부 success · 0.3분 · iMac light 43 + fork heavy 18 · 합 18.3분) · neutral 2건(`CI · sim-replay · 승인한 길` · run_min 0 · runner 없음) |
| `node --test --test-reporter=tap scripts/test/ci-watch-w157.test.mjs` | 0 | 8/8 (e2e 4/4) |
| `node --test --test-reporter=tap scripts/test/ci-watch-*.test.mjs` head | 1 | 358 · 통과 351 · 실패 7 |
| 같은 명령 main | 1 | 350 · 통과 343 · 실패 7 · 실패 이름 diff 없음 → 새 실패 0 |
| 망가뜨리기: `NOT_RUN` 에서 `'neutral'` 제거 후 w157 | 1 | 2 빨강(1 · 3) · `git checkout` 으로 되돌림 · 커밋 없음 |
| `node --test scripts/test/ci-offload-impact.test.mjs` head / main | 0 / 0 | 20/20 · 20/20 (`isCountableJob` 을 같이 쓰는 파일) |
| `gh pr checks 343` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main 9ab627b74` | 0 | 충돌 없음(tree 236422cd) |

- 실패 7건(main 과 같음): ci-watch-m2-1129-k.test.mjs · T-C2 · T-K1 · T-N1 · T-N2 · T-Q1 · T-W6. M1 리포트는 6건이라 적었는데 T-C2(허브 큐 정체 61초)가 main 에서도 실패 — 시각에 따라 달라지는 시험으로 보임.

## 판단 근거
- `ledger/ci-history.jsonl` 은 11-23 까지만 있는 옛 원장이라 12-17 줄이 없음. 실제 집계 원본인 `status/ci/2026-12-17.jsonl`(origin/main) 줄로 대신 확인함.
- "모든 ref 통틀어 최근 1건" 의견: M1 발부 REQ4 원문("가장 최근에 끝난 1건")과 맞음. 다만 storeport 빨강 뒤 fork 초록이 오면 storeport 빨강이 가려짐 → Kyu 의 "손님 화면 PR 머지 전 확인" 목적엔 ref(리포)별 판정이 더 나을 수 있으니 따로 발부할 일.
- 경보는 `_alertNotifier.update` 뒤에 붙어 새 외부 발송 없음(코드로 확인).

## nit (막지 않음)
1. 경보 문구 `#366` 에 리포가 없어 fork/storeport PR 구분이 안 됨.
2. 위 "모든 ref 최근 1건" 가림.
3. 풀별 대기 통계에서 ci-summary 가 빠지면서 iMac 러너 실제 점유 18.3분도 빠짐.
4. M1 리포트 실패 수 6 ↔ 실측 7(T-C2 · main 도 같음).

## 미검증
- iMac ci-watch-web 반영 · 웹 화면 실제 표시(머지 전이라 확인 안 함).
- 실서버 e2e 빨강이 실제 자료로 뜨는 것(사본 시점 최근 e2e 는 초록) — 시험으로만 확인.

## 이연
- 순증감 +0 (새로 미룬 것 0 · 끝낸 것 0). 위 nit 1·2 는 발부 제안일 뿐 이연 원장에 올리지 않음.
