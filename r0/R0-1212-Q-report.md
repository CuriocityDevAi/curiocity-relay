R0-1212-Q · #259 · APPROVE · blocker 0 · nit 3 · 표 밖 찌르기 19/20 불변식 유지 · 시안과 다른 점 5

## 쉬운 말 결론
1. 지난번에 새던 두 길은 막혔고, 표에 없는 조합 20가지를 눌러도 틀린 곳이 짚인 경로가 경고 없이 정답지가 되는 일은 없었습니다. 머지해도 됩니다.
2. 남은 구멍 하나: 이미 보낸 말풍선을 고치면 고친 글이 다시 안 보내지고 옛 글이 저장됩니다. main 에도 있던 동작이라 다음 일감으로 넘기길 권합니다.
3. 머지는 하지 않았습니다. 코드도 고치지 않았고 PR 코멘트만 달았습니다.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/259#issuecomment-7652475947 (REQ 1~7 표 전체) · 대상 `f275a8ccf`

## 판정 선택 (3줄)
- 선택지: A) 수정 재전송 문제를 blocker 로 CHANGES · B) APPROVE + 다음 일감 · C) 판정 보류
- 채택: B
- 이유: 말풍선과 종류·판정은 승인 기록에 남고(글만 옛 것), main 의 거름 조건도 같아 이번 PR 이 만든 문제가 아님

## 남은 3건 심각도
| 건 | 심각도 | 머지 |
|---|---|---|
| 보낸 뒤 수정한 말풍선 재전송 안 됨 | 중간 (다음 일감 1순위) | 안 막음 |
| 새로고침 뒤 이어 걸은 경로의 재생 (`spec.mjs` 에 새로고침 자리 없음) | 중간~낮음 | 안 막음 |
| 두 탭 | 낮음 | 안 막음 |

## nit 3
1. 단계 0 + 말풍선에서 ⌘A → Enter: 승인 팝업이 열리고 [전체 승인]이 무반응
2. push 실패 뒤 재전송하면 채널에 같은 말풍선 2장
3. 보낸 말풍선 삭제 때 "오케에게는 남아요" 안내 없음

추가 관찰: 브라우저 저장에 전화번호가 `key-N` 단계 순서로 남아 번호 전체가 복원됩니다(평문 문자열은 없음 · 말풍선이 있는 동안만).

## 실측 증거
| 명령 | 종료 | 합계 |
|---|---|---|
| `playwright test -c scripts/__tests__/sim-flow` | 로그상 전부 통과 | 73 passed (9.8m) |
| `… sim-timeline` | 로그상 전부 통과 | 11 passed (49.6s) |
| `… sim-approval` (8296 대역 켬 · 8298 끔 · 빈 채널) | 0 | 5 passed (1.9m) |
| `node --test` store·build·shell | 0 | 104/104 |
| `bash scripts/sim-charter-check.sh` | — | 로컬 36 · PR CI charter pass |
| `git merge-tree --write-tree origin/main HEAD` (main `fb609b512`) | 0 | 충돌 0 |
| 리뷰용 프로브 `probe1~4.spec.mjs` | F1·F2 실행은 0 | 일부 실패는 시험 코드 쪽 원인(없는 버튼·가려진 카드·닿지 않는 경로 선택기) → 고쳐 다시 실행 |

- 로그·스샷·프로브: `/Users/kyu.lee/.hub-runner/reports/r0/R0-1212-Q/evidence/` (`flow.log` · `tl.log` · `ap.log` · `unit.log` · `probe*.log` · `mock-Main.png` ↔ `impl-main-typing.png` · `mock-Fail.png` ↔ `impl-fail.png` · `F1-warn.png` · `F2-warn.png`)
- 시험 환경: storeport@062e467 시험 DB · 빈 시험 채널 · BE 8089/8090 · 설계심 8296~8298

## 미검증
- 새로고침 경로의 `spec.mjs` 실제 재생 실패 · 두 탭에서 각각 저장 · 팝업 12초를 넘는 방치 · 옛 `vlite-*` e2e

## 이연 순증감
0 (새로 미룬 것 3: 위 nit · 끝난 것 3: 지난 리뷰 R0-1212-P 의 nit 3건 해결 확인). 허브가 이미 "남은 것"으로 적은 3건은 새 이연으로 세지 않았습니다.

## 정리와 참고
- 제가 띄운 시험 서버(8089·8090·8296~8298)와 그 시험 DB는 내렸습니다. 상시 서버(8094·8095)는 건드리지 않았고 LISTEN 중인 것을 확인했습니다. 실채널 쓰기 0.
- worktree `~/projects/curiocity-relay-wts/R0-1212-Q` (로컬 브랜치 `R0-1212-Q`, 커밋·push 없음)는 남겨 뒀습니다.
- PR 밖 문제: `scripts/sim-boot.sh meros-pos-cd` 로 띄우면 `--ref` 값이 비어 `sim-boot-storeport.sh` 가 출력 없이 무한 반복합니다(CPU 100%). `sim-boot-storeport.sh --ref origin/main` 직접 실행으로 우회했습니다. 별도 일감 권장.
