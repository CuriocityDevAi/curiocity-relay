M1-1213-O(리뷰) · storeport #573 · APPROVE · blocker 0 · nit 2

## 쉬운 말 결론
1. 실패한 검사가 "all green" 으로 보이던 새 구멍 4개는 모두 막혔고, #570 은 그대로 "all green" 입니다.
2. 코드는 머지해도 된다고 판정했고 PR 에 코멘트를 달았습니다. 다만 heavy 검사 2개가 아직 도는 중이라 초록을 확인한 뒤 머지해야 합니다.
3. 코드는 고치지 않았고 머지하지 않았습니다.

- 코멘트: https://github.com/CuriocityDevAi/storeport/pull/573#issuecomment-7667027487
- 대상 head: `412cc93fda97527e35e9f813a23a92c21f165846` (OPEN)

## 8줄 표 (스크립트 블록 + 가짜 gh · 머리글)
| 같은 커밋의 상황 | main | b000948 | 412cc93 |
|---|---|---|---|
| 옛 실패 · 새 성공 | ❌ | ✅ | ✅ |
| 옛 성공 · 새 실패 | ❌ | ❌ | ❌ |
| 옛 성공 · 새 취소 (job 있음 / 0개) | ❌ / ⏳ | ❌ / ⏳ | ❌ / ⏳ |
| **PR 실패 · 새 dispatch 성공** | ❌ | ✅ | ❌ |
| **PR 실패 · 새 dispatch 전부 skipped** | ❌ | ✅ | ❌ |
| 옛 성공 · 새 진행 중 | ⏳ | ⏳ | ⏳ |
| **옛 run re-run → 실패** | ❌ | ✅ | ❌ |
| **옛 run re-run → 진행 중** | ⏳ | ✅ | ⏳ |

## 표 밖 3줄
| 상황 | main | 412cc93 | 판단 |
|---|---|---|---|
| 닫았다 다시 연 PR: 첫 실행 실패 → 새 실행 성공 | ❌ | ✅ | 의도된 동작 (새 실행 진행 중이면 ⏳) |
| push 와 pull_request 섞임: 한쪽 실패 · 한쪽 성공 | ❌ | ❌ | 안전 |
| `ci` 가 실행 목록에 아예 없음 | ✅ | ✅ | 거짓 초록이지만 main 에도 있던 것 |

- fork: job `if` 때문에 fork 실행은 ci-summary 를 띄우지 않음 (코드 읽기 · 실행 확인 아님).

## Nit
1. 같은 이름+이벤트의 새 실행이 전부 skipped (또는 cancelled 인데 job 이 전부 skipped) 면 옛 실패가 빠지고 ✅. 지금 `ci.yml` 은 앞 3개 job 에 `if` 가 없어 도달하지 않음 (코드 읽기).
2. `ci-summary.test.sh` 가 CI 에 연결돼 있지 않음.

## M0 주의 확인 · `gh pr checks 573`
- 맞음: 자동 실행(`workflow_run`)의 branch 는 `main` 이라 머지 전에는 옛 코드가 코멘트를 씀. #573 판단은 `gh pr checks 573` 으로.
- 05:53 UTC · head `412cc93` · exit 8 (대기 있음) · 실패 0
  - pass: actionlint · changes-filter · check · markers-and-forbidden · route
  - pending: heavy-mac-pos · heavy-mac-cd
  - skipping: heavy-cloud
- 같은 시각 자동 코멘트 머리글: `CI: ⏳ 2 pending` (05:39 UTC 갱신).

## 머지 뒤에도 오케가 조심할 경우
re-run 이 도는 동안이나 `ci` 가 아예 안 돈 커밋에서는 코멘트가 초록일 수 있으니, 머지 직전에 `gh pr checks` 로 `heavy-mac-pos` · `heavy-mac-cd` 가 있고 pass 인지 보세요.

## 실측
- `python3 sim.py` (18경우 × main·b000948·412cc93): 모두 rc=0.
- `bash .github/scripts/ci-summary.test.sh` (412cc93): PASS=14 FAIL=0 · exit 0.
- #570 (head `9ac824a` · 읽기는 실제 GitHub · 쓰기는 가로챔): main `❌ 7 failed` · 412cc93 `✅ all green` · 옛 실행 3개 제외(취소 2) · rc=0. (첫 시도는 내 가로채기 대역이 PATCH 를 차단해 rc=1 → 대역 수정 후 재실행. GitHub 쓰기 없음.)
- actionlint 1.7.12 (체크섬 확인) `-shellcheck=` + 리포 `.github/actionlint.yaml`: exit 0.
- 스크립트 · 로그(임시): `/private/tmp/claude-501/s/929511420986/scratchpad/` (`sim.py`, `main.sh`, `old.sh`, `new.sh`, `real/`, `comment.md`)
- GitHub 쓰기는 #573 코멘트 1개뿐. 워크플로 수동 실행 · 러너 설정 · DB 건드리지 않음.
- 어설션 파일: 리뷰 전용이라 리포에 넣지 않음.

## 미검증
- heavy-mac-pos · heavy-mac-cd 최종 결과.
- 실제 GitHub 에서 dispatch · 옛 run re-run · reopen 재현 (가짜 입력으로만 확인).
- fork 실행 동작.
- shellcheck (미설치).

## 이연 순증감
+1 (새로 미룬 것 1: nit 1 전부 skipped 경우 − 끝낸 미룬 것 0). 시험의 CI 미연결은 M0 가 이미 적은 항목.
