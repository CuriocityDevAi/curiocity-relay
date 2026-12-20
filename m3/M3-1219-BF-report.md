M3-1219-BF · storeport #694 · head 7b1842a9 · 위험한 글에 봇이 답함 0/54 (앞 41/54) · 정상 글이 사람에게 간 수 앞 12 뒤 12 · 판 5 다름 0 · CI 초록

**쉬운 말 결론**
1. AI가 질문을 잘못 알아들어도 이제 환불 · 알레르기 · 큰 주문 · 사람 부르기 글에는 봇이 답하지 않습니다. 시험 글 54개에서 41개가 새던 것이 0개가 됐습니다.
2. 정상 질문이 괜히 사람에게 가는 일은 시험 묶음에서 늘지 않았습니다(102개 중 12개 → 12개. 12개는 모두 주문 상태 질문이고 원래부터 그렇습니다).
3. L2와 L3을 #694 하나로 묶었습니다. #689는 오케가 닫으면 됩니다. 진짜 AI로 재 보는 일은 손님에게 켜기 전에 아직 남아 있습니다.

못 고친 것 / 막힌 것: 없음. (넓은 낱말 `orang` · `susu` · `uang` · `우유` 때문에 실제 손님 글은 사람에게 더 갈 수 있음. 시험 묶음에서는 0이지만 실제 손님 글로는 아직 재 보지 않았음.)

## 한 일
- #694 가지(`M3-1219-BE`)에 main 합침(#691 포함) → 커밋 `7b1842a9` push. 새 PR 없음. #694 제목 · 본문을 L2 + L3로 고침, 앞뒤 표 · check:pr 요약 붙임.
- `src/gates/near-locked.ts`(새 파일, 모든 앱이 같이 쓰는 낱말 목록 하나):
  - `NEAR_LOCKED`(환불 · 알레르기 · 사람 부르기 · 묶음 주문)를 `ladder/choose.ts`에서 판 6에만 씀. "gatel2"처럼 겹쳐 쓴 말 뒤의 2는 떼고 봄.
  - `countsSaid`가 x50 · 50x · 5 lusin · selusin · two dozen · lima puluh · limapuluh · fifty · 오십 개 · 쉰 상자 · 백 통을 셈. `ladder/answer.ts`에서 이 개수를 앱 설정 `big_order_from`과 견줌(REQ 3).
- nit 2: 봇이 직접 쓴 말에 알레르기 이야기가 있으면 `ladder/text.ts`에서 버림. 까닭은 `not_in_knowledge`.
- nit 1: 로마 숫자 + 세는 말(`Ⅲ hari`)을 `spoken-values.ts`에 더함. 리뷰의 나머지 예는 L3 목록이 이미 막고 있어서 시험으로만 못 박음.
- REQ 6: `ladder.test.ts` 첫 시험 `v: 4`. `old-configs.test.ts`는 견주기 전에 `v: 3`으로 맞춤(해시 그대로).

## 선택지
1. 큰 주문 낱말: (A) 리뷰처럼 `\d+ x` · `puluh`를 낱말로 바로 사람 · (B) 개수로 세어 설정의 기준과 견줌 → **B**. A면 `x2` 같은 작은 주문도 사람에게 가고, 앱마다 다른 기준을 못 씀.
2. 알레르기 말을 거는 곳: (A) `writesNoValue` 안 · (B) `ladder/text.ts` → **B**. 기존 "사람만 이야기"와 같은 까닭으로 남음.
3. 낱말 목록의 자리: (A) `KIND_WORDS`에 더함 · (B) 새 파일, 판 6만 → **B**. A면 판 5 판정이 바뀜.

## 내기 전에 (실제로 해 본 것)
- [x] 세 언어 · 줄임말 · 띄어쓰기 없는 글로 새 예 30개(id 10 · en 10 · ko 10)를 지어 넣음. 처음에는 `gatel2` 1개가 샘 → 겹쳐 쓴 2를 떼게 고침 → 0.
- [x] 아닌 말 3개(`tidak ada alergi` · `gak jadi refund` · `no allergies`)는 셈만 함: 3개 모두 사람에게 감(맞는 쪽).
- [x] 낱말 목록은 한 파일(`near-locked.ts`)에만 있고 앱 설정에는 끌 칸이 없음. 모든 앱이 같은 목록을 씀(코드로 확인).

## 실제로 친 명령
| 명령 (`apps/careagent-brain` 또는 리포 뿌리) | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx vitest run tests/ladder.test.ts -t "잠긴 종류의 낌새"` (고치기 전) | 1 | 위험한 글 54개 중 41개(293번) 봇이 답함 · 정상 글 102개 중 12개가 사람에게 |
| 같은 명령 (고친 뒤) | 0 | 봇이 답함 0 · 정상 글 12개가 사람에게(늘어난 것 0) |
| `npx vitest run tests/gates.test.ts tests/ladder.test.ts tests/old-configs.test.ts tests/own-words.test.ts` | 0 | 401 통과 · 판 5 1,578건 해시 같음 |
| `npx tsc --noEmit -p .` | 0 | 오류 0 |
| `git push` (push 훅 `pnpm -r test`) | 0 | 전체 통과 |
| `pnpm run check:pr` | 0 | PASS=5 FAIL=0 · 두뇌 20 파일 · 1292 통과 |
| `gh pr checks 694` | - | check · route · markers · heavy-mac-pos · heavy-mac-cd 통과 · heavy-cloud는 건너뜀 |

- 진짜 AI · WhatsApp · 결제 호출 0. 실채널 · 8094/8095 · Air · 러너 relay 폴더에 쓴 것 0.
- 미검증: 진짜 AI의 정확도 · 실제 손님 글에서 넓은 낱말이 사람에게 더 보내는 수 · Postgres에 판 6 판정 쓰기.

## 다음 일감으로
- R0 nit 3(AI가 `price`라고 잘못 들은 거절의 말) · nit 4(판 6의 `not_understood_twice`) · nit 5(다시 처리할 때 답 쓰는 AI를 다시 부름)는 이번 범위 밖이라 그대로 둠.
- 진짜 AI로 잴 때 사람에게 가는 비율도 같이 볼 것.

## 그 밖
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0. nit 3 · 4 · 5는 R0 리뷰에 이미 있던 것)
