M3-1219-AS · relay #386 CHANGES · blocker 2 nit 5 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head b7b3c644b3ec2bc06c640e2df33c4200ed735e47

## 쉬운 말 결론
1. **정말 되나**: 거의 됐다. 첫 판정의 blocker 5개 중 4개가 풀렸다. 가게 이름 일감에는 영수증 세 종류(출고 · 환불 · 반품)가 빠져 있어, 그대로 내면 그 영수증의 이름이 계속 빈다.
2. **안전한가**: 문서뿐이라 깨지는 것은 없다. 다만 일감 12(돈 표기)는 이미 열린 storeport #668 이 고쳤으니, 내면 두 번 일한다.
3. **머지해도 되나**: 아직 아니다. 일감 표의 11a · 12 두 줄과 딸린 문장만 고치면 된다.

**Kyu 가 볼 것**: 없음(계획서).

## blocker 2
| # | 무엇 | 고칠 것 |
| --- | --- | --- |
| 1 | 11a 는 이름을 읽는 곳이 다섯이라는데 실제는 여덟이다. `apps/commerce-core/src/workflows/` 밑의 `pos-fulfill/steps/mint-sale-receipt.ts` · `pos-refund/steps/mint-receipt.ts` · `pos-return/steps/mint-receipt.ts` 가 빠졌다 | 11a 의 주인 파일에 셋을 더하고 "여덟 곳" 으로 |
| 2 | 12 의 `apps/wing/src/lib/util/money.ts` 를 열린 #668 이 같은 목적으로 이미 고쳤다 | 12 를 빼고 "#668 로 끝남". 일감 15 → 14 |

## 첫 판정의 blocker 5개
| # | 결과 |
| --- | --- |
| B1 가게 이름 | 일부 안 풀림 (위 1). 코어 Store 이름에서 읽기 · 좁으면 SOOPSOK · 로고와 글씨 모양은 디자인 몫, 셋 다 적혀 있다 |
| B2 주인 파일과 순서 | 풀림 |
| B3 기다릴 PR | 풀림 |
| B4 일감 8 의 주인 파일 | 풀림 |
| B5 일감 4 나누기 | 풀림 |

## 일감 표
- 동시에 도는 일감끼리 주인 파일 겹침 0, 차례로 같은 파일 2쌍(1→5 · 4a→4b). 표 안끼리만 본 값이다.
- "머지되면 바로 낼 수 있는 것": 7 · 8 · 9a 는 참, 11a 는 주인 파일을 고친 뒤 참, 12 는 거짓.

## 오케가 할 것
- R0 에 두 줄 고침을 내고, 다음 판정은 그 두 줄만 본다.
- nit 5개(#627 · #650 과 `upstream.json` 겹침 · 결제 화면 머리의 짧은 이름 · 마감표에 박힌 "Soopsok" · 일감 1 의 크기 · PR 본문 숫자)는 리뷰에 적었다.

## 확인
PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/386#pullrequestreview-6430548876 (리포 · 번호를 올리기 전과 뒤에 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: CHANGES`)

| 한 것 | 결과 |
| --- | --- |
| `gh pr view 386` | 올리기 직전 head 가 위 sha 와 같음 · CI 3개 통과(charter · sim-unit · dup-gate) |
| `git grep store_name origin/main` (storeport `0d0aaaac`) | POS 설정의 이름을 읽는 파일 8개 · 계획서에는 5개 |
| 일감 표를 파이썬 스크립트로 견줌 | 15개 · 동시 겹침 0 · 차례 2쌍 |
| `git cat-file -e` 로 주인 파일 확인 | 확인한 기존 파일은 모두 있음 · 11a 의 새 파일 2개는 아직 없음(맞음) |
| `gh pr diff 668` · #627 · #650 | #668 이 `money.ts`, 나머지 둘이 `upstream.json` 을 고침 |
| `gh pr review 386 --comment` | 종료 코드 0 |

시험 합계: 0 (문서 PR 이라 돌린 시험 없음).

**미검증**: 설계심은 띄우지 않았다. 화면 시험 103개도 돌리지 않았다. 일감이 45분에 들어가는지는 파일 수로 본 추측이다. #668 은 M3 의 PR 이다.

코드 수정 0 · PR 가지 push 0 · 실채널 쓰기 0 · 진짜 결제 · WhatsApp · LLM 호출 0.

## 이연 순증감
**0** (새로 미룬 것 0 − 끝낸 것 0)
