M0-1219-CN · storeport #733 APPROVE · blocker 0 nit 1 · 본 head 6778c7d79ac1f1c8afba5eb056ce4f9397a9b3c9

**쉬운 말 결론**
1. 정말 된다. 코드를 계속 요청하기, 틀린 코드 계속 넣기, 시간 지난 코드, 한 번 쓴 코드를 직접 해 봤고 모두 막혔다.
2. 안전하다. 아무것도 보내지 않고, 다시 돌려 본 온라인 주문 시험도 전과 같이 통과했다.
3. 머지해도 된다. 단, CI 의 heavy-mac-pos 가 아직 대기 중이라 초록이 된 뒤에 한다.

**Kyu 확인 항목**: 로그인 — 지금 볼 화면은 없다(발송 꺼짐).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/733#pullrequestreview-6443118666 (리포 storeport · PR 733 확인함)
- 같은 계정이라 승인 버튼이 막혀 COMMENT 리뷰로 올렸다. 본문 첫 줄 `판정: APPROVE`.

## 깨뜨려 본 것 (진짜 Postgres · 가짜 발송기 · 바깥 호출 0)
| 해 본 것 | 결과 |
| --- | --- |
| 같은 번호를 표기 5가지로 바꿔 서로 다른 로그인이 요청 | 1번만 보냄 · 4번 거절 |
| 틀린 코드 30개를 API 로 동시에 | 5번까지만 맞춰 보고 버림 · 그 뒤 맞는 코드도 거절 |
| 시간 지난 코드 | 거절 (유효 시간은 DB 시계로 300초) |
| 쓴 코드를 다시 | 거절 |
| 실제 발송 코드가 섞였나 | 없음. 발송기를 끼우는 서버 코드가 0곳 |

계획서 L3 줄과 5절(5분 · 5번 · 1분 · 하루 5번 · 해시 저장 · 시킨 로그인만)에 맞는다.

## nit 1 (L4 전에 고칠 것)
- Medusa 기본 부품(token)으로 이미 확인된 번호는, 우리 코드를 요청만 해도 "phone_code 로 확인됨" 으로 보인다. 줄의 부품 이름을 DB 에서 바꿔 놓고 재현했다.
- 지금은 token 코드를 전달하는 곳도 이 기록을 읽는 곳도 없어 뚫리지 않는다. 고칠 줄은 리뷰에 적었다.
- L4 는 남아 있는 기록이 아니라 이번 코드 확인이 성공한 것을 보고 번호를 적어야 한다.

## 돌린 것
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| TZ=UTC bash scripts/it.sh m1-1219-cn | 0 | 17/17 |
| TZ=Asia/Jakarta bash scripts/it.sh m1-1219-o-wing | 0 | 23/23 |
| npx jest src/modules/phone_code (TEST_TYPE=unit) | 0 | 3/3 |
| TZ=UTC bash scripts/it.sh zz-review-733 (리뷰용 임시 · 올리지 않음) | 0 | 4/4 |

- 합계 47/47.
- 로그: /private/tmp/claude-501/s/125980813578/scratchpad/ 의 m1-1219-cn.log · m1-1219-o-wing.log · unit.log · zz-review-733.log (임시 폴더)
- CI (22:25 WIB): heavy-mac-pos 대기 · heavy-cloud 2개는 건너뜀 · 나머지 초록.
- 미검증: 진짜 WhatsApp 발송 · 운영 서버 · 전체 시험.
- 코드 수정 0 · PR 가지에 push 0 · 리뷰용 워크트리는 지웠다.

이연 순증감: +1 (새로 미룬 것 1 = nit 1 − 끝낸 미룬 것 0)
