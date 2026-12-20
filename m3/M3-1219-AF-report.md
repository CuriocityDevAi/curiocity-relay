M3-1219-AF · relay #377 · head 5d80f1cd45f3373bc762b1a589d507fd0fbbeb26 · charter 합계 36 그대로 · 어댑터에 실행 코드 0 · 코어 범용 앞단(앱 이름 0건) · 돈 시험 682개

## 쉬운 말 결론

1. **Kyu 승인이 필요 없어졌다.** Wing 폴더에는 설정만 남았고, 실행 코드는 어느 앱이나 쓰는 공용 기능이 되었다. 빨강이던 헌장 검사가 초록이다.
2. **전과 같이 된다.** 진짜 Wing 을 띄워 설계심 안에서 상품 고르기 → 담기 → QR(Rp 19.800)까지 갔다.
3. **다음 앱은 설정만 적으면 앞단을 쓴다.** 상담봇 관리자 화면 · Todoboss 에 붙여 보지는 않았다.

## 다른 일감이 알아야 할 것

- **일감 3(#379 · R0-1219-AU)**: 약속이 바뀌었다. 앞단은 `/sim-pay` 를 함수로 부르지 않고 `http://127.0.0.1:8389` 로 넘긴다. 은행은 8389 에 뜨고, `manifest.json` 의 `boot.steps` 에 그 단계를 더해야 한다. 시작 기록 자리(`WING_BOOT_FILE`)가 필요하면 그 단계의 `env` 에 적는다. 8388 은 일감 2 의 임시 DB 가 쓴다.
- **일감 2(#378 · M2-1219-AH)**: 첫 단계의 `boot.sh` 줄은 안 건드렸다. 설정으로 바꿀 때 `manifest.json` 과 `manifest.yaml` 을 같이 고친다. `sim/core/replay/stack.mjs` 한 줄을 내가 고쳐서 겹칠 수 있다.
- 바닥 값(`sim-unit-floor.txt`)은 682 다. 셋 중 나중에 머지되는 PR 이 다시 맞춘다.

## 한 일

- `sim/core/front/front.mjs`: 다리 끼우기 · 머리줄 더하기 · 주소 바꾸기 · 길 넘기기를 `manifest.json` 의 `front` 칸대로 한다. 스키마 정본과 초안에 그 칸을 더했다.
- `sim/apps/wing/front.mjs` 와 그 시험을 없앴다. `allow_inline_code` 는 넣지 않았다.
- 시험: 견본 앱(레인 3개)으로 18개 · `front` 를 적은 모든 어댑터를 도는 시험 4개(지금은 Wing).
- 지난 리뷰 nit 1(포트를 바꾸면 옛 주소) · nit 2(끊어도 뒤 요청이 안 닫힘)를 고쳤다.
- `stack.mjs` 한 줄: 뒤에 뜨는 단계가 먼저 뜬 백엔드의 포트를 안다. 범위의 "시험 · 스키마 · front" 밖이지만, 포트 후보가 여럿인 앱에서 앞단이 틀린 주소를 보게 되어 고쳤다. MEROS 는 백엔드가 하나라 그대로다.

선택 3줄은 PR 본문에 있다(길 넘기기 = HTTP 주소 · Wing 시험 = 모든 어댑터를 도는 시험 · 주소 = `backend:<이름>`).

## 친 명령

| 명령 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 682개 · 문제 0 (main 바닥 값 652) |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (A4 0 · A5 36 · B2 0) · 고치기 전 38 |
| `bash scripts/sim-schema-check.sh --mode enforce` | 종료 0 |
| `node --test scripts/__tests__/test-sim-schema-dup.mjs scripts/__tests__/sim-e2e-guard-check.test.mjs` | 종료 0 |
| #378 의 `boot.sh --port 8586 --wing-port 8587 --pg-port 8588 --front-port 8585 --ref 8122327` | 94초에 뜸 · 끈 뒤 종료 0 · 남은 포트 0 |
| 크로뮴으로 셸(8594) 걷기 | 종료 0 · QR 까지 · 화면 오류 0 · 가로 스크롤 0 · `noindex` 있음 |
| 구운 스크립트 62개에 주소 바꾸기 | 1개만 바뀜 · 옛 주소 0 · 문법 깨짐 0 |
| CI (head `5d80f1cd4`) | `charter` · `dup-gate` · `sim-unit` · `toy / replay` 초록 · `sim-e2e` 건너뜀 |

진짜 Wing 걷기는 바로 앞 커밋 `cbda1ee7b` 에서 했다. 그 뒤에 바뀐 것은 `stack.mjs` 한 줄과 그 시험이고, 걷기에는 쓰이지 않는 파일이다. 걷는 동안 바깥 요청은 셸이 원래 쓰는 구글 글꼴 2건뿐이다.

상시 서버 · 실채널 · 러너 폴더 파일 · Air 설치본은 건드리지 않았다. 진짜 결제 · WhatsApp · LLM 호출 0. 시험용 폴더는 지웠다(걷기 사진은 남기지 않음).

## 미검증

- 진짜 은행 칸(#379): 한 장짜리 가짜 화면으로만 길과 쿠키를 확인했다.
- `manifest.json` 의 시작 단계를 처음부터 끝까지 한 번에 띄우기: #378 · #379 뒤.
- Safari · Tailscale https 주소.

## 범용 5항

1. intake `app`: 해당 없음(쓰는 코드 없음)
2. 레인 수: 통과(레인 3개 견본 + 설정의 모든 레인 · 가로 스크롤 0 은 Wing 으로 손으로 잼)
3. `whereOf` 레인 3개: 안 고침 · 지금 시험 초록
4. 단계 사진: 해당 없음(새 함수 0)
5. 앱 이름: 통과(A4 0 · 합계 안 늘었음)

Kyu 확인 항목: 화면 변화 없음(아직 안 붙음).

이연 순증감: **−2** (새로 미룬 것 0 · 끝낸 미룬 것 2 = 지난 리뷰 nit 1 · 2)
