M3-1219-BK · relay #401 · head 01d403c1e · 걷기 5/5 초록 · 아직 안 됨 4 · 안내 · CI 초록

## 쉬운 말 결론
1. **POS 와 Wing 이 한 DB 로 이어진 것을 이제 시험이 매번 확인한다.** 새로 켠 가게 한 벌에서 다섯 걷기가 모두 초록이었다: POS 에서 케이크를 팔면 남은 수가 6 → 5 · Wing 주문이 POS 주문 목록에 · 상품 · 값 · 가게 이름 Soopsok Sweets 같음 · 하루 수량 0 이면 Wing 날짜 막힘 · 같은 번호면 Wing 에 다른 이름을 적어도 POS 는 Sim Guest.
2. **제품이 아직 못 하는 4가지는 초록으로 꾸미지 않고 "아직 안 됨" 으로 따로 적었다**: Wing 화면에 남은 수 없음 · POS 에 픽업 날짜 없음 · 관리 화면 변경이 Wing 에 안 나옴 · 손님 요약 500.
3. Kyu 안내 `docs/plans/store-guide.md` 를 썼다(켜기 · 다섯 칸 · POS 에서 팔고 Wing 에서 보기 · 은행 칸 · 끄기 · 이름을 바꿀 때 번역도 바꾼다).

## 첫머리에 밝힐 것 (범위 밖 · 못 고친 것)
- **범위 밖 한 줄을 고쳤다**: `sim/core/walk/__tests__/run.test.mjs` — 구성 어댑터를 `sim.config.json`(apps 비어 있음) 대신 `loadAdapter` 로 읽게(걷기 도구와 같게). 안 고치면 one-shop 에 walks.json 을 넣는 순간 이 코어 시험이 빨강(실측: "칸 'pos' 이 설정에 없음"). 시험 파일만 · 열린 PR 과 겹침 0(확인함). 리뷰가 거절하면 코어 주인이 고칠 일.
- 같은 원인이 `sim/core/shell/__tests__/screen-names.test.mjs` 에도 있다(구성 어댑터의 `go` 주소를 "알 수 없는 화면" 으로 봄). 코어를 더 안 고치고 걷기에서 `go` 를 빼고 누르며 가게 했다 → **다음 일감으로**.
- 걷기 도구가 `<img>`(alt 빈 것)를 잡을 자리가 없어 **Wing 사진은 기계로 못 본다** — 사진(shot)으로만 확인(3-same-goods-03-wing-goods.png). 다음 일감으로.
- 걷기는 **막 켠 DB 에서 차례대로** 돌아야 한다(① 이 남은 수 6 을 보고 ③ 첫 단계가 5 를 본다). 안내에 적음.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
| --- | --- |
| `SIM_UP_PORT=8490 SIM_CHANNEL=off … node scripts/sim-up.mjs one-shop on` (= `ds store on`, own-stack · 포트 848x 로 옮긴 임시 수정 · 커밋 안 함) | exit 0 · 22초~1분 |
| `node sim/core/walk/run.mjs sim/apps/one-shop --url http://127.0.0.1:8490/` (새 DB · 마지막 판) | exit 0 · **걷기 5/5 · 사진 18장** |
| 첫 판(고치기 전) | 0/5 — 모두 걷기 쪽 자리 지정 문제(영수증 뒤 탭 가림 · 목록 두 벌 · 은행 단추 이름) → 고침 |
| `node scripts/sim-up.mjs one-shop off` | 남은 프로세스 0 · 남은 포트 0 (8485–8490 LISTEN 0 확인) |
| `cd sim && npm run test:unit` | 초록 · 파일 64 · 830개 · 문제 0 (바닥 814 → 830) |
| `bash scripts/sim-charter-check.sh --mode report` | 36 (main 36 · 중간에 38 이 되어 고침) |
| CI #401 | charter · dup-gate · sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

로그 · 사진: `~/.hub-runner/reports/m3/M3-1219-BK/walk-final.log` · 같은 폴더의 `*.png` 18장.

## 내기 전에
- 일부러 Wing 쪽 값을 바꿔 빨강이 되는지: **해 봄** — Wing 값 기대를 Rp 33.000 으로 바꾸니 ③ 빨강("Received 05CroissantRp 32.000+"). 되돌림.
- ⑤ 가 거짓 초록이 아닌지: 처음엔 Wing 에 "Sim Guest" 를 그대로 적어 증명이 약했다 → "Nama Lain" 으로 적고 POS 에 Sim Guest 가 보이고 Nama Lain 은 없음을 검사로 넣음. 초록.
- 다른 허브 스택이 같은 포트에: **해 봄** — M1-1219-BT 가 one-shop 을 8386 에 띄우는 중이라 우리 켜기가 거절됨. 남의 것은 끄지 않고(화면은 읽기만) 끝날 때까지 기다린 뒤 848x 로 켰다.

## 선택지
- A `not_yet` 을 빨강 걷기로 / B "옛 값이 보인다" 로 초록 / **C 걷지 않는 `not_yet` 칸 + 시험으로 정직성 확인(채택)** — A 는 늘 빨강, B 는 꾸민 초록.

## 범용 5항
1 해당 없음(intake 안 씀) · 2 통과(설정의 모든 칸을 시험이 돌고, 걷기 도구가 사진마다 모든 칸 보임 · 가로 넘침 0) · 3 해당 없음 · 4 해당 없음(새 함수 없음) · 5 통과(합계 36 = main · 칸 이름 설정에서 읽음).

## 다음 일감으로
- 코어 시험 두 개(`run.test.mjs` 는 이번에 고침 · `screen-names.test.mjs` 남음)가 구성 어댑터를 `loadAdapter` 로 읽게.
- 걷기 도구에 사진(img) 자리 · 시나리오 values 의 `${SIM_STORE_PORT}` 가 환경 변수를 안 읽음(다른 포트로 켜면 시작 기록을 못 찾음 — 이번엔 임시 수정으로 돌림).
- Wing 목록에 케이크가 번역 이름(Kue Cokelat (Utuh)) 대신 영어로 보임(관찰만 · 미검증).
- Wing 상품 화면에 남은 수 표시(새 제품 일감).

## 이연 순증감
새로 미룸 3(screen-names 시험 · img 자리 · values 환경 변수) − 끝낸 미룸 1(계획서 일감 6) = **+2**.
