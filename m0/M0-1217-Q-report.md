M0-1217-Q · 착지 · storeport PR #612 · main heavy 양보

쉬운 말 결론:
1. main 에 머지될 때 도는 무거운 시험은, iMac 줄에 PR 의 무거운 시험이 있으면 이제 건너뛴다(실패 아님) — PR 이 main 뒤에서 기다리지 않는다.
2. main 의 마지막 무거운 시험 초록이 12시간보다 오래됐거나 없으면 건너뛰지 않는다(main 이 하루 넘게 검증 없이 남지 않게) · API 를 못 읽어도 지금처럼 iMac.
3. PR 실행은 아무것도 안 바뀐다(이 PR 자신도 heavy-mac-pos/cd 가 평소대로 iMac 줄에 섬). 머지는 오케 몫.

## 무엇을
- PR: https://github.com/CuriocityDevAi/storeport/pull/612 · 가지 `M0-1217-Q` · 커밋 2a23c2e (origin/main 167eefc 위)
- 워크트리: ~/curiocity-live/storeport-wts/M0-1217-Q
- 파일(주인 범위만): `.github/scripts/route-heavy.sh` · `.github/scripts/route-heavy.test.sh` · `.github/workflows/ci.yml`(route 출력 `main_skip` · heavy-mac-pos/cd `if:` 한 줄씩 · 머리 주석 "개정 원칙" 한 줄)
- 설계: route 에서 main push 이면 ① PR 미완 heavy-mac-*(iMac 라벨) 0건 → iMac ② 1건 이상 + 마지막 main heavy 초록(heavy-mac-pos·cd 두 잡 모두 success) < `MAIN_GREEN_MAX_AGE_H=12` → `main_skip=true` · reason `main-push→yield·pr_heavy_N·last_green_Mm` · 잡 요약 ⏭ 한 줄 ③ 초록 오래됨/없음 · API 실패 → iMac.
- 선택지 · 채택 · 이유: (A) route 에서 건너뛰기 (B) 잡 안에서 기다리기 (C) main heavy 클라우드 → **A** → 줄 순서는 못 바꾸고 B 는 러너를 쥐며 C 는 하루 한도 8 을 먹음. A 는 iMac 을 쥐지 않음.
- main 초록 감시 `computeMainCiAlerts`(relay scripts/tower.mjs)는 실행 전체 결론만 봄 → skip 실행 = success → 실패 경보 아님(확인). "skip 인데 success" 틈은 12h 안전판이 막음. ci-summary.yml 도 skipped = OK.
- ruleset main-ci-green(28342247) 필수 체크 5개 = PR 실행만 해당 · PR 은 main_skip 늘 false(시험으로 고정).

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.sh --test` | 0 | 17/17 (새 8건) |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 66/66 (새 14건: main 양보 11 + ci.yml 배선 3) |
| 망가뜨리기: scratch 사본에서 `MAIN_SKIP="true"` 제거 → `--test` / `route-heavy.test.sh <사본>` (커밋 안 함) | 1 / 1 | 16/17 · 64/66 — 새 건너뜀 시험만 빨강 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| `bash .github/scripts/ci-summary.test.sh` | 0 | PASS=14 FAIL=0 |
| actionlint v1.7.12 `-shellcheck "" .github/workflows/*.yml` | 0 | 오류 0 |
| `bash scripts/precheck.sh` (check:pr) | 0 | PASS=5 FAIL=0 |
| 실 API 읽기만: `IS_PR=false REPO=CuriocityDevAi/storeport bash route-heavy.sh` (로컬) | 0 | pr_heavy_queue=1 · main_green_age=20822s → reason `main-push→yield·pr_heavy_1·last_green_347m` main_skip=true |
| PR #612 CI (run 50003977269 · 작성 시점) | — | markers-and-forbidden · route · changes-filter · actionlint · check = pass · heavy-cloud skipped · heavy-mac-pos/cd = queued (iMac 줄) |

로그 경로(로컬 scratch · 세션 한정): /private/tmp/claude-501/s/183906741878/scratchpad/{rh-test.log, broken-unit.log, broken-scn.log, lf.log, cs.log, precheck.log, real-out.txt}

## 미검증
- PR #612 heavy-mac-pos/cd 결과 (작성 시점 iMac 줄 대기 · 약 40분) — 오케가 초록 확인 뒤 머지.
- 머지 뒤 실제 main push 의 route `reason` (`main-push→yield·…` 또는 `main-push·pr_queue_0→imac`) — 다음 main push 로 판정.

## 참고 (범위 밖 · 손대지 않음)
- 실측 줄에 있던 ci-mirror-main(별도 워크플로)도 iMac 줄을 쓰는 것으로 보임 — 이 PR 은 ci.yml 의 main heavy 만 다룸. 필요하면 별도 발부.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
