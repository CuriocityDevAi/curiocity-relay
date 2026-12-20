R0-1219-CV · relay #401 CHANGES · blocker 1 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 01d403c1e9c0aee5af730aceee7bc94b93ac08cc

## 쉬운 말 결론
1. **정말 되나 — 아직 아니다.** 이 가지로 가게 한 벌을 새로 켜고 걷기를 돌리니 5개 중 2개만 초록(① 재고 · ③ 같은 상품). ② ④ ⑤ 는 Wing 에서 "담기"가 안 되어 빨강 — 4번 돌려 4번 같음. 사람이 6초 기다렸다 누르면 담기는 되므로 제품보다 걷기가 너무 빨리 누르는 문제로 보인다(추정).
2. **안전한가 — 예.** 범위 밖 한 줄(코어 시험 파일 하나)은 시험 읽는 방법만 바꿔 실제 동작은 그대로 · 단위 시험 830 초록 · 헌장 합계 36 = main. Wing 값을 일부러 틀리면 걷기가 제대로 빨강이 된다.
3. **머지해도 되나 — 아직.** 걷기가 새 스택에서 연속 5/5 가 되게 고치고(누르기 전에 화면 준비를 기다리기) 로그를 붙이면 다시 본다.

## PR 리뷰
- 리포 · 번호 두 번 확인: `CuriocityDevAi/curiocity-relay` #401 (gh api base.repo.full_name · head sha 확인, 시작과 올리기 직전 모두 01d403c1e…)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/401#pullrequestreview-6433251111 (COMMENT · 첫 줄 `판정: CHANGES` — 같은 계정이라 REQUEST_CHANGES 거절됨)

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
| --- | --- |
| `bash scripts/sim-charter-check.sh --mode report` (head / main 9340afb4) | exit 0 · 36 / 36 |
| `cd sim && npm run test:unit` | exit 0 · 파일 64 · 830개 · 바닥 830 · 문제 0 |
| `SIM_UP_HOME=<scratch> SIM_UP_PORT=8590 SIM_CHANNEL=off node scripts/sim-up.mjs store on` | 첫 시도 exit 3(M3-1219-BL 이 one-shop 사용 중 · 남의 것 안 끔 · 3.5분 기다림) → exit 0 · 1분 |
| `node sim/core/walk/run.mjs sim/apps/one-shop --url http://127.0.0.1:8590/` | **exit 1 · 걷기 2/5** (② ④ ⑤ `coffee-in-cart` 5번째 `nav-cart-link has=1` → "Keranjang (0)") |
| 같은 명령 `--only 2-wing-order` | exit 1 · 같은 자리 |
| Playwright 직접(Wing 8387 americano · 6초 대기 후 담기) | KERANJANG (1) · "Sudah masuk keranjang." — 담기 자체는 됨 |
| `--only 3-same-goods` (그대로) | exit 0 |
| `--only 3-same-goods` (bread_wing_price → Rp 33.000 일부러 바꿈 · 뒤에 git checkout 으로 되돌림) | **exit 1** · 8번째 단계 빨강 — 값이 틀리면 빨강 확인 |
| `node scripts/sim-up.mjs store off` | exit 0 · 남은 프로세스 0 · 남은 포트 0 (8385–8388 · 8590 LISTEN 0) |

로그 · 사진: `~/.hub-runner/sim-walk/one-shop/2026-12-20T23-45-04-739Z/` (2-wing-order-01-RED.png 등) · `2026-12-20T23-46-57-373Z/`

## 범위 밖 한 줄 — 안전
`sim/core/walk/__tests__/run.test.mjs` 가 구성 어댑터를 `loadAdapter` 로 읽게(걷기 도구 main 과 같게). 시험 파일만 · 제품 · 코어 동작 변화 0 · 단위 시험 830 초록.

## 범용 5항
1 해당 없음(intake 안 씀) · 2 통과(설정의 모든 칸 · 가로 넘침 검사) · 3 해당 없음 · 4 해당 없음 · 5 통과(36 = main · 라벨 문자열 비교 없음).

## nit
1. ③ "가게 이름이 POS 와 Wing 에서 같다" 인데 POS 쪽 가게 이름은 안 봄.
2. not_yet `3-admin-change-on-wing` 에 값 바꾸는 단계가 없어 "옮기기만 하면 된다"가 안 맞음.
3. `values` 의 `${SIM_STORE_PORT:-8386}` 환경 변수 안 읽음(PR 리포트에 밝힘).

## 미검증
- ② ④ ⑤ 빨강의 원인 확정(걷기 경쟁 추정 · 제품 원인 여부는 미검증). M3 는 848x 포트 임시 수정 상태에서 5/5 였다 — 환경 차이 가능성 남음.
- `ds` 명령 자체(이 기계에 `ds` 없음) — 같은 실체인 `node scripts/sim-up.mjs store on|off` 로 대신 확인.

## Kyu 확인 항목
- `ds store on` 안내(`docs/plans/store-guide.md`): 켜기 · 다섯 칸 · 끄기 문구는 코드와 맞음. 7절 "시험을 직접 돌리려면"은 지금 head 로는 빨강이 나오니 고친 뒤 보기.

## 이연 순증감
새로 미룸 0 − 끝낸 미룸 0 = **0** (리뷰만 · 걷기 고침은 M3 쪽 CHANGES 로 돌려보냄).
