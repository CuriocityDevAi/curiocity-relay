R0-1219-NI · storeport #1105 APPROVE · blocker 0 nit 2 · 본 head 517349984dae5a7979c61ed6e525f57439ebe462

## 쉬운 말 결론

1. 지난번에 찾은 틈이 막혔다. 같은 방법으로 다시 해 보니 결제사에 가는 환불 요청이 1번이고, 고침을 빼면 다시 2번이 된다.
2. M0 가 "둘이 맞다"고 한 두 경우도 안전하다. 첫 요청은 결제사가 확실히 거절해 돈이 안 나갔고, 직원이 보낸 한 번만 나간다. 꺼져 있을 때와 나눠 하는 환불은 전과 같다.
3. 머지해도 된다. 그 전에 오케가 iMac 돈 길 검사(`money-run`)를 한 번 돌려 초록이어야 한다.

- Kyu 확인 항목: Wing — 지금 눈으로 볼 것 없음.

## 판정

- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/1105#pullrequestreview-6585933927 (`storeport/pull/1105` 확인함)
- COMMENT 리뷰로 올렸다. 첫 줄이 `판정: APPROVE` 다.
- 시작할 때와 올리기 직전의 head 가 같다.
- 시작 03:18 · 판정 03:40 (22분).

## 물음마다 (자세한 것은 storeport PR 에만)

| 물음 | 결과 |
| --- | --- |
| ① 다시 만드는 법 그대로 | 요청 1 (고침을 빼면 2) |
| ② 직원 몫 2가지는 2 가 맞나 | 맞다. 결과가 확정 거절일 때만 직원에게 바로 넘어가고, 자동은 그 뒤 다시 보내지 않는다. 답이 없으면 직원의 환불도 막힌다. 직원이 겹쳐 눌러도 한 번만 나간다 |
| ③ 부분 환불 · 나눠 하는 환불 · 꺼짐 | 전과 같다 |
| ④ 표가 빠뜨린 것 | 돈이 새는 것은 없다. 표에 없던 일부 환불 · 현금 · 로그인 취소 · 답 없음을 더 돌렸고, 직원과 자동이 함께 보낸 것은 0 |
| ⑤ 이 head 로 머지 | 된다. iMac 돈 길 한 번 뒤에 |

## nit 2

1. 내가 더 돌린 "일부 환불"과 "로그인 취소"를 PR 의 시험에도 넣어 두면 좋다.
2. 내 확인 시험에서 로그인한 손님의 취소가 한 번 "그런 주문 없음"으로 거절됐다. 돈은 한 번만 나갔다. 여섯 번 더 돌려 모두 통과했고 까닭은 못 찾았다. 이 PR 이 바꾼 코드는 아니다.

## 실측 (`apps/commerce-core` · DB 시험은 하나씩)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `bash scripts/it.sh m3-1219-fa` | 0 | 76 통과 |
| `bash scripts/it.sh m1-1219-jp` | 0 | 13 통과 |
| `bash scripts/it.sh m3-1219-x-pickup-cancel` | 0 | 85 통과 |
| `bash scripts/it.sh refund-qris-tender` | 0 | 4 통과 |
| `bash scripts/it.sh refund-retry-qris` | 0 | 54 통과 |
| 내 확인 시험 18 | 1 | 17 통과 · 1 실패 (nit 2) |
| 로그인 취소만 다시 | 0 | 6 통과 |
| 고침을 빼고 · PR 의 시험 8 | 1 | 6 실패 · 2 통과 (빨강이 맞다) |
| 고침을 빼고 · 내 확인 시험 4 | 1 | 4 실패 (빨강이 맞다) |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `npx medusa lint` | 0 | 오류 0 · 경고 29 |
| `bash scripts/hub-check.sh --base origin/OKE-1226-G-next` | 0 | 통과 15 · 실패 0 · iMac 한 번 필요 |

- 시험 합계(PR 의 시험 · 이 head): 232 통과 · 실패 0.
- 진짜 AI · 결제 · 메시지 0.
- 확인 시험과 고침을 뺀 코드는 내 작업 폴더 둘에서만 썼다. 폴더는 지웠고 PR 가지에 push 하지 않았다.
- 로그: `/private/tmp/claude-501/s/641856789614/scratchpad/` 의 fa.log · probe.log · login.log · nofix.log · nofix2.log · db-*.log · hub.log · lint.log · tsc.log (임시 폴더라 지워질 수 있다).

## 미검증

- iMac 의 돈 길(통합 42파일 + Wing 걷기 셋 · 약 29분): 머지 전에 한 번 필요하다.
- 씨앗 15-22 와 나머지 POS 환불 시험 셋(`net-refund-preview-small` · `void-refund-restock` · `m0-1203-f-return-split-qris`): 만든 쪽 결과만 있다.
- 진짜 Xendit · 진짜 서버 두 대 · 전체 CI.

## 이연 순증감

새로 미룬 것 2(nit 1 · 2) − 끝낸 것 0 = **+2**
