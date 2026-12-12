M2-1212-D · 폐기·동결 허용 · state 이벤트 허용 · 실패 44 → 16 · PR #249

## 변경 (scripts/ledger/reqs-check.mjs + scripts/test/reqs-check.test.mjs)
- STATES 에 `폐기`·`동결` 추가, CLOSED_STATES 상수 신설. state_manual 이 null 이 아니면 기존 미발부 규칙 비대상이라 wait_reason 불필요.
- EVENT_TYPES 에 `state` 추가 · `to`(STATES 중 null 제외) + reason 필수.
- 테스트 3건 추가 (폐기·동결 허용, state 이벤트 to 오류 거부). 전체 10 pass / 0 fail.

## 체커 결과
- 이번 변경으로 늘었던 11건(state_manual 폐기·동결) + state 이벤트 17건 = 28건 → 0.
- 잔여 16건(범위 밖): wait_reason 없음 12 (R6·82·83·84~88·89·90·91·92 행) · title 길이 초과 3 (83·89·90행) · last_asked_at 불일치 1 (reqs.jsonl:91).
  (title 3건은 wait_reason 도 겹침)

## 참고
- tower 등 다른 코드가 STATES/EVENT_TYPES 를 import 하는지 scripts/ grep: reqs-check.mjs 외 없음 (watch/**·tower.mjs 미수정).
- 원장 데이터 미수정. 제약: 지시문의 "44 → 33 기준" 과 실측 차이는 위 28건 감소로 설명되며 최종 16.
