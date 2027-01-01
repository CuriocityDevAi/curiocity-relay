R0-1219-MR · storeport #1078 APPROVE · blocker 0 nit 4 · 본 head be44bae43845af76554a3db3eb8b44becd0426f6

## 쉬운 말 결론
1. 정말 되나: 된다. 초대는 한 번 · 15분만 통하고, 업체가 [맞아요] 를 눌러야 보낼 곳이 된다. 지우면 DB 의 표와 로그에 텔레그램 번호가 없다.
2. 안전한가: 그렇다. 전화번호를 받지 않고, 다른 업체 · 다른 매장의 폰은 보거나 지울 수 없다. 아직 아무에게도 보내지 않으며, 돌려 본 기존 시험은 모두 초록이다.
3. 머지해도 되나: 된다. 다만 대수가 아직 **3대로 박혀 있어** Kyu 의 "admin 에서 설정 · 기본 1대" 와 다르다. M2-1219-JO 가 고칠 줄을 리뷰에 적었다.

Kyu 확인 항목: 상담봇 — 지금 눌러 볼 화면은 없다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/1078#pullrequestreview-6581849002 (`storeport/pull/1078` 맞음 · 같은 계정이라 COMMENT, 첫 줄 `판정: APPROVE`)
- head 는 시작할 때와 올린 뒤가 같다. base 는 그사이 `62412a2a`(#1072 포함)로 나아가, 합친 나무에서 시험했다(충돌 없음 · push 하지 않음).

## JO 에게 알림 (대수)
- 박힌 곳: `apps/careagent-brain/src/staff-phones/index.ts:12` · `:119`, `src/admin-api/staff-phones.ts:74` · `:87`, 시험 `:176`, README `:518`
- 계약도 처음 값과 윗값이 3이다: `packages/careagent-contracts/src/store-broadcast.ts:83`
- 매장마다의 대수를 읽는 `phonesOf` 는 이미 base 에 들어와 있어 바로 쓸 수 있다.
- 정할 것: 대수를 이어진 수보다 낮추면 이미 이어진 폰을 어떻게 할지. 지금 코드로는 계속 받는다.

## nit 4
1. 직원이 시작했는데 업체가 [맞아요] 를 누르지 않으면, 텔레그램 번호와 이름이 지울 때까지 남고 자리도 차지한다.
2. 이름에 보이지 않는 특수 글자(NUL)를 넣으면 422 가 아니라 500 이다. 값은 새지 않는다.
3. 지난 초대의 직원 이름은 그 업체의 장부를 다음에 열 때 지워진다(PR 에 적혀 있음).
4. 없는 매장 번호로도 초대가 된다(PR 에 적혀 있음).

## 돌린 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/staff-phones.test.ts` | 0 | 13/13 |
| `npx vitest run` admin-api · postgres-store · money · serve-migrate · serve-admin · serve-config-cli · db-guard | 0 | 270/270 |
| 리뷰용으로 따로 만든 시험(027 되돌리기 · DB 서버 로그 · 지우기와 [맞아요] 동시) | 0 | 3/3 |
| `npx tsc --noEmit` | 0 | 오류 0 |

- migration 번호: 원격의 최근 가지 150개에서 027 이상을 쓰는 것은 이 PR 뿐이다.
- 바깥 호출: 새 코드에 부르는 곳 0. 진짜 AI · 결제 · 메시지 0.
- 미검증: 진짜 텔레그램(일감 12) · 두뇌 시험 전체 · PR 이 말한 "일곱 군데 망가뜨리기"의 재현.
- 이미 뜬 DB 백업에는 지운 값이 남을 수 있다(PR 에 적혀 있음).
- 코드 수정 0 · PR 가지에 push 0 · 리뷰용 worktree 는 지웠다.

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0. 대수는 이미 M2-1219-JO 의 일감)
