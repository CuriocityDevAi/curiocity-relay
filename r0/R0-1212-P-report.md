R0-1212-P · #259 CHANGES (blocker 1 · nit 3 · 시안과 다른 점 6) · #257 APPROVE (blocker 0 · nit 0)

막힌 것: #259 는 아래 blocker 1건 수정이 필요합니다. 풀 수 있는 쪽은 #259 를 고치는 허브입니다. 리뷰 자체는 막힘 없이 끝났습니다.

## 쉬운 말 결론
1. 적립 켜기(#257)는 통과입니다. 방금 결제한 주문의 포인트를 장부에서 확인합니다.
2. 흐름 개편(#259)은 지난 문제 세 경로는 막혔지만, 끝낸 뒤 화면을 한 번 더 누르면 "틀림" 말풍선이 빠진 채 정답지로 저장됩니다.
3. 그래서 #259 는 한 번 더 고쳐야 합니다. 고치기 전에 새 흐름을 쓴다면, 승인 팝업에서 [취소]한 뒤에는 이어서 걷지 말고 [버리기]부터 하세요(이 우회 방법은 눌러 확인하지 않음).

## blocker (#259)
- 재현: 상품 클릭 → [통과로 종료] → [취소] → 틀림 말풍선 + 더 걷기(순서 무관) → [통과로 종료] 안 흐림 · 경고 0 → [승인] → 정답지 저장 `step_count 1` · `bubble_ids []`
- 이렇게 저장된 기록은 나중에 가려낼 수 없음
- 원인: `state.pathEnded` 가 새 단계에도 안 풀림 (`sim/core/shell/flow.js` currentWalk · lateBubbles). 대기 구조는 main 부터 있던 것(코드 확인만)

## 확인 결과
- 지난 세 경로(보낸 · 안 보낸 · 끝낸 뒤) + 위 [오케에게 보내기] 경로: 흐림 · 경고 · 실패 기본 버튼 모두 정상
- 일부러 승인한 기록은 `path.json.bubble_ids` → `bubbles/<id>.json` 의 `kind` 로 가려낼 수 있음 (blocker 경우 제외)
- 시안: 맞췄다는 5건 모두 확인. 남은 차이 6 = 지난 4건 + 새 2건("선택됨" 줄이 [Yes, that's me] 버튼을 덮음 · 화면 이름/단계 번호 어긋남)
- #257: 1회 3/3. 추가 5회 반복에서 15건 중 3건 실패, 3건 모두 알려진 결함 M1-1212-K 모양(`receipt_no: null` · 적립 미이전)

## 돌린 것
| 명령 | 종료 | 합계 |
|---|---|---|
| sim-flow | 0 | 11/11 |
| sim-timeline | 0 | 11/11 |
| sim-approval | 0 | 5/5 |
| `node --test` store·build·shell | 0 | 104/104 |
| sim-seed-loyalty 1회 | 0 | 3/3 |
| sim-seed-loyalty `--repeat-each=5` | 1 | 12 통과 · 3 실패 |
| 직접 재현 1차 (scratch 스펙) | 1 | 6 통과 · 1 실패 |
| 직접 재현 2차 (blocker F1·F2) | 0 | 2/2 (구멍이 재현됨) |

- 1차의 실패 1건은 "안 보내고 계속"에서 팝업이 열린다고 본 리뷰 스펙의 가정 오류(제품은 승인을 막음)
- charter: 두 PR CI pass(41 → 41) · 로컬 36
- merge: `origin/main`·#259, `origin/main`·#257, #257·#259 시험 병합 충돌 없음
- 미검증: 옛 `vlite-*` e2e · POS 앱 화면 단독 구동(#257) · 개발 DB 복사 모드 재확인 · Air 상시 서버

## 증거
- `~/.hub-runner/reports/r0/R0-1212-P/evidence/` (스샷 · 로그 · `repro-F.e2e.spec.mjs`)
- 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/259#issuecomment-7651236097 · https://github.com/CuriocityDevAi/curiocity-relay/pull/257#issuecomment-7651236391

## 기타
- 코드 수정 · 커밋 · push · 머지 없음. 시험 서버(8089 · 8290 · 8296~8298)와 리뷰용 worktree 2개 정리함. 8094·8095 와 실채널은 건드리지 않음
- 시안 정적 사본은 PR 브랜치에 없어 `origin/main` 에서 읽음
- 회귀 테스트는 코드 수정 금지라 리포에 넣지 못함. 재현 스펙을 증거 폴더에 두고 코멘트에 추가를 권장함
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
