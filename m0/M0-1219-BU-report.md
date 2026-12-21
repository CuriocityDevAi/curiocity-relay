M0-1219-BU · #701 head 82539cae · #703 head 7ed29c63 · 시험 전부 통과 · CI 는 두 PR 모두 heavy-mac-pos 하나만 미완료(나머지 초록)

## 쉬운 말 결론
1. 진짜 AI 스위치(#701)와 한 달 쓴 돈 기억(#703)이 이제 main 과 부딪히지 않는다.
2. 기능은 하나도 바뀌지 않았다. 상담봇 코드는 맞추기 전과 똑같다.
3. 남은 것은 CI 의 heavy-mac-pos 가 초록이 되는 것뿐이다. 그다음 #701 → #703 순서로 머지하면 된다.

## 한 일
| | #701 (M0-1219-BS) | #703 (R0-1219-CX) |
|---|---|---|
| 합친 것 | origin/main 6972f1b1 | 새 #701 head 82539cae |
| 부딪힌 파일 | 6개 (door.ts · index.tsx · trial.css · text.ts · trial.test.tsx · trial-1280.png) | 0개 |
| 맞춘 뒤 차이 | main 대비 #701 의 파일 19개뿐 | #701 대비 자기 커밋(c8875c22)의 파일 10개뿐 |
| 맞추기 전 head 와 상담봇 두 앱의 차이 | 없음 | 없음 |
| GitHub | MERGEABLE | MERGEABLE |

- 충돌 푼 법: #699 · #700 이 squash 로 머지되어 같은 내용이 두 번 온 것이었다. main 쪽 내용이 #701 이 품고 있던 #699 와 같은 것을 확인하고, 그 위에 #701 의 변경을 살렸다.
- 두 PR 본문 맨 위에 "main 맞춤" 한 줄을 넣었다.

## 실측
| 명령 | #701 | #703 |
|---|---|---|
| brain `pnpm typecheck` | exit 0 | exit 0 |
| brain `npx vitest run` | exit 0 · 1363 passed | exit 0 · 1384 passed |
| admin `pnpm typecheck` | exit 0 | exit 0 |
| admin `npx vitest run` | exit 0 · 106 passed | exit 0 · 106 passed |
| admin `pnpm e2e` (포트 4397) | exit 0 · 26 passed | 따로 안 돌림 (admin 코드가 #701 과 같음) |
| pre-push 전체 시험 | 통과 (두 번째 시도) | 통과 |

- `bash scripts/naming-check.sh` PASS (#701 에서).
- #701 첫 push 는 막혔다. admin `who.test.tsx` 의 "사람 먼저…" 시험 1개가 5초 시간 초과였고, 바로 단독으로 다시 돌렸을 때도 1개 실패했다. 그때 이 컴퓨터의 부하는 약 60(코어 8개)이었고 다른 세션 작업이 많았다. 코드를 고치지 않고 다시 올리니 106개 모두 통과했다. 느려서 생긴 일로 보이지만, 바쁜 컴퓨터에서는 또 떨어질 수 있다.
- `--no-verify` 쓰지 않음. 진짜 LLM · WhatsApp · 결제 호출 0.

## CI (08:40 WIB 기준)
- 두 PR 모두 check · markers-and-forbidden · changes-filter · route · heavy-mac-cd 초록, heavy-cloud 두 개는 건너뜀.
- heavy-mac-pos: #703 도는 중 · #701 차례 기다리는 중. **결과 미검증** (상한 60분이라 더 기다리지 않음).

## 리뷰
- #701: APPROVE 는 옛 head 41351c7f 에 대한 것이다. 그 뒤 4a0ceb66(화면 안내 고침)과 이번 머지 커밋이 더해졌다.
- #703: 새 head 7ed29c63 에 APPROVE · blocker 0 · nit 3 (M1-1219-BX).
- #701 리뷰의 nit 3 · 4 · 5 는 이번 범위(main 맞춤)가 아니어서 손대지 않았다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
