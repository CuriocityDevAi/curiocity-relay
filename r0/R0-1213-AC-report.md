R0-1213-AC · storeport #573 · CHANGES · blocker 1 · nit 1

## 쉬운 말 결론
1. 취소된 옛 실행 때문에 "7 failed" 로 보이던 문제는 고쳐졌습니다.
2. 대신 실패한 검사가 "all green" 으로 보이는 길이 새로 생겼습니다. 손으로 검사를 새로 돌리거나(dispatch), 옛 실행을 다시 돌릴 때(re-run)입니다.
3. 한 줄만 고치면 막힙니다(시험으로 확인). 고친 뒤 머지하는 것을 권하고, PR 에 판정 코멘트를 달았습니다.

- 코멘트: https://github.com/CuriocityDevAi/storeport/pull/573#issuecomment-7666637199
- 대상 head: `b0009486de69e1ee0289fe30540f57736e3044e6` (OPEN · 코드 수정 없음 · 머지 안 함)

## 1번 표 (같은 커밋 · 코멘트 머리글)
| 상황 | main(옛 코드) | #573 | 제안 수정 |
|---|---|---|---|
| 옛 실패 · 새 성공 | ❌ | ✅ | ✅ |
| 옛 성공 · 새 실패 | ❌ | ❌ | ❌ |
| 옛 성공 · 새 취소 (job 있음 / 0개) | ❌ / ⏳ | ❌ / ⏳ | ❌ / ⏳ |
| PR 실행 실패 · 새 dispatch 성공 | ❌ | **✅ 거짓 초록** | ❌ |
| PR 실행 실패 · 새 dispatch 전부 skipped | ❌ | **✅ 거짓 초록** | ❌ |
| 옛 성공 · 새 실행 진행 중 | ⏳ | ⏳ | ⏳ |
| 옛 run re-run → 실패 | ❌ | **✅ 거짓 초록** | ❌ |
| 옛 run re-run → 진행 중 | ⏳ | **✅ 거짓 초록** | ⏳ |

- **M0 가 적은 한계:** 머지 사고로 이어질 수 있습니다(조건: 누가 `ci` 를 수동으로 돌림). `ci` 는 입력이 없어 일부만 고를 수는 없지만, 수동 실행은 main 과 합치지 않은 브랜치 head 만 시험합니다. ci.yml 수동 실행 이력은 22건이고 최근 것은 12-03 입니다.
- **path 필터로 건너뛴 워크플로:** 새 실행이 아예 안 생기므로 가리지 않습니다(코드 읽기로 판단).
- **막는 가장 작은 방법:** `group_by([.name, .event]) | map(max_by([.run_started_at, .run_number]))` + `--jq` 필드에 `run_started_at,event` 추가.

## 2번 — "최신" 기준
- re-run 에는 맞지 않습니다. `run_number` · `created_at` 은 그대로이고 `run_attempt` · `run_started_at` 만 바뀝니다(#570 의 run 1212 로 확인: attempt 2 · created 02:57:25 · started 02:59:56).
- 같은 run 을 다시 돌리고 더 새 run 이 없으면 맞게 동작합니다(jobs API 가 최신 attempt 를 줌).

## 3번 — 열린 PR 실데이터 (쓰기 가로챔 · 05:19~05:20 UTC)
| PR | 새 코드 | `gh pr checks` | 일치 |
|---|---|---|---|
| #568 | ⏳ 1 pending | heavy-mac pos·cd pending | 상태 일치 |
| #572 | ⏳ 2 pending | heavy-mac pos·cd · fork e2e 트리거 pending | 상태 일치 |
| #573 | ✅ all green | 전부 pass · heavy-cloud skip | 일치 |
| #570(머지됨) | ✅ all green · 옛 실행 3개 제외 | 전부 pass | 일치 |

- 진행 중인 실행은 표에서 `ci (running)` 1줄이라 개수는 GitHub 화면과 다릅니다. 비교는 `gh pr checks` 로 했고 웹 화면은 보지 않았습니다.

## 4번 · 5번
- stale-SHA 가드 · heavy 실패 단계 · upsert: diff 에 변경 없음.
- actionlint: PR #573 의 actionlint 검사 pass(18s). 로컬은 미설치(exit 127).
- fork `agilo-medusa-pos-fork` (origin/master): 같은 문제 있음(이름 구분 없이 전 실행을 합산). **다음 일감:** fork ci-summary 에 "이름+event 별 · `run_started_at` 최신" 기준 적용 (담당 m3).

## Nit
- "옛 실행 N개는 셈에서 뺐어요" 만으로는 뺀 것 중 실패가 있었는지 알 수 없습니다.

## 오케가 머지 판단 때 조심할 것
ci-summary 초록만 보지 말고 `gh pr checks <번호>` 와 코멘트의 SHA · 시각을 함께 보세요. 새 실행이 도는 동안에는 다른 워크플로가 끝나기 전까지 옛 초록 코멘트가 남을 수 있습니다(기존부터 있던 동작 · 코드 읽기로 판단).

## 선택지 · 채택 · 이유
- 선택지: (a) APPROVE + nit (b) CHANGES + blocker 1
- 채택: (b)
- 이유: 기존 오류는 거짓 빨강(안전한 쪽)이었고, 새 경로는 거짓 초록(머지 쪽)이며 수정이 한 줄입니다. 발동에는 수동 조작이 필요하므로, 급하면 오케가 위 주의를 지키는 조건으로 판단할 수 있습니다.

## 실측 증거
- 방법: head 의 "Build table and upsert comment" 블록을 그대로 bash 로 실행 · `gh` 대역이 `-X`/`--input` 호출을 가로챔.
- `sim.py` 9경우 × 3판(main · #573 · 제안): 모두 rc=0, 결과는 위 표.
- 제안 수정 + #570 실데이터: rc=0 · ✅ all green · 옛 실행 3개 제외.
- 스크립트 · 로그 위치(임시): `/private/tmp/claude-501/s/105930435827/scratchpad/` (`sim.py`, `build.sh`, `old.sh`, `alt.sh`, `gh`, `comment.md`)
- 워크플로 수동 실행 · 러너 설정 · DB: 건드리지 않음. 쓰기는 PR 코멘트 1개뿐.
- 어설션 파일: 리뷰 전용이라 리포에 넣지 않음.

## 미검증
- 실제 GitHub 에서 dispatch · 옛 run re-run 거짓 초록 재현(가짜 입력으로만 확인).
- dispatch 성공이 ruleset 필수 검사를 채워 주는지.
- 일부 job 만 re-run 했을 때 jobs API 응답.
- actionlint 로컬 실행.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0). fork 수정은 M0 가 이미 적은 항목입니다.
