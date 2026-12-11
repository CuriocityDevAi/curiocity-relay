M2-1212-C · 반영 14/14 · reqs-check ✗(아래 설명) · 커밋 4a2070dbd

- 대상 14건(폐기 9 · 동결 2 · 완료 3)에 `state_manual` · `closed_at` · `close_reason` 만 반영했습니다. 다른 행·필드는 바꾸지 않았습니다. 변경 파일은 `ledger/reqs.jsonl` 하나뿐입니다.
- 커밋은 worktree `~/projects/curiocity-relay-wts/M2-1212-C` 의 브랜치 `M2-1212-C` 에 했습니다. 큐 파일은 main 직접 커밋을 허용했지만, 러너 규칙이 main push 를 막아서 브랜치로 push 하고 PR 을 열었습니다. PR #247 이고 머지하지 않았습니다. 머지는 허브가 합니다.
- `node scripts/ledger/reqs-check.mjs` 는 통과하지 못했습니다.
  - 작업 전에도 33건이 실패하고 있었습니다. 미발부 요구에 wait_reason 이 없는 건과 title 길이 초과 건입니다.
  - 이번 반영 뒤에는 44건입니다. 늘어난 11건은 `state_manual invalid: "폐기"·"동결"` 입니다. 체커가 허용하는 값에 폐기·동결이 없습니다.
  - `reqs-events.jsonl` 의 `type=state` 도 체커 허용 목록(add|priority|edit|remention|hold|resume|supersede|wait)에 없습니다. 이쪽은 작업 전에도 실패하던 항목입니다.
  - 체커 스크립트는 수정 범위 밖이라 건드리지 않았습니다. 체커에 폐기·동결 값과 `state` 이벤트 타입을 추가하는 후속 작업이 필요합니다.
