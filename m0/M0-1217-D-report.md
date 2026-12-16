M0-1217-D · 착지 · storeport #594 head 25ec868 · R0-1217-E blocker 2개(B1 하루 8건 동시성 · B2 실패 때 취소 순서) 고침 · 시험 빨강→초록 · push 성공

쉬운 말 결론:
1. 하루 8건이 이제 지켜진다 — PR 1개를 넘길 때 가벼운 1건 + heavy 1건을 미리 잡아서, 넘긴 PR 들이 동시에 돌아도 합계가 8을 넘지 않는다(R0 재현 9건 → 7건 · 병렬 3개도 ≤ 8).
2. iMac 이 돌아오면 PR 이 스스로 풀린다 — 클라우드로 먼저 띄워 성공한 뒤에만 원래 실행을 취소하므로, 띄우기가 실패하면 원래 실행이 그대로 남아 iMac 이 돌아오면 이어진다.
3. 재리뷰가 필요하다(R0). 머지는 하지 않았다.

## 무엇을 바꿨나
- B1 (`.github/scripts/light-fallback.sh`): `PER_PR=2` — `사용 + 2 ≤ 한도` 일 때만 넘기고 넘길 때마다 2건 예약. 카운터는 그대로 `route-heavy.sh --quota` 하나(새 카운터 없음). 합계 = 사용 + k(가벼운) + h(heavy) ≤ 사용 + 2k ≤ 한도.
- B2 (같은 파일): `gh workflow run` 먼저 → 성공 시에만 `gh run cancel`. 띄우기 실패 = 원래 실행 그대로. 띄운 뒤 취소만 실패 = 둘 다 남음 · 요약에 ⚠ · 한도는 예약으로 셈.
- N1 고침: `STALL_RECHECK_SEC`(기본 90초) 뒤 한 번 더 보고 넘김. N3 고침: ci.yml `light_runner` 입력 설명에 "수동 입력 금지". N2 · N4 = PR 본문 "후속".
- PR #594 본문에 "R0-1217-E 고침" 절 추가(B1·B2 · 증명 시험 이름 · 선택지/채택/이유 · 후속).

## 선택지 · 채택 · 이유
- A) PR 1개 = 2건 예약 / B) route 가 진행 중 넘김 실행을 예약으로 셈 / C) 1회 1건만 넘김
- 채택 A: 한 파일 안에서 끝나고 합계 상한이 식으로 증명됨. B 는 카운터 쿼리 확장 + 경합 창 잔존, C 는 시간당 PR 1개만 풀림.
- 대가: heavy 가 필요 없는 PR 도 2칸 예약(돈 쪽으로 보수적).

## 시험 — 빨강 → 초록
새 시험을 넣은 뒤 옛 스크립트(d995df5 의 light-fallback.sh)로 돌린 결과 → 고친 뒤:
| 시험 | 고치기 전 | 고친 뒤 |
|---|---|---|
| B1 R0 재현: 사용 5 · PR 2개 병렬 route | 넘김 2 · heavy 2 · 합계 9 FAIL | 넘김 1 · heavy 1 · 합계 7 PASS |
| B1 남은 2칸 · PR 1개 | 합계 8 PASS | 합계 8 PASS |
| B1 남은 1칸 · PR 1개 | 넘김 1 FAIL | 넘김 0 · 합계 7 PASS |
| B1 남은 0칸 · PR 1개 | 넘김 0 PASS | 넘김 0 PASS |
| B1 병렬 3개 · 사용 3 | 넘김 3 · heavy 3 · 합계 9 FAIL | 넘김 2 · 합계 7 PASS |
| B1 병렬 3개 · 사용 2 (꼭 한도) | 합계 8 PASS | 합계 8 PASS |
| B2 띄우기 실패 → 취소 안 함 | `cancel 1` FAIL | 호출 없음 PASS |
| B2 띄우기 성공 → 띄운 뒤 취소 | `cancel 1;dispatch…` FAIL | `dispatch…;cancel 1` PASS |
| B2 띄운 뒤 취소 실패 → 요약에 남김 | FAIL | PASS |
- 전체: 옛 스크립트 23/36 (exit 1) → 새 스크립트 36/36 (exit 0)
- B1 시험 방식: fallback 으로 넘김 수 D 를 얻고, `route-heavy.sh` D 개를 `&`/`wait` 로 실제 병렬 실행(`IMAC_OFFLINE=true MOCK_CLOUD_TODAY=사용+D MOCK_EXTRA=0` · 서로의 heavy 를 못 보는 최악 경합) → 사용+D+heavy ≤ 8 어설션.

## 실제 친 명령 · 종료 코드 · 합계 (워크트리 ~/curiocity-live/storeport-wts/M0-1217-A)
- 고치기 전 기준선: `light-fallback.test.sh` exit 0 · 26/26 · `route-heavy.test.sh` exit 0 · 53/53 · `route-heavy.sh --test` exit 0 · 10/10
- 빨강: 새 시험 + 옛 스크립트(scratchpad 사본) `light-fallback.test.sh` exit 1 · 23/36
- 초록: `bash .github/scripts/light-fallback.test.sh` exit 0 · 36/36 (전 26 → +10)
- `bash .github/scripts/route-heavy.test.sh` exit 0 · 53/53 (변동 없음 · route-heavy.sh 는 이번에 안 건드림)
- `bash .github/scripts/route-heavy.sh --test` exit 0 · 10/10
- `ruby -ryaml` ci.yml · light-cloud-fallback.yml → ok · `bash -n light-fallback.sh` → ok
- 기존 동작(R0 4절 비교): `IS_PR=true MOCK_QUEUE=0 MOCK_STALLED=false` 로 origin/main 과 새 route-heavy.sh → 둘 다 `→ iMac (앞에 0건)`. heavy-cloud 넘김 · push/수동 카운트 = route-heavy.sh/카운터 무변경 + route-heavy.test.sh 53/53 로 동일.
- `git push origin M0-1217-A` → `d995df5..25ec868` 성공(STALE 훅 막힘 없음)
- `gh pr edit 594 --body-file …` → 성공 · "R0-1217-E 고침" 절 1개 확인

## 건드린 파일 (모두 이 일감 범위 안)
- `.github/scripts/light-fallback.sh`
- `.github/scripts/light-fallback.test.sh`
- `.github/workflows/ci.yml` (light_runner 입력 설명 1줄 · #594 변경 줄)
- route-heavy.sh · route-heavy.test.sh · light-cloud-fallback.yml 은 손대지 않음

## 미검증
- 실제 iMac 끄기 끝-끝 · 실제 클라우드 실행 · 실제 workflow_dispatch 422 응답 · actionlint 로컬(없음 → PR CI 에 맡김) · N1 재확인 단계의 실 API 동작(시험은 STALL_RECHECK_SEC=0)

## 후속 (PR 본문에 적음)
- N2: route-heavy.sh IMAC_OFFLINE 분기에서 heavy iMac 러너만 살아 있으면 줄 판단을 거치게
- N4: 넘김 실행에서 dorny/paths-filter 비교 기준 — 머지 뒤 dry_run 과 함께 1회 확인
- 넘김 실행 route 가 다음 회차(1시간)까지 Reserve 를 못 끝내면 다음 회차 사용에 안 보일 수 있음 — 필요 시 B 안 덧댐

## 이연 순증감
+1 (새로 미룬 것 3: N2 · N4 · 회차 간 예약 창 / 끝낸 것 2: N1 · N3 · B1·B2 는 이 일감 본안이라 미룬 것 아님) → 3 − 2 = +1
