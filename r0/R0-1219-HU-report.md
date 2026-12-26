R0-1219-HU · storeport #843 APPROVE · blocker 0 nit 1 · 본 head 67d4e79f29b61626d4351460615ad2f3223fa034
storeport #840 끝 커밋 APPROVE · blocker 0 nit 1 · 본 head a5db101a953da80bf9544f85bdea0b98d99d6b51

## 쉬운 말 결론
1. **정말 된다.** 결제 소식이 끝내 안 와도 돈을 낸 손님에게 "아직 안 내셨어요"가 가지 않는다. 정말 안 낸 손님에게는 간다. "초코라떼"는 이제 아무것도 담지 않고 매니저에게 넘어간다.
2. **안전하다.** 결제 회사가 답하지 않거나 모르는 답을 하면 보내지 않는다. 장바구니 닫기의 돈 판정은 전과 같다.
3. **둘 다 머지해도 된다.** 다만 알림을 봇에 잇기 전에, 안 내고 끝난 QR 에 진짜 결제 회사가 "끝남"이라고 답하는지 테스트 키로 한 번 봐야 한다.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/storeport/pull/843#pullrequestreview-6511822676 · 첫 줄 "판정: APPROVE"
- https://github.com/CuriocityDevAi/storeport/pull/840#pullrequestreview-6511822748 · 첫 줄 "판정: APPROVE"

## Kyu 확인 항목
- 돈: 지금 눌러 볼 것은 없다. 알림이 아직 봇에 이어지지 않아 손님에게 나가는 것이 없다.

## #843 에서 본 것
| 물음 | 결과 |
|---|---|
| 소식 없이 낸 장바구니 | 알림 안 감. 장바구니를 고쳐 지워진 QR 로 냈어도 "냈을 수 있다"고 답함 |
| 무응답 · 오류 · 모르는 답 | 모두 "냈을 수 있다"고 답함 |
| 묻는 수의 상한 20 | 장바구니를 합쳐서 셈. 20개가 다 무응답이어도 3.0초에 답함(봇은 5초 기다림) |
| 5분 기억 | 틀린 답을 오래 붙드는 길을 찾지 못함. 새 QR 을 띄우면 바로 새 답. 알림은 10분 뒤 다시 봄 |
| 장바구니 닫기 | 그대로 |

## nit
- #843: 손님이 글을 쓸 때 쓰는 물음도 결제 회사의 답을 최대 3초 기다린다. 답은 바뀌지 않는다.
- #840: `라떼 1잔이랑 초콜릿 2개 주세요` 는 되묻지 않고 매니저에게 간다. 잘못 담기지는 않는다.

## 돌린 것 (가짜 결제 회사 · 진짜 AI · WhatsApp · 결제 0 · 시험은 한 번에 하나)
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| #843 `bash scripts/it.sh m0-1219-fg` | 0 | 19/19 |
| #843 `bash scripts/it.sh r0-1219-ha` | 0 | 7/7 |
| #843 내가 더한 시험 (사본, 지움) | 0 | 5/5 |
| #843 결제 회사에 묻는 줄을 빼 봄 | 1 | 새 시험 7개 모두 실패(기대대로) |
| #843 두뇌 `npx vitest run remind paid` | 0 | 88/88 |
| #843 `tsc --noEmit` 두 앱 | 0 · 0 | 오류 0 |
| #843 commerce-core `pnpm lint` | 0 | 오류 0 · 경고 29 |
| #840 글 27가지를 넣어 봄 (사본, 지움) | 0 | 위 결론 |
| #840 두뇌 주문 관련 `npx vitest run` 13개 파일 | 0 | 686/686 |
| #840 두뇌 `tsc --noEmit` | 0 | 오류 0 |

- 로그(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/924916553324/scratchpad/fg.log` · `/private/tmp/claude-501/s/924916553324/scratchpad/ha.log` · `/private/tmp/claude-501/s/924916553324/scratchpad/probe.log` · `/private/tmp/claude-501/s/924916553324/scratchpad/mut.log` · `/private/tmp/claude-501/s/924916553324/scratchpad/p840.log` · `/private/tmp/claude-501/s/924916553324/scratchpad/v840.log`

## 미검증
- 진짜 결제 회사의 답.
- #840 을 화면으로 다시 걷기 · `order-book` 시험(이 커밋이 건드리지 않음).
- 두 PR 모두 base 가 묶음 가지라 CI 가 돌지 않았다.

코드는 고치지 않았다. 내가 만든 워크트리 둘은 지웠다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
