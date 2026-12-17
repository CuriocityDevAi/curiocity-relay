M0-1217-QA · storeport #612 고침 1 · blocker 풀림 1/1 · 시험 91/91 · 새 head 266bc2ff5fb9f0f9847cc342bcbfc3de38b43562

쉬운 말 결론:
1. 그날 마지막 main 머지가 PR 에 양보해 건너뛰어져도, 이제 클라우드 감시 잡(light-cloud-fallback · 매시)이 main 맨 앞 커밋에 무거운 시험 초록이 없고 6시간 지났으면 한 번 억지로 돌린다.
2. 이미 도는 중 · 이미 실패 · 이미 한 번 억지로 돌린 커밋에는 또 띄우지 않는다(중복·헛돎 금지). 사람도 같은 한 줄로 돌릴 수 있다: `gh workflow run ci.yml -R CuriocityDevAi/storeport --ref main -f force_main_heavy=true`
3. route 는 force 면 양보하지 않고, 양보 판단은 main push 일 때만 한다(nit 1). PR 본문에 "고침 1" 절 · §2 (b) 문장 고침 · nit 4 이연 한 줄을 넣었다. 머지는 오케 몫(heavy 2개 iMac 대기 중).

## 무엇을
- PR: https://github.com/CuriocityDevAi/storeport/pull/612 · 가지 `M0-1217-Q` · 시작 head 2a23c2e 확인 → origin/main(ce99b19) 합침(충돌 없음 · eb978dc) → 고침 커밋 266bc2f · push 완료 · 새 PR 없음 · 머지 안 함
- 워크트리: ~/curiocity-live/storeport-wts/M0-1217-Q
- 파일(주인 범위만): `.github/scripts/route-heavy.sh` · `.github/scripts/route-heavy.test.sh` · `.github/workflows/ci.yml`(입력 `force_main_heavy` 1칸 · route env 3줄 · 머리 주석) · `.github/workflows/light-cloud-fallback.yml`(새 단계 1개 + 권한 주석 문구)
- REQ 1 (blocker): `route-heavy.sh --main-watch` — 대상 = main 가지 ci 실행(push·dispatch) 중 가장 최근 커밋. heavy-mac-pos·cd 둘 다 success 실행 없음 · heavy 실패 없음 · 도는/대기 실행 없음 · dispatch 실행 아직 없음 · 첫 실행 뒤 `MAIN_WATCH_AFTER_H=6` 시간 → `gh workflow run ci.yml --repo $REPO --ref main -f force_main_heavy=true`. API 실패 = 띄우지 않고 종료 1. DRY_RUN 존중.
- REQ 2: `FORCE_MAIN_HEAVY=true` → `force_main_heavy→imac` (양보 안 함)
- REQ 3 (nit 1): 양보는 `EVENT_NAME=push && GIT_REF=refs/heads/main` 일 때만 · 그 밖 `non_pr·<event>→imac`. main 가지 dispatch 실행은 PR heavy 줄에서 뺌.
- REQ 4·5 (nit 2·3·4): PR 본문에 사람 명령 한 줄 · §2 (b) 고침 · "이연" 에 nit 4(Railway Wait for CI 미검증) 한 줄.

## 선택지 · 채택 · 이유
- 감시 위치 (A) runner-watch(iMac light · actions:read) (B) light-cloud-fallback(ubuntu · 매시 · 이미 actions:write) → **B** · iMac 꺼져도 돌고 권한·러너 무변경.
- "main HEAD" (A) 가지 끝 (B) 최근 main ci 실행 커밋 → **B** · 문서 전용 main 커밋은 ci 가 안 떠 A 면 헛 실행.
- N = **6h** (≤12) · 낮엔 다음 머지가 덮고 마지막 머지는 최대 약 7h 안에 heavy. 이유는 PR 본문에.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.test.sh` | 0 | 91/91 (새 25: 주기 판단 15 · route 4 · 배선 6) |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 20/20 (새 3) |
| 망가뜨리기 6종 (scratch 사본 · `route-heavy.test.sh <사본>`) | 1 ×6 | 90·89·89·89·90·88 /91 — 전부 빨강 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| `bash .github/scripts/ci-summary.test.sh` | 0 | PASS=14 FAIL=0 |
| actionlint v1.7.12 `-shellcheck "" .github/workflows/*.yml` | 0 | 오류 0 |
| `REPO=CuriocityDevAi/storeport DRY_RUN=true bash route-heavy.sh --main-watch` (읽기만) | 0 | `main_watch=none reason=green sha=ce99b19…` |
| `bash scripts/precheck.sh` | 0 | PASS=5 FAIL=0 |
| `gh pr checks 612` (작성 시점 · run 50017478608) | — | route · markers-and-forbidden · changes-filter · actionlint · check = pass · heavy-cloud skipping · heavy-mac-pos/cd = pending(iMac 줄) |

로그(세션 한정): /private/tmp/claude-501/s/775337130120/scratchpad/{m.log, unit.log, lf.log, cs.log, pre.log}

## 미검증
- PR #612 heavy-mac-pos/cd 결과 (작성 시점 iMac 대기).
- 실제 dispatch (시험은 가짜 gh 가 받은 인자로 고정) · 머지 뒤 첫 억지 실행.
- 억지 실행에서 dorny/paths-filter 가 "마지막 커밋" 변경으로 보는지 (기억 기반 · squash 머지면 push 와 같은 범위).
- Railway 대시보드 "Wait for CI" (nit 4 · 이연).

## 참고 (범위 밖 · 손대지 않음)
- ci.yml concurrency(`ci-refs/heads/main` · cancel-in-progress): 억지 실행 중 새 main push 가 오면 억지 실행이 취소되고 새 push 가 대상이 됨(의도대로).
- `LIGHT_CLOUD_FALLBACK=off` 면 주기 확인도 꺼짐.

## 이연 순증감
- 새로 미룬 것 1 (nit 4 Railway Wait for CI 대시보드 확인 · PR 본문 "이연") − 끝낸 미룬 것 0 = **+1**
