M0-1219-JE · storeport #1071 APPROVE · blocker 0 nit 5 · 본 head 4881042bba17e4dafa77d57b965525379ab84769

## 쉬운 말 결론

1. 정말 된다. 환불을 보낸 뒤 서버가 꺼지거나 답이 안 와도, 다시 누르면 먼저 보낸 환불을 찾아 이어서 적는다. 고침을 일부러 되돌리니 시험이 떨어져, 시험이 실제로 지키는 것도 확인했다.
2. 계산대의 Refund · Return · Void 금액은 전과 같다. 관련 통합 시험 207개가 모두 통과했고 옛 기대 금액은 바뀌지 않았다.
3. G-next 로 머지해도 된다. 다만 자동 환불(일감 3)을 잇기 전에 아래 "일감 3 전에" 두 가지를 풀어야 한다.

- Kyu 확인 항목: Wing — 이번에 눈으로 볼 화면 변화 없음.

## 일감 3 전에

- **고정 번호가 두 PR 에서 서로 다르다.** #1071 과 #1070(환불 장부)이 다른 앞말을 쓴다. 장부 줄에 적힌 번호 하나만 쓰도록 맞춰야 한다.
- **같은 번호를 Xendit 이 하나만 받는지는 문서에 없다.** 켜기 전 소액 실험 때 같이 확인해야 한다.

나머지 nit 셋(드문 기록 실패 때의 한계 · 고정 번호 길의 "모름" 표시 · 호출마다 10초)은 PR 리뷰에 적었다.

## 리뷰 주소

- https://github.com/CuriocityDevAi/storeport/pull/1071#pullrequestreview-6581489839
- 올리기 전과 뒤에 리포(`CuriocityDevAi/storeport`)와 번호(#1071)를 확인했다. 리뷰가 붙은 커밋도 위 head 와 같다.
- 같은 계정이라 승인 단추는 막혔다. COMMENT 리뷰의 첫 줄에 `판정: APPROVE` 로 적었다.

## 실측 (시험은 한 번에 하나씩)

| 명령 (`apps/commerce-core`) | 종료 코드 | 결과 |
| --- | --- | --- |
| `jest src/modules/payment_xendit` (유닛) | 0 | 113 통과 |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `bash scripts/it.sh refund-retry-qris` | 0 | 54 통과 |
| `bash scripts/it.sh m2-1212-l-void` | 0 | 47 통과 |
| `bash scripts/it.sh m3-1219-x-pickup-cancel` | 0 | 55 통과 |
| `bash scripts/it.sh m0-1212-i-refund-recover` | 0 | 30 통과 |
| `bash scripts/it.sh m3-1213-j-same-number` | 0 | 11 통과 |
| `bash scripts/it.sh refund-qris-tender` | 0 | 4 통과 |
| `bash scripts/it.sh m1-1213-b-split-earn-once` | 0 | 4 통과 |
| `bash scripts/it.sh m0-1203-f-return-split-qris` | 0 | 2 통과 |
| 되돌려 보기 1: 성공하면 바로 표시 지움 | 1 (기대대로) | 새 유닛 20개 중 2 실패 |
| 되돌려 보기 2: 다시 보낼 때 새 번호 | 1 (기대대로) | 새 유닛 20개 중 7 실패 |

- 통합 합계 207 통과 · 실패 0. 기존 시험은 전과 같이 초록이다.
- 로그: `/private/tmp/claude-501/s/342949905988/scratchpad/` 의 `unit.log` · `tsc.log` · `it1.log` · `it-*.log` · `mut1.log` · `mut2.log` (임시 폴더라 지워질 수 있다)
- 진짜 AI · 진짜 결제 · 진짜 메시지 0. 시험은 가짜 결제사만 썼다. 바깥으로 나간 것은 GitHub, Xendit 공개 문서 두 쪽 읽기, `pnpm install` 이다.
- 코드 수정 · push 0. 되돌려 보기는 내 임시 작업 폴더에서만 했고, 원래대로 돌린 뒤 폴더를 지웠다.

## Xendit 문서 (다시 읽음)

- https://docs.xendit.co/apidocs/create-a-refund : 번호는 1~255자, 환불마다 새 값. 겹침 오류(409)는 있지만 무엇이 겹칠 때인지는 없다.
- https://docs.xendit.co/apidocs/list-refunds-for-a-payment : 목록에 번호와 상태가 온다. 바로 갱신되는지는 적혀 있지 않다.

## 미검증

- 진짜 Xendit 이 같은 번호를 어떻게 다루는지.
- 환불 알림을 받는 주소까지 이은 "알림이 먼저 · 두 번" (일감 4).
- #1070 과 합친 코드의 시험. git 합치기 충돌이 없는 것만 봤다.
- lint: 일부 파일이 "설정 없음"으로 건너뛰어져 근거로 치지 않았다.
- `check:pr` 는 지시대로 돌리지 않았다.

## 이연 순증감

새로 미룬 것 2(고정 번호 맞추기 · 같은 번호 실험) − 끝낸 것 0 = **+2**
