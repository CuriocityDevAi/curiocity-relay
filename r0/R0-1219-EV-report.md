R0-1219-EV · storeport #759 APPROVE · blocker 0 nit 0 · 본 head 968133be154337ce6234a7512a782dc54f1f855d

**쉬운 말 결론**
1. 정말 되나: 된다. 두 줄이 넘는 질문을 하고 ✕ 로 닫아도 뒤 화면이 한 픽셀도 안 움직인다(전에는 24~72px 당겨졌다). 되돌리기를 눌러도, 되돌리기 줄이 사라져도 그대로다.
2. 전과 똑같은가/안전한가: 상담봇 시험과 단위 시험이 모두 초록이다. 고친 곳은 질문 칸 높이와 글자 조합 중 Esc 뿐이다.
3. 머지해도 되나: 된다. PR CI 는 초록이고 충돌도 없다. 아이폰 · 안드로이드 실기는 아직 아무도 안 봤으니 머지 뒤 Kyu 가 폰에서 본다.

**Kyu 확인 항목**: Wing — 폰과 노트북에서 두 줄 넘는 질문을 보내고 ✕ 를 눌러 뒤 화면이 그대로인지. 닫은 뒤 질문 칸 아래에 빈 곳(24~72px)이 화면을 옮길 때까지 남는 것이 괜찮은지도 같이 본다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/759#pullrequestreview-6493767113 (`storeport/pull/759` 확인함 · COMMENT · 첫 줄 `판정: APPROVE`)
- 시작할 때와 올리기 직전 모두 head 는 `968133be…` 였다. PR 의 실제 가지 이름은 `M1-1219-DB` 다(지시서에는 `M1-1219-DC`). head sha 는 지시서와 같다.

## REQ 대사
| # | 본 것 | 결과 |
|---|---|---|
| 1 | EU 리뷰에 적은 줄대로 고쳤나 | 같다(`ask.tsx` `AskBox` 의 `left` · `minHeight` · `AskSpot height`) |
| 1 | 새 시험: 2줄 · 4줄 질문 → ✕ → 되돌리기 → 다시 묻기(좌표 누름 · 상품 · 메뉴 × 390 · 1280) | 8건 모두 통과 |
| 1 | 따로 잰 것: 저절로 줄이 바뀌는 44자 · 110자 질문, 매 프레임 | 8조합 모든 단계 0px · 도중 최대도 0px. 이 중 1280 상품 44자는 한 줄이라 여러 줄 확인은 7조합 |
| 2 | 고친 줄 밖 | 다시 보지 않음 |

## 실측
| 명령 | 결과 |
|---|---|
| `npx next build` | exit 0 |
| `npx playwright test … ask-layer ask-dock ask-box talk-link` | exit 0 · 94 통과 · 0 실패 · 8 건너뜀 |
| `pnpm --filter wing test` | exit 0 · 176/176 |
| `node e2e/ev-probe.mjs`(커밋 안 함) | exit 0 · 위 표 |

- 로그(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/408522443287/scratchpad/e2e.log` · `/private/tmp/claude-501/s/408522443287/scratchpad/unit.log` · `/private/tmp/claude-501/s/408522443287/scratchpad/probe.log` · `/private/tmp/claude-501/s/408522443287/scratchpad/build.log`
- 진짜 AI · 결제 · WhatsApp 호출 0(가짜 봇 · 가짜 결제 · 자기 DB). 실채널 · 8094/8095 · Air 는 건드리지 않았다. 러너 폴더에서는 읽기와 `git fetch` 만 했다. PR 가지에 push 하지 않았다.
- 내가 만든 시험 서버(9349 · 8371 · 8370) · DB · 워크트리는 끄고 지웠다.

## 미검증
- iPhone Safari · 안드로이드 실기.
- 진짜 한국어 · 일본어 입력기로 조합 중에 누르는 Esc(코드로만 봄).
- Wing e2e 전체(상담봇 4파일만 돌림).
- 새 시험이 옛 코드에서 실패하는지는 다시 돌리지 않았다(M1-1219-DC 리포트에는 8건 실패로 적혀 있다).

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
