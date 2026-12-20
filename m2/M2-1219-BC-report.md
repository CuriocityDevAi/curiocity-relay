M2-1219-BC · storeport #676 · head 1411a8af · 통과 기준 2/2 · 스샷 2 · charter 36 그대로(relay 안 건드림 · 다시 재지 않음) · CI 아직 안 끝남

## 쉬운 말 결론
1. Wing 으로 들어온 픽업 주문은 관리 화면 Orders 목록에 "Thu 24 Dec · 13:00–15:00 · PIM 3" 처럼 날짜 · 시간대 · 매장이 나온다.
2. 손님이 취소한 픽업은 빨간 "Pickup canceled" 로 나온다. POS 주문 줄은 전과 같다.
3. 남은 것은 CI 초록과 R0 승인이다. 머지는 하지 않았다.

PR: https://github.com/CuriocityDevAi/storeport/pull/676 (실화면 스샷은 본문에 있다)
볼 화면: 관리 화면 → 왼쪽 메뉴 Orders → Fulfillment 칸

## CI (22:26 기준)
markers-and-forbidden pending · check pass · changes-filter pending · route pending
실패는 없고 나머지는 대기 줄에 있다. 초록인지는 오케가 머지 전에 확인해야 한다.

## 통과 기준
| 기준 | 결과 | 근거 |
| --- | --- | --- |
| Wing 주문에 픽업 날짜 · 시간대 · 매장 | 통과 | 새 DB 에서 Wing 화면으로 가짜 결제한 주문 8건(취소 2건 포함)을 진짜 관리 화면에서 읽어 API 답과 견줌 |
| POS 주문은 그대로 | 통과 | POS 처럼 만든 주문 1건에 픽업 글 없음 · 단위 시험. 관리자 API 로 만든 주문이고 **POS 앱으로 판 주문은 미검증** |

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `pnpm run check:pr` (첫 커밋 dadd6b52) | 종료 코드 0 · PASS 5 FAIL 0 · 단위 1195 통과 1 건너뜀 |
| push 훅의 단위 시험 (head) | commerce-core 1195 통과 1 건너뜀 · push 성공 |
| typecheck · lint (head 의 코드) | 오류 0 · 0 |
| `admin-smoke.spec.ts` Screen 1 (head 의 코드) | 6/6 (새 시험 1) |
| `route.unit.spec.ts` | 15/15 (새 시험 2) |
| Wing `qris` · `cancel` 걷기 시험 (1280) | 11/12. QR 만료 시험 1개가 첫 번에 실패, 혼자 다시 돌려 통과(부하 탓은 추측) |
| 관리 화면 확인 | 9줄 · 브라우저 오류 0 · 바깥 요청 0 |

진짜 결제 · WhatsApp · AI 호출 0. 시험 서버(9329)는 껐고 시험 DB 는 지웠다.

## 선택 3줄
- 선택지: A 픽업 칸을 새로 만들기 · B Fulfillment 칸 안에 넣기
- 채택: B
- 이유: POS 만 쓰는 매장에는 빈 칸만 늘고, 좁은 화면에서 표가 더 밀린다

## 알릴 것
- 발부에 적힌 두 파일 말고 시험 파일 2개(`route.unit.spec.ts` · `admin-smoke.spec.ts`)와 스샷 2장을 더했다.
- push 는 두 번 했다(중간 1 · 끝 1). 발부의 "30분 안에 중간 push" 와 "끝에 한 번" 이 서로 달라 앞의 것을 따랐다.
- 상한 60분을 넘겼다. 관리 화면을 띄우는 설정을 내가 잘못 잡아 다시 띄웠고, push 훅과 CI 를 기다렸다.
- `medusa develop` 으로 띄운 관리 화면이 이 워크트리에서 열리지 않았다(`nav-hide.tsx` 변환 오류 · 이 PR 이 안 고친 파일). 구운 서버로는 열린다. main 에서도 그런지는 미검증.

## 다음 일감으로
- 9b(계획서에 이미 있음): POS 앱 목록의 픽업 표시. 주문 metadata 의 `pickup_date` · `pickup_window` 를 읽으면 된다.
- 새로 찾음: Orders 목록의 Payment · Fulfillment 칸이 결제된 주문도 "—" 로 나온다. 이 PR 이 안 고친 조회 파일(`workflows/_shared/steps/list-pos-orders.ts`) 쪽이라 손대지 않았다.

이연 순증감: +1 (새로 미룸 1 = Payment · Fulfillment 칸 "—" / 끝낸 미룬 것 0)
