R0-1213-J · 판정: fork #352 APPROVE · blocker 0(앞선 3개 모두 닫힘) · nit 1 · CI 초록 · 머지 가능 · PR 코멘트 1개 올림 · 코드 수정 없음

## 쉬운 말 결론
1. 앞선 리뷰가 잡은 문제 3개가 모두 고쳐졌습니다. "Hand over 의 해제 요청을 막아도 시험이 통과"하던 구멍은 직접 막아 보니 이제 빨강입니다.
2. 실제 서버에 붙인 전체 시험은 9개 모두 통과했고, 마지막 커밋의 CI 도 초록입니다.
3. 오케가 머지해도 됩니다. 머지 뒤 실서버 시험은 자동으로 돌지 않으니 한 번 직접 실행해야 합니다.

## 오케가 할 일
- PR #352(`a3ef2e1`) 머지.
- 머지 뒤 master 에서 `e2e-cd-pos` 를 `storeport_sha=<그때의 storeport main 전체 SHA>` 로 1회 실행. 실행 이름은 `e2e-cd-pos · storeport/<그 SHA>`, 기대값은 9 passed · 1 skipped. 21:50~22:00 · 23:50~00:00 WIB 는 피하기.

PR 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/352#issuecomment-7659816870
아래는 그 코멘트의 전문입니다.

---

R0-1213-J · fork #352 · APPROVE · blocker 0 · nit 1

**쉬운 말 3줄**
1. 앞선 리뷰의 blocker 3개가 모두 닫혔습니다. 고장을 일부러 넣어 직접 확인했습니다.
2. Hand over 의 해제 요청을 막으면 이제 시험 두 개(`m3-1129-c` · `m1-1129-e`)가 모두 빨강입니다. 고치기 전 시험은 같은 고장에서 둘 다 통과했습니다.
3. 전체 묶음은 최신 서버에서 9개 모두 통과했고, 마지막 커밋의 CI 도 초록입니다. 머지해도 됩니다.

## blocker 판정 (`a3ef2e1`)
| | 확인한 방법 | 결과 | 판정 |
|---|---|---|---|
| 1. rebase | master `00d4569` 와 비교 | 충돌 없음 · 이 PR 의 파일 12개만 · 스샷과 #351 변경 없음 | 닫힘 |
| 2. case1c 장바구니 잔류 | 결제 전 장바구니를 손님 화면에 남기고 실행 | 고치기 전 **실패** → 고친 뒤 **통과**. 장바구니가 없으면 고치기 전 시험도 통과하므로 원인은 잔류가 맞음 | 닫힘 |
| 3a. Hand over | 해제 요청을 막고 실행 (아래 표) | 두 시험 모두 빨강 | 닫힘 |
| 3b. loyalty-off 대기 | 코드 · 전체 묶음 | 15초 · 바로 위 주석("폴링은 최대 10초")과 맞음 · 통과 | 닫힘 |

**3a 상세** (`m3-1129-c` · `m1-1129-e` 두 시험의 결과가 같음)

| 넣은 고장 | 고치기 전 (`ca95f61`) | 고친 뒤 (`a3ef2e1`) |
|---|---|---|
| 없음 | - | 통과 |
| 해제 요청을 끊음 | **통과 (고장을 놓침)** | 빨강 · `hand-over.ts:11` 응답 없음 |
| 서버까지 안 보내고 `state: "pending"` 으로 가짜 응답 | - | 빨강 · `released` 가 아니라고 나옴 |

- 공통 함수 `helpers/hand-over.ts` 는 요청이 나갔는지만이 아니라 응답의 `released` 값까지 봅니다.
- 서버는 결제된 주문이면 항상 바로 `released` 를 줍니다(`request-cd-release/route.ts`). 그래서 이 확인이 누르는 시점에 따라 흔들릴 이유는 찾지 못했습니다.

## 전체 묶음 1회
Air · storeport main `624ea20` · exit 0 · **9 passed · 2 skipped** · 1.8분 · 실패 없음
- 건너뜀 2개는 원래 꺼져 있는 시험입니다(mutation · sequential 3-5).
- 알려진 제품 결함(화면 신호 유실 → 번호 입력 버튼 잠김)은 이번 실행에서 나타나지 않았습니다. 고쳐진 것은 아닙니다.

## CI
실행 49018449353 (`a3ef2e1` · storeport `3f8d996`): **초록 · 9 passed · 1 skipped**. 다른 러너 잡이 함께 돌고 load 가 12~14 인 상태에서 통과했습니다. lint · unit-tests · playwright 등 나머지 검사도 초록입니다.

## nit
1. PR 본문에 `npm run check:pr` 요약 블록이 없고(`CLAUDE.md` 규칙), CI 49018449353 이 아직 "대기 중"으로 적혀 있습니다.

## 머지 뒤 확인할 것
master 에서는 이 시험이 자동으로 돌지 않습니다. `e2e-cd-pos` 를 `storeport_sha=<그때의 storeport main 전체 SHA>` 로 직접 1회 실행하고, 실행 이름 `e2e-cd-pos · storeport/<그 SHA>` 가 9 passed · 1 skipped 인지 봅니다. 21:50~22:00 · 23:50~00:00 WIB 는 피해 주세요.

## 미검증
- 전체 묶음 반복 실행(1회만 돌림)
- 확인 도중 storeport main 이 `304cff5` 로 바뀌었습니다. 이 버전으로는 돌리지 않았습니다.
- `npm run check:pr` 로컬 실행
- iPad 실기기

---

## 실행 기록
- 환경: Air · 전용 포트 9300 · 8382 · 4621 · 전용 DB `test_meros_r0_1213j`. 상시 서버(8093~8098), iMac 러너, 개발/운영 DB 는 건드리지 않았습니다.
- 명령: `scripts/start-test-env.sh up` 사본(로그 폴더만 변경) → `npx playwright test --config=e2e/cd-pos/playwright.config.ts <스펙>`
- 고장은 임시 worktree 의 `helpers/url-proxy.ts` 에서 `request-cd-release` 요청만 가로채 넣었습니다. 커밋하지 않았습니다.

| 실행 | 로그 | 종료 코드 | 결과 |
|---|---|---|---|
| 전체 묶음 (수정 없는 `a3ef2e1`) | full | 0 | 9 passed · 2 skipped |
| Hand over 두 시험 · 고장 없음 | ctl | 0 | 2 passed |
| 같은 두 시험 · 요청 끊음 | new-abort | 1 | 2 failed |
| 같은 두 시험 · 가짜 응답 `pending` | new-fake | 1 | 2 failed |
| 고치기 전 두 시험 · 요청 끊음 | old-abort | 0 | 2 passed (고장을 놓침) |
| 고치기 전 case1c · 잔류 없음 | ctl-old-clean | 0 | 1 passed |
| 장바구니 남기기 → 고치기 전 case1c | residue3 → case1c-old2 | 0 → 1 | 1 failed (Welcome 이 15초 안에 안 뜸) |
| 장바구니 남기기 → 고친 case1c | residue4 → case1c-new2 | 0 → 0 | 1 passed |

- 잔류 확인은 두 번 했습니다. 첫 번째(residue1 · 2)는 제 임시 스펙이 엉뚱한 화면 이름을 기다려 실패했습니다. 고쳐서 장바구니가 손님 화면에 남은 것을 확인한 뒤 다시 돌렸고, 위 표는 두 번째 결과입니다.
- 로그: `/private/tmp/claude-501/s/230877513636/scratchpad/run/` (표의 이름 + `.log`). 임시 폴더라 재부팅 때 지워질 수 있습니다.
- 정리: 띄운 서버 · DB · 임시 worktree 2개를 모두 지웠습니다.

## 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
