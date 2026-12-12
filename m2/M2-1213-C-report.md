M2-1213-C · 판정: 리뷰 blocker 3개 모두 고침 · 로컬 전체 묶음 초록 · 마지막 커밋의 CI 는 실행 중(결과 미확인) · fork PR #352 재리뷰 대기 (머지 안 함)

## 쉬운 말 결론
1. 이제 이 시험은 "Hand over 를 눌렀는데 손님 화면 해제 요청이 안 나가는" 고장을 잡습니다. 요청을 일부러 막으면 예전 시험은 통과했고, 고친 시험은 빨강입니다.
2. 앞 시험이 남긴 장바구니 때문에 다음 시험이 실패하던 문제와, 너무 길게 늘린 적립 대기(30초 → 15초)도 고쳤습니다.
3. 최신 서버 코드에 붙여 전체 묶음을 1번 돌렸고 9개가 모두 통과했습니다. 적립을 끄면 POS 번호 칸이 사라지고, 켜면 돌아오는 시험도 들어 있습니다.

## 오케가 할 일
- R0 재리뷰: PR #352, 커밋 `a3ef2e1`. 충돌 없음(MERGEABLE).
- CI 확인: 실행 **49018449353**(`a3ef2e1`). 02:51 에 실행 중이었습니다. lint · unit-tests 등 다른 검사도 그때 끝나지 않았습니다.
- M0 에 전달: 브랜치를 다시 썼으므로 `~/projects/pos-m0` 의 로컬 `M0-1212-K` 는 옛 커밋입니다. 이어서 작업하려면 새로 받아야 합니다.

## blocker 전/후
| | 확인 방법 | 고치기 전 | 고친 뒤 |
|---|---|---|---|
| 1. rebase | PR 상태 | 충돌 · #351 변경과 스샷 44장이 섞임 | 충돌 없음 · 이 PR 의 파일 12개만 |
| 2. case1c 장바구니 잔류 | 장바구니를 남기고 case1c 실행 | 실패(exit 1 · Welcome 이 15초 안에 안 뜸) | 통과(exit 0) |
| 3a. Hand over | 해제 요청을 일부러 막고 실행 | **통과**(exit 0 · 고장을 놓침) | **빨강**(exit 1 · 해제 응답 없음) |
| 3b. loyalty-off 대기 | 코드 | 30초 | 15초 · 전체 묶음에서 통과 |

- 같은 구멍이 `m1-1129-e` 의 Hand over 에도 있어 같은 확인을 넣었습니다. 이 시험에서 요청을 막는 실행은 하지 않았습니다.
- 선택지: A 시험마다 응답 확인을 직접 씀 / B 공통 함수 `helpers/hand-over.ts` / C 화면 대기만 5초로 줄임 → **B**. 두 시험이 같은 확인을 쓰고, C 는 기계가 바쁘면 다시 흔들립니다.

## nit
- 고침 4개: 스샷 44장 원복 · PR 본문 갱신 · 시험 시작 전에 적립 켜기 · 초기화 오류를 삼키지 않기
- 남김 1개: 기본 5초 대기 24곳

## rebase 뒤 diff 파일 (12개)
- `.github/workflows/e2e-cd-pos.yml` (M0 의 부하 기록 · 이번에 안 건드림)
- `e2e/cd-pos/`: `case1` · `case1b` · `case1c-existing-customer` · `loyalty-off` · `m1-1129-e-success-buttons` · `m3-1129-c-handover` · `sequential` (모두 `.spec.ts`)
- `e2e/cd-pos/fixtures/two-browser.ts`
- `e2e/cd-pos/helpers/`: `hand-over.ts`(새 파일) · `pos-auth.ts` · `waits.ts`

## 돌린 것
| 실행 | 기준 | 결과 |
|---|---|---|
| 로컬 전체 묶음 1회(Air · load 9~13) | fork `a3ef2e1` 의 시험 코드 · storeport main `3f8d996` | exit 0 · 9 passed · 2 skipped · 1.5분 |
| CI 49017672279 | `ca95f61`(rebase 와 스샷 원복만) | success · 9 passed · 1 skipped |
| CI 49018449353 | `a3ef2e1`(최종) | 실행 중 |

- 명령: `bash scripts/start-test-env.sh up` → `npx playwright test --config=e2e/cd-pos/playwright.config.ts`
- 로컬의 건너뜀 2건은 원래 꺼져 있는 시험입니다(mutation · sequential 3-5).
- `tsc` 오류 16건이 남아 있습니다. 모두 이 PR 이 바꾸지 않은 파일이고 `e2e/cd-pos` 에는 0건입니다.
- `eslint e2e/cd-pos` 는 오류 414건을 냅니다. 확인한 끝부분은 따옴표 서식(prettier)이었고, master 와 건수를 비교하지 않았습니다.
- 로컬은 전용 DB `test_meros_m2` 를 만들어 썼고 끝난 뒤 지웠습니다. 시험 서버도 내렸습니다. 작업 폴더는 `~/projects/pos-m2` 입니다.

## 고치지 않고 남긴 목록
- **제품 결함 · POS 화면 신호 유실**: 서버 응답이 늦을 때 현금 결제로 넘어가면 손님 화면의 "번호 입력" 버튼이 계속 잠깁니다(`hooks/usePosScreen.ts` · `lib/pos-screen/queue.ts`). 흔들릴 수 있는 시험은 `sequential` 3-6(b) 입니다. 이번 실행에서는 통과했습니다.
- 시험 서버를 SHA 로 고정(`.github/workflows/e2e-cd-pos.yml`). 지금은 시험 중 storeport main 에 머지가 들어오면 빨강이 될 수 있습니다.
- 화면 전환 시간 기록과 느려지면 경고(`e2e/cd-pos/helpers/waits.ts`)
- 마감 시각 직전 결제 손님의 번호 입력이 끊기는 문제(Kyu 결정 대기). 22:00 · 23:59 에 걸친 시험도 빨강이 될 수 있습니다.

## 미검증
- 마지막 커밋의 CI 결과(49018449353)
- 수정 뒤 전체 묶음 반복 실행(1회만 돌림)
- `m1-1129-e` 에서 해제 요청을 막았을 때 빨강이 되는지
- iPad 실기기

## 이연 순증감: +1 (새로 미룬 것 1 − 끝낸 미룬 것 0)
- 새로: 기본 5초 대기 24곳 정리(nit 1)
- blocker 3개는 미룬 일이 아니라 되돌아온 일이라 세지 않았습니다.
