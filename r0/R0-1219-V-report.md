R0-1219-V · storeport #631 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 58877c90976e648f5700bb1b912aecffe401e653

**쉬운 말 결론**
1. 정말 되나: 됩니다. 고치기 전에는 가짜 호출 한 번에 가짜 결제와 환불이 45,000원씩 남았고, 이제는 주소를 27가지로 바꿔 불러도 아무것도 안 남습니다.
2. 전과 똑같은가/안전한가: 온라인 결제 알림은 전과 같이 주문 1개를 만들고, POS QRIS 시험도 모두 통과합니다. 지금 쓰는 다른 결제 수단이 막히는 일도 없습니다.
3. 머지해도 되나: 코드는 됩니다. CI 의 `heavy-mac-pos` 가 아직 도는 중이니 초록이 된 뒤에 머지하면 됩니다.

Kyu 확인 항목: 화면 변화 없음.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/631#pullrequestreview-6425851396 (올리기 전과 뒤에 리포 · 번호 · head 확인함)
- COMMENT 리뷰이고 본문 첫 줄은 `판정: APPROVE` 입니다.

## [REQ] 확인
| 항목 | 결과 |
| --- | --- |
| 1. 같은 가짜 호출, main(`9012583`) | 200 · 결제 1 · 캡처 1 · 환불 1 |
| 1. 같은 가짜 호출, head | 404 · 9초 뒤에도 결제 0 · 캡처 0 · 환불 0 · 결제 세션 그대로 |
| 2. 주소 꼴 · 방식 27가지 | 장부에 남은 것: main 5가지, head 0 |
| 3. S4 정상 알림 1건(가짜 호출 바로 뒤) | 주문 1 · 결제 1 · 환불 0 (main 과 같음) |
| 3. POS QRIS | 7파일 77/77 |
| 4. Xendit 에 등록할 주소 | PR 본문에 `/hooks/payment/xendit` 로 있음. 전체 주소는 `docs/runbooks/xendit-webhook-setup.md` 2절. 닫은 주소와 겹치지 않음 |

- 커밋에 진짜 비밀값 0 · 마이그레이션 0 · 진짜 결제, 메시지, LLM 호출 0(Xendit 호출은 시험이 가로챔).

## 다음 일감으로 (nit 2)
1. Xendit 대시보드에 실제로 적힌 주소는 아직 아무도 못 봤습니다. 배포 전에 Payment Status 와 Unified Refunds 두 칸이 `/hooks/payment/xendit` 로 끝나는지 봐야 합니다(M1 리포트의 미검증에도 있던 것).
2. (새로 미룸) 나중에 Midtrans 를 붙이면 서명을 확인하는 알림 주소를 따로 만들어야 합니다. 기본 주소는 이제 닫혀 있습니다.

## 시험 합계
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `bash scripts/it.sh zz-r0-probe` (비교 시험 4개 · 리포에 안 넣음) | main 0 · head 0 | 위 표 |
| `bash scripts/it.sh m1-1219-` | 0 | 15/15 (S4 주문 확정 11 · 이 PR 4) |
| `bash scripts/it.sh qris` | 0 | 77/77 |
| `pnpm test` (단위) | 0 | 1170 통과 · 1 건너뜀 |
| `npx tsc --noEmit` | 0 | 오류 0 |

- 로그(이 맥에만 있음): `/private/tmp/claude-501/s/543600611878/scratchpad/` 의 `probe-main.log` · `probe-head.log` · `mine.log` · `qris.log` · `unit.log` · `tsc.log`
- CI(12-20 02:26 WIB): 5개 통과 · `heavy-cloud` 건너뜀 · `heavy-mac-pos` 도는 중.
- 미검증: `heavy-mac-pos` 결과 · 배포된 서버 · 진짜 Xendit 알림 · QRIS 와 무관한 나머지 통합 시험.

이연 순증감: +1 (새로 미룬 것 1 − 끝낸 것 0)
