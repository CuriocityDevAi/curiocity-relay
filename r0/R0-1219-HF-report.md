R0-1219-HF · storeport #812 APPROVE · blocker 0 nit 6 · 본 head b49f0e982445de0e41168f79833527f9d246f37b

**쉬운 말 결론**
- 정말 되나: 됩니다. 검사를 넷으로 나눠도 빠지는 시험이 없고, 하나라도 실패하면 막힙니다.
- 안전한가: 실패가 초록으로 새는 길은 찾지 못했습니다. 다만 클라우드로 간 PR 은 "줄 지우기" 대조를 건너뛰고, main 에서 늦게 잡습니다. #812 는 맥으로 배정돼 이 대조도 돕니다.
- 머지해도 되나: 이 head 의 CI 가 초록이 되면 됩니다. 02:29 WIB 에 무거운 검사 3개가 맥 줄에서 기다리는 중이었습니다.

Kyu 확인 항목: 상담봇 — 없음(검사 방식만 바뀌고 화면은 그대로).

## 판정 둘

| 대상 | 판정 | 본 head |
| --- | --- | --- |
| #812 의 CI 바뀐 줄 | **APPROVE** · blocker 0 · nit 6 | `b49f0e982445de0e41168f79833527f9d246f37b` |
| `OKE-1226-D-bundle` 끝 커밋(픽업 고침 줄) | **APPROVE** · blocker 0 · nit 1 | `625bff29c33d6defa1594b908064b5ba23c7bfe3` |

- #812 리뷰: https://github.com/CuriocityDevAi/storeport/pull/812#pullrequestreview-6509929296 (리포 · 번호 확인함 · 같은 계정이라 COMMENT, 첫 줄 `판정: APPROVE`)
- D 묶음은 PR 이 없어 판정을 여기에만 적습니다.

## 0. 밀린 검사 치우기: 5개 취소

| 가지 | 실행 | 결과 |
| --- | --- | --- |
| M1-1219-FD | 51830052716 | cancelled |
| R0-1219-HC | 51830671069 | cancelled |
| M1-1219-FH | 51831103956 | cancelled |
| M0-1219-FD | 51833792090 | cancelled |
| M2-1219-FI | 51833972194 | cancelled |
| R0-1219-HA | 없음 | 대기 · 도는 실행이 없었음 |

취소 전에 여섯 가지의 끝 커밋이 모두 묶음에 들어 있는 것을 확인했습니다. 다른 가지와 main 의 실행은 건드리지 않았습니다.

## 1. #812 의 CI 줄

- **넷으로 나누기**: 12 + 34 + 34 + 34 = 114개. 빠짐 · 겹침 0. 조각 하나를 일부러 빼면 빨강.
- **클라우드에서 "줄 지우기" 빼기**: 빠지는 것은 그 대조 하나. 이 head 에서 직접 돌려 37/37 빨강(기대대로).
- **파일 하나 예외**: 필터에서 그 줄을 지우거나 상담봇이 Wing 의 다른 파일을 읽으면 빨강.
- nit 6개는 PR 리뷰에 있습니다. 비용 하나만 옮기면, 클라우드 한 건의 최악 값이 $0.63 → $0.84 (하루 8건이면 $5.04 → $6.72) 입니다.

## 2. D 묶음의 끝 커밋

- **준 줄 그대로인가**: 그대로입니다. 고친 뒤의 파일 해시가 #818 리뷰에 적힌 `efc9c477` 과 같습니다.
- **문장 시험이 뜻대로인가**: 새 시험 32개 중 31개가 고침을 빼면 빨강, 넣으면 모두 초록입니다.
- nit 1: 영어 "order today" 문장 하나는 고침을 빼도 초록이라 지키는 것이 없습니다. 고침 자체는 맞게 듣습니다(새 주문 → 모름). `expect(orderKindOf("i have an order today can i pick up nastar?")).not.toBe("new")` 로 바꾸면 됩니다. 이 단언은 시험 파일에 넣어 돌려 보지는 않았고, 함수가 주는 값만 앞뒤로 확인했습니다.

## 실제로 친 명령

| 명령 | 종료 코드 · 합계 |
| --- | --- |
| `bash .github/scripts/heavy-split.test.sh` | 0 · 58 통과 |
| `bash .github/scripts/route-heavy.test.sh` | 0 · 120 통과 |
| `node --test .github/scripts/careagent-filter.test.mjs` | 0 · 4 통과 |
| `node --test scripts/changed-packages.test.mjs` | 0 |
| `vitest run tests/flow-brain.test.ts` (contracts) | 0 · 22 통과 |
| `vitest run tests/order-talk.test.ts` (brain) | 0 · 53 통과 |
| `FLOW_JOBS=1 node tests/flow-cuts-run.mjs` | 0 · 37/37 빨강 · 437초 |
| 일부러 망가뜨리기 3가지 | 모두 1 (기대대로) |
| D: `vitest run tests/pickup.test.ts` | 0 · 79 통과 |
| D: 같은 시험, 고침을 뺀 채 | 1 · 31 실패 · 48 통과 (기대대로) |
| D: `tsc --noEmit` (brain) | 0 |

vitest 는 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` 로 하나씩 돌렸습니다. 가벼운 스크립트 시험 4개는 함께 돌렸고, 그중 일부는 vitest 와 겹쳤습니다.

## 미검증

- #812 의 이 head CI 결과(기다리는 중)와 클라우드 러너에서 실제로 걸리는 시간.
- D 묶음은 끝 커밋만 봤습니다. 함께 담긴 #818 · #819 · #820 의 나머지는 보지 않았습니다.

## 그 밖에

- 발부에는 #812 의 가지가 `R0-1219-HG` 로 적혀 있는데 실제는 `OKE-1226-B-bundle` 입니다. sha 는 같아서 그대로 봤습니다.
- 먼저 읽으라는 `OKE-1226-B-bundle.md` 와 `OKE-1226-B-bundle-report.md` 는 이 컴퓨터의 relay 폴더에 없어 읽지 못했습니다. PR 본문과 코드로 판단했습니다.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · push 0. 만든 임시 워크트리 2개는 지웠습니다.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0).
