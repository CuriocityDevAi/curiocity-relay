M0-1219-B · relay #365 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 23b934e64069b87c0b21f94664330a6de2035b99

## 쉬운 말 결론
1. 정말 된다. 상품만 담고 [통과로 종료]를 누르면 막히고 [버리기]가 기본 단추다. 까닭을 안 적으면 어떤 키를 눌러도 정답지에 안 들어간다.
2. 쓸 길은 전과 같이 들어간다. 현금 결제를 끝까지 실제로 걸어 보니 경고 두 줄 없이 승인됐고 정답 값 4개가 남았다.
3. 머지해도 된다. 다만 #364 와 숫자 파일 하나가 겹쳐서, 나중에 들어가는 쪽이 그 숫자를 다시 세어 적어야 한다.

## Kyu 확인
상품만 담고 [통과로 종료] → "확인할 값이 없어…"와 [버리기]가 보임.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/365#pullrequestreview-6419773416
- 올린 뒤 `curiocity-relay/pull/365` 인 것을 확인함. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE`.
- 올리기 직전 head 를 다시 확인함: 그대로.

## 이연 순증감: 0 (새로 2 · 끝낸 것 2)
- 끝낸 것: 작업자가 미검증으로 남긴 실제 결제 한 바퀴 · `sim-flow` 전체 1회.
- 새로 1: #364 와 합친 상태에서 `sim-approval-empty` 를 한 번 돌리기(나중에 들어가는 쪽).
- 새로 2: `sim-flow`의 말풍선 고치기 시험이 한 번 흔들림(아래).

## 실측
`npx playwright test -c scripts/__tests__/<이름>` · 새 DB · 빈 시험 채널 · 자기 포트.

| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 616 · 문제 0 (바닥 616) |
| `sim-approval-empty --project meros-pos-cd --repeat-each 3` | 0 | 9 passed |
| `sim-approval-empty --project sample-toy --repeat-each 3` | 0 | 9 passed |
| `sim-approval` | 0 | 6 passed |
| `sim-flow2-library` | 1 | 17 passed · 1 failed (이 컴퓨터 동시 실행 상한 3) |
| `sim-flow2-library -g "진짜 앱 한 바퀴"` | 1 → 0 | 첫 번은 다른 세션이 자리를 써서 못 뜸 · 다시 1 passed |
| `sim-flow` 전체 1회 | 1 | 102 passed · 1 failed |
| 실패한 그 시험만 ×6 (head) | 0 | 6 passed |
| 실패한 그 시험만 ×6 (main) | 0 | 6 passed |
| 내 확인 시험 7개(커밋 안 함) | 1 → 0 | 첫 번 6 passed · 1 failed(앞 시험의 번호 입력 화면이 남은 내 준비 잘못) → 고쳐 다시 돌린 2개 passed |
| 막는 검사를 빼면 (sample-toy) | 1 | 2 failed · 1 passed = 빨강 · 되돌림 |
| `sim-charter-check.sh --mode report` head / main | – | 36 / 36 |

CI: sim-unit · charter · dup-gate 초록. sim-e2e 는 꺼져 있어 건너뜀.

### `sim-flow` 실패 1개
- `상태 표 · 보낸 뒤 수정됨 × 보내기`: 말풍선 글을 고치는 칸에 옛 글이 이어 붙었다("고치기 전먼저 단 틀림").
- 승인 창을 열기 전 자리이고, 이 PR 이 안 건드린 칸이라 blocker 로 보지 않았다.
- 여러 벌을 같이 돌리던 중의 타이밍 흔들림으로 추정한다. main 에서 재현한 것은 아니다.

## 문 흔들기
- 까닭 빈칸 · 띄어쓰기 · 전각 공백에 Enter · ⌘Enter · 함수 직접 부르기: 저장 요청 0.
- 까닭을 적고 Enter: 저장 안 됨(단추를 눌러야 함).
- Esc: 창이 안 닫히고 길은 그대로.
- ⌘A → Enter: 창이 다시 열리고 그대로 막힘.
- "바꿀 곳" 말풍선이 달린 빈 길: 기본이 [실패로 종료로 바꾸기]. [버리기]는 한 번 묻고 버림.
- 값 1개(만들어 넣음): 안 막히고 1개로 저장.
- 실제로 결제 수단 화면까지만: "이 길은 결제 완료까지 가지 않았어요" 한 줄 · 승인됨.
- 까닭에 전화번호: 저장소에는 가려져 남음.
- `press-approve.mjs` 로 바뀐 시험 5자리: 원래 보던 확인이 그대로 있음. 값 있는 길 시험은 여전히 승인 단추를 직접 누름.

## 겹침
- main: 충돌 없음.
- #364 (`bb9f476`): `.github/workflows/sim-unit-floor.txt` 만 충돌(616 ↔ 608).

## nit 4 (막지 않음)
1. `press-approve.mjs` 가 빈 길을 말없이 억지로 넣는다. 빈 길이어야 한다는 확인을 안에 두면 안전하다.
2. 말풍선이 이미 달린 빈 길에도 "틀린 곳은 말풍선으로 남겨 주세요"가 나온다.
3. 까닭을 적고 Enter 를 눌러도 반응이 없다.
4. 문이 화면에만 있다. 서버로 바로 보내면 값 0개도 들어간다(PR 에 적힌 선택).

## 미검증
- #364 와 합친 상태의 화면 시험.
- QRIS 결제 완료 길에서 "결제 완료까지 가지 않았어요" 줄이 안 뜨는지(QRIS 승인 자체는 `sim-approval` 에서 통과).

## 알릴 것
- 실채널 · 상시 서버 · Air 설치본에는 쓰지 않았다. 코드 수정 · 커밋 · push 없음.
- 러너 relay 폴더에서는 `git fetch` 와 워크트리 만들기만 했다.
- 리뷰 워크트리 `~/projects/curiocity-relay-wts/M0-1219-B` 에 커밋 안 한 확인 시험 `scripts/__tests__/zz-m0-1219-b/` 가 남아 있다. 지워도 된다.
