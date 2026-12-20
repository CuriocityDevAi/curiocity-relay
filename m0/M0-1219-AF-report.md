M0-1219-AF · relay #377 CHANGES · blocker 1 nit 3 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 81d6cbcd039c8c388f782474495e8eba78d5191e

**막힌 것 1개 — Kyu 만 풀 수 있다.** 어댑터 폴더에 실행 코드를 두는 예외(헌장 A5)를 Kyu 가 승인해야 CI 가 초록이 된다.

## 쉬운 말 결론

1. **정말 된다.** 진짜 Wing 을 따로 띄워 이 앞단으로 열어 보니 상품 고르기 → 담기 → QR(Rp 18.000)까지 갔다.
2. **전과 같고 안전하다.** 설계심 코어와 POS 쪽은 0줄 바뀌었고, 바깥(진짜 결제사 포함)으로 나간 요청은 0이다.
3. **아직 머지하면 안 된다.** 코드는 고칠 것이 없고, 위의 승인 하나가 남았다.

## Kyu 에게 물을 것

**Wing 어댑터 폴더(`sim/apps/wing`)에 실행 코드를 두는 것을 허락할까?**
- 허락하면: `manifest.yaml` 에 `allow_inline_code: true` 한 줄과 "나중에 코어로 끌어올릴 계획" 한 줄을 적는다. #377 · #378 · 일감 3 이 같이 풀린다. 대신 이 폴더 전체가 그 검사에서 빠진다.
- 허락하지 않으면: 앞단과 시작 명령을 둘 다른 자리를 정해야 하고, 계획서를 고쳐야 한다.
- 권고: 허락. 화면 확인이 빨라지고, 폴더 하나 안의 일이다.
- 알아 둘 것: 예전에 POS 쪽 PR #222 에서는 오케가 이 예외를 "인정하지 않음" 으로 정했다(`queue/m0/M0-1211-A.md`). 헌장은 Kyu 승인으로만 예외를 낸다고 적는다.

Kyu 확인 항목: 화면 변화 없음(아직 안 붙음).

## 판정 자리

- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/377#pullrequestreview-6428779875 (`curiocity-relay/pull/377` 맞음 · 같은 계정이라 COMMENT · 첫 줄 `판정: CHANGES`)

## 확인한 것

| 확인 | 결과 |
| --- | --- |
| CI | `charter` 실패(41 → 43) · `sim-unit` · `dup-gate` 통과 · `sim-e2e` 건너뜀 |
| #377 ↔ #378(`eb703df89`) 약속 | 어긋남 0 (포트 · 명령 인자 · `READY` 줄 · 시작 기록 · 환경 값) |
| 앞단 12가지(가짜 Wing) | 12가지 모두 `noindex` 있음 · 주소는 스크립트 안의 서버 주소만 바뀜 · 손님 자료(JSON)와 결제사 주소는 그대로 |
| 진짜 Wing 의 구운 스크립트 62개 | 1개만 바뀜 · 문법 깨짐 0 · 옛 주소 남음 0 |
| 진짜 Wing 걷기(크로뮴 · storeport `8122327`) | QR 까지 감 · 손님 화면 오류 0 · 셸에 레인 2개 · "연결 대기" 0 |
| 코어 · `scripts` · MEROS 어댑터 | 변경 0줄 |
| 승인 한 줄을 넣어 본 임시 복사본(#377 + #378) | A5 41 → 36(main 과 같음) · 스키마 검사 초록 |

일감 3(가짜 은행)은 아직 PR 이 없어 약속을 맞춰 보지 못했다.

**일감 4(`ds wing on`)**: `manifest.json` 을 그대로 쓸 수 있다. 포트를 바꾸려면 앞단 값도 같이 넘겨야 한다(nit 1).

## nit

1. `SIM_WING_COMMERCE_PORT` 를 바꾸면 앞단이 보는 서버 주소는 8386 · 8387 로 남는다.
2. 보던 사람이 중간에 끊으면 Wing 쪽 요청이 안 닫힌다.
3. `/store` 의 JSON 답에는 `noindex` 가 없다. 앞단을 안 거치는 길이고 화면은 아니다.

## 범용 5항

1. intake `app`: 해당 없음(쓰는 코드 없음)
2. 레인 수: 통과
3. 레인 3개 시험: 통과(코어 그대로 · 단위 시험 초록)
4. 단계 사진: 해당 없음(새 함수 없음)
5. 앱 이름: 통과(코어 0줄 · A4 로컬 0건). 합계가 는 것은 위 blocker 와 같은 건이다.

## 친 명령

| 명령 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 676개 통과 · 실패 0 |
| `node --test sim/apps/wing/__tests__/front.test.mjs` | 16개 통과 · 실패 0 |
| #377 + #378 합친 `node --test sim/apps/wing/__tests__/*.test.mjs` | 26개 통과 · 실패 0 |
| `bash scripts/sim-schema-check.sh --mode enforce` | 종료 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 로컬 합계 38(A5 38 · A4 0) |
| `boot.sh --port 8586 --wing-port 8587 --pg-port 8588 --front-port 8585 --ref 8122327` | 123초에 뜸 · 끈 뒤 종료 0 · 포트와 폴더 남은 것 0 |

상시 서버 · 실채널 · 러너 폴더 파일 · Air 설치본은 건드리지 않았다. 진짜 결제 · WhatsApp · LLM 호출 0. 리뷰용 워크트리는 지웠다.

**미검증**: Safari · Tailscale https 주소 · [돈 냈어요] 를 누른 뒤(일감 3).

이연 순증감: +2 (새로 미룬 것 2 = nit 1 · 2 · 끝낸 미룬 것 0)
