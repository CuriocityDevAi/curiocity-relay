R0-1219-BN · relay #386 · head b1cda4962acc120f2c8717df4f4bf6566b51b078 · blocker 2/2 풀림 · 일감 14개 · 바로 낼 수 있는 것 = 7 · 8 · 9a · 11a

## 쉬운 말 결론
1. 리뷰가 남긴 두 줄을 고쳤다. 가게 이름 일감(11a)에 출고 · 환불 · 반품 영수증을 넣었고, 돈 표기 일감(12)은 storeport #668 이 이미 고쳐서 뺐다.
2. 일감은 15개에서 14개가 됐다(relay 8 · storeport 5 · POS 1). 이 PR 이 머지되면 7 · 8 · 9a · 11a 를 바로 낼 수 있다.
3. 마감표 글(WhatsApp 복사용)의 "Soopsok" 은 서버와 POS 앱 코드에 박혀 있다. 관리 화면에서 이름을 바꿔도 이 글은 안 바뀐다. 이번 일감에서 빼고 뒷일로 적었다.

## 고친 것
문서 한 장: `docs/plans/sim-pos-wing-one-db-plan-20261220.md`. 먼저 origin/main 을 합쳤다.

| 리뷰 지적 | 한 것 |
| --- | --- |
| blocker 1 | 11a 의 주인 파일에 `mint-sale-receipt.ts`(출고) · `pos-refund/steps/mint-receipt.ts`(환불) · `pos-return/steps/mint-receipt.ts`(반품)를 더함 · "여덟 곳" · 통과 기준에도 영수증 종류를 적음 |
| blocker 2 | 12 를 빼고 "#668 이 한다" 로 적음 · 일감 수 · 순서 그림 · "바로 낼 수 있는 것" 도 맞춤 |
| nit 1 | 일감 7 의 `upstream.json` 은 #627 · #650 과 겹침. 나중에 머지되는 쪽이 main 을 합친다 |
| nit 2 | 결제 화면 머리(`(checkout)/layout.tsx`)를 11b 의 주인 파일에 넣고, 폰에서 SOOPSOK 을 쓴다고 적음 |
| nit 3 | 마감표 글은 11a 에 넣지 않음. 까닭을 적음 |
| nit 4 | 일감 1 이 넘칠 것 같으면 1a · 1b 로 나누는 법을 적음 |
| nit 5 | PR 본문의 숫자를 맞춤 |

**고른 것**: 마감표 글을 11a 에 (가) 넣기 · (나) 빼기.
채택은 **나**.
POS 앱(`app/register/z-result.tsx:18`)이 늘 "Soopsok" 을 보내므로 서버만 고쳐서는 바뀌지 않는다.

## 오케가 알 것
- #668 은 아직 열려 있다. 머지되어야 Wing 의 돈 표기가 하나가 된다.

## 확인
| 한 것 | 결과 |
| --- | --- |
| `git grep store_name origin/main` (storeport `0d0aaaac`) | POS 설정의 이름을 읽는 파일 8개. 계획서의 여덟 곳과 같음 |
| `gh pr diff 668` | `money.ts` 에서 루피아를 한 모양으로 만듦 · 상태 OPEN |
| storeport 의 열린 PR 24개를 storeport 일감의 주인 파일과 견줌 | 겹침은 `upstream.json`(#627 · #650)뿐. 12 를 뺀 근거인 #668 의 `money.ts` 는 따로 |
| 일감 표를 스크립트로 셈 | 14개 · storeport 주인 파일은 11a 의 새 파일 2개 말고 모두 있음 |
| `sim-charter-check.sh --mode report` | 합계 36 · `sim` · `scripts` · `.github` 는 main 과 차이 0 |
| CI (head b1cda4962) | charter · dup-gate · sim-unit 3개 통과 |

시험 합계: 손으로 돌린 시험 0(문서만). 바닥 파일은 main 과 같다.

범용 5항: 문서 PR 이라 해당 없음 5 · 빠짐 0. 일감이 지킬 것은 계획서 끝 표에 그대로 있다.

**미검증**: 설계심은 띄우지 않았다. 화면 시험 103개도 돌리지 않았다. #668 의 고침은 코드만 읽었고 화면으로 보지 않았다. 일감 1 이 45분에 빠듯하다는 것은 추측이다.

코드 수정 0 · 실채널 쓰기 0 · 진짜 결제 · WhatsApp · LLM 호출 0 · 머지 안 함.

## 이연 순증감
**+1** (새로 미룬 것 1: 마감표 글의 가게 이름 − 끝낸 것 0)
