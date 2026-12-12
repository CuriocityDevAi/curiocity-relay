R0-1212-W · relay #262 · APPROVE · blocker 0 · nit 5 · 틀린 경로는 통과로 못 끝내고, 고친 말풍선은 새 판으로 남음

## 쉬운 말 결론
1. 틀림 말풍선이 있는 경로는 클릭·단축키·서버 직접 요청 어느 길로도 통과로 끝나지 않았습니다. 머지해도 됩니다.
2. 보낸 말풍선을 고쳐 다시 보내면 같은 번호의 v2·v3 이 생기고, 처음 글은 그대로 남습니다. 실패 저장에는 고친 글이 들어갑니다.
3. 이 PR 때문에 옛 시험 1묶음(6개 중 5개)이 새로 깨집니다. 제품 고장이 아니라 옛 규칙을 검사하던 시험이라, 다음 일감에서 한 줄 고치면 됩니다.

PR 코멘트(REQ 1~9 표 전체): https://github.com/CuriocityDevAi/curiocity-relay/pull/262#issuecomment-7654043462 · 대상 `ef14a39de` · 머지와 코드 수정은 하지 않았습니다.

## Kyu 확인 필요 2건
| 건 | 지금 동작 | R0 권장 |
|---|---|---|
| 틀림을 "설계심 도구 문제"로 종류만 바꾸면 | 경고 없이 통과됨. 이미 보낸 말풍선이면 "틀림이었던" v1 기록이 남음 | 의도된 길로 보고 허용. 더 막고 싶으면 경고 한 줄 추가 |
| 말풍선 [수정]에 새로 생긴 종류 버튼 3개와 정답 칸 (시안에 없음) | 들어가 있음 | 유지 |

## 오케가 할 일
- 채널 리포 `CHANNEL.md` 에 새 규칙 추가: `bubbles/` 에서 같은 번호는 `revision` 이 가장 큰 것 1개만 읽기 · 고친 판의 확인은 `acks/<id>.v<n>.json`. 지금은 파일 수로 세면 같은 말풍선이 2개로 보입니다.
- 코드 쪽에서 채널을 읽는 곳은 전수 검색했고 2개로 세는 곳은 없습니다.

## nit 5 (모두 머지 안 막음)
1. `vlite-m0-1207-r.e2e.spec.mjs`: main 6/6 → PR 1/6. `makeBubble` 에 `kind: 'change'` 를 넣으면 6/6 (사본으로 확인).
2. 저장은 됐는데 응답이 끊긴 뒤 다시 누르면 말풍선이 2장, 실패 저장이면 실패 케이스가 2건 생김. 심각도 중간~낮음. 글이 사라지거나 통과로 새지는 않음.
3. `specs/screens/simulator.md` `SIM-END-PASS` 에 옛 문장("안 보낸 틀림이면 지금 보낼까?")이 남음.
4. 수정 칸에 제목이 없고, 정답 칸 테두리 색이 시안과 다르고, 고치는 동안 [수정]·[삭제]가 겹쳐 보임.
5. `case.json` 의 말풍선에 판 번호가 없음.

## 다음 일감("대본이 진짜 실패하게")이 알아야 할 것
- 바뀐 저장 형식: `bubbles/<id>.v<n>.json`(`revision`·`edited_at`) · 고친 판의 첨부 이름 앞 `v<n>-` · `acks/<id>.v<n>.json` · `/sim/bubbles` 의 `revision`
- 안 바뀐 것: 경로 id · `case.json` · `trace.jsonl` · 기대값 필드 `expected` · `expected*.json` · `spec.mjs`

## 실측 증거
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (16.8m) |
| `… sim-timeline` | 0 | 11 passed |
| `… sim-approval` (대역 켬 8297 · 끔 8298 · 빈 채널) | 0 | 5 passed |
| `node --test` store·build·shell·server | 0 | 112/112 |
| `bash scripts/sim-charter-check.sh` | 0 | 위반 36 (main 과 같음) |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 0 |
| R0 찌르기 `probe.e2e.spec.mjs` | 0 | 17 passed |
| 새 상태 칸을 main 코드에서 실행 | 1 (기대한 실패) | "틀림 있음" 3칸 · "보낸 뒤 수정됨" 9칸 모두 실패 = 진짜 시험 |
| 옛 `vlite-*` 9묶음 (PR ↔ main) | – | 새로 깨진 것은 `1207-r` 한 묶음 · 나머지 실패 6개는 main 에서도 실패 |

- 로그·스샷·찌르기 코드: `/Users/kyu.lee/.hub-runner/reports/r0/R0-1212-W/evidence/` (`flow.log` · `tl.log` · `ap.log` · `unit.log` · `probe-out.txt` · `vl-head.log` ↔ `vl-base.log` · `base.log` · `loose.log` · `mock-main.png` ↔ `impl-main.png` · `impl-edit.png`)
- 시험 환경: storeport@372f77a 시험 DB 2개(8089·8090) · POS fork@84e3a7e · 빈 시험 채널 4개 · 설계심 8296~8299

## 미검증
- 두 탭에서 같은 말풍선을 동시에 고쳐 보내기 · 첨부만 고친 재전송
- 옛 `vlite-*` 중 main 에서도 실패하는 6개의 원인
- 배포 뒤 Kyu 실기 2항목

## 판정 선택 (3줄)
- 선택지: A) 새로 깨진 옛 시험과 응답 끊김 중복 때문에 CHANGES · B) APPROVE + 다음 일감
- 채택: B
- 이유: 두 건 모두 틀린 경로를 통과시키거나 판정 글을 잃게 하지 않고, 옛 시험은 Kyu 결정으로 규칙이 바뀐 결과임

## 이연 순증감
+4 (새로 미룬 것 4: nit 1·3·4·5 − 끝낸 것 0). nit 2 는 허브가 이미 "남음"으로 세어 다시 세지 않았습니다.

## 정리
- 제가 띄운 시험 서버(8089·8090·8296~8299)와 비교용 main worktree 는 내렸습니다. 상시 서버 8094·8095 는 계속 떠 있는 것을 확인했습니다. 실채널 쓰기 0 (번호 형식만 읽음).
- worktree `~/projects/curiocity-relay-wts/R0-1212-W` 는 남겨 뒀습니다(커밋·push 없음).
