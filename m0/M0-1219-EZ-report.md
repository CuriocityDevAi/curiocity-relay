M0-1219-EZ · storeport #807 APPROVE · blocker 0 nit 3 · 본 head 33e8bcad76cd627e57f3adeee3ba43cdc24bf6dc

## 쉬운 말 결론
1. 정말 되나: 됩니다. 끄면 다음 글, 쓰던 답, 예약된 답, Wing 상담창, 규칙 답, 주문 링크가 모두 멈추고 사람에게 갑니다.
2. 안전한가: 직원과 로그인 안 한 사람은 못 끕니다. 서버를 다시 켜도 꺼진 채이고, 다시 켜면 설정은 그대로입니다.
3. 머지해도 되나: 됩니다. 다만 GitHub 검사 둘(heavy-mac-cd · heavy-mac-pos)이 리뷰를 올린 00:16 WIB 에 아직 도는 중이라, 초록이 된 뒤에 합쳐 주세요.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/807#pullrequestreview-6509323638 (`storeport/pull/807` 확인함)
- 같은 계정이라 COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE` 입니다.
- 일감에는 가지가 `M1-1219-FC` 로 적혀 있으나 실제 가지는 `M1-1219-EZ` 입니다. PR 번호와 head 는 일감과 같습니다.

## nit 3 (머지를 막지 않음)
1. 답 파일 없이 켠 연습용 관리자 서버에서는 Wing 이 멈추지 않는데 화면은 멈춘다고 말합니다(실측). 사람이 켜는 설계심 레시피는 두 서버에 같은 파일을 주므로 blocker 로 보지 않았습니다. 고칠 한 줄은 리뷰에 있습니다.
2. 꺼진 동안 옛 설정으로 되돌리면 봇도 함께 켜집니다(실측). 지금 그 문을 부르는 화면은 없습니다. 되돌리기 화면을 만들기 전에 고쳐야 합니다.
3. 보내기 바로 직전의 아주 짧은 순간에 끄면 그 한 통은 나갈 수 있습니다(코드로만 봄, 재현 안 함).

## Kyu 확인 항목
- 상담봇: 직접 켠 설계심에서 [봇 끄기]를 누른 뒤 Wing 상담창에 글을 써서 "직원에게 전했다"는 글이 나오는지 봐 주세요.

## 실측 증거 (시험은 하나씩 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 모두 종료 코드 0)
| 명령 | 합계 |
| --- | --- |
| brain `npx vitest run tests/admin-api.test.ts tests/serve-admin.test.ts tests/web-chat.test.ts` | 233 통과 |
| brain `npx vitest run tests/late.test.ts tests/rule-answer.test.ts tests/order-link.test.ts` | 235 통과 |
| admin `npx vitest run tests/frame.test.tsx` | 26 통과 |
| 따로 쓴 시험(끈 뒤 · 도중에 끔 · 켜 둔 대조 · 동시에 누름 · 되돌리기 · Wing 재시작 · 파일 없음) | 12 통과 |

- 따로 쓴 시험은 커밋하지 않았습니다.
- 코드 수정 0 · PR 가지 push 0 · 진짜 AI · WhatsApp · 결제 호출 0. 시험용 워크트리는 지웠습니다.

## 미검증
- 전체 시험(저자의 push 훅 기록만 봄) · 실제 브라우저 · 도는 설계심 · 진짜 AI / WhatsApp.

## 이연 순증감
- +3 (새로 미룬 것 3: 위 nit 셋 · 끝낸 것 0)
