R0-1219-GQ · storeport #800 CHANGES · blocker 1 nit 2 · 본 head 3a9fffff72079565365849270f2e95cd07cd4a59

## 쉬운 말 결론
1. **거의 다 된다.** "이거 · 그거 주문할게요"가 맞는 상품 화면으로 가고, 날짜 · 큰 주문 글 60개는 한 번도 링크로 새지 않았다. 구멍은 하나다. 가게가 "Custom Cake"를 상품으로 올려 두면 커스텀 주문에도 링크가 나간다.
2. **지금 손님에게는 바뀌는 것이 없다.** 켜는 칸이 아직 없고, 다른 곳의 주소가 나간 일도 없다.
3. **아직 머지하지 않는다.** 몇 줄이면 고쳐진다. 고칠 줄을 리뷰에 적었고, 그대로 넣어 막히는 것까지 확인했다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/800#pullrequestreview-6508413101 (`storeport/pull/800` 확인 · COMMENT 리뷰, 첫 줄 `판정: CHANGES`)
- 시작할 때와 올리기 직전 모두 head 는 3a9fffff 였다. 최신 main 4489a74c(#798 포함)와 합쳐서 봤고 충돌은 없었다.

## blocker
- `apps/careagent-brain/src/gates/order-link.ts`: 상품 이름에 custom 이 들어 있으면 그 말이 이름으로 지워져 사람에게 가지 않는다. 이런 상품은 `seed-soopsok.ts:166` 에 판매 중으로 있다.
- `mau pesan custom cake` · `how do I order a custom cake` · `custom cake 주문하고 싶어요` · 커스텀 상품 화면의 `mau pesan ini` 에 링크가 나갔다(가짜 AI 가 `order_link` 만 말할 때). AI 가 `custom` 도 말하면 사람에게 간다.
- 고침: 상품 이름이나 handle 이 커스텀이면 사람에게. 다시 볼 때는 이 줄만 본다.

## 요구 네 가지
1. 새 글 60개(id 20 · en 15 · ko 15 · ja 10)를 상품 이름 · 화면 · 앞 대화 세 가지로 180번: 링크 0. 경계 글 36개에서는 `두 세트` 하나만 링크(작은 개수라 맞음).
2. 앞 상품 하나 = 그 상품 · 둘 = 되물음 · 직원 글이 끼면 = 사람. 다른 상품으로 간 것 0.
3. 손님이 주소를 적은 글 6개 = 모두 사람. AI 가 글에 주소를 쓴 2번 = 사람에게 가고 주소는 안 나감. 다른 곳의 주소는 Wing 단추가 되지 않는다(Wing 시험).
4. #798 과 합친 뒤 관련 시험 초록. 한도를 다 쓰면 주문 글은 사람에게 간다(AI 0번).

## nit
1. Wing 은 누가 쓴 답인지 보지 않고, 끝에 같은 Wing 의 상품 주소가 있으면 단추로 바꾼다.
2. PR 문장 표에 커스텀 상품이 있는 가게의 줄이 없다.

## 실제로 돌린 것 (합친 코드 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx vitest run order-link talk-before rule-answer easy shop-products gate words japan product` | 0 | 16파일 · 1557/1557 |
| `npx vitest run` (careagent-contracts) | 0 | 11파일 · 414/414 |
| `node --test src/modules/ask/*.test.mjs` (Wing) | 0 | 75/75 |
| `npx tsc --noEmit` (careagent-brain) | 0 | 오류 0 |
| 고침을 넣고 `npx vitest run zz-probe order-link.test` + `tsc` | vitest 는 합계로 확인 · tsc 0 | 2파일 · 123/123 |

- 로그: `/tmp/gq-probe.txt` · `/tmp/gq-probe2.txt` · `/tmp/gq-rel.txt` · `/tmp/gq-con.txt` · `/tmp/gq-wing.txt` (임시라 지워질 수 있다)
- 워크트리 `R0-1219-FM` 을 빌려 썼다. 임시 시험 · 고침 · 합치기는 모두 되돌렸고 PR 가지에 push 하지 않았다.
- 진짜 AI · 진짜 결제 · 진짜 메시지 호출 0.

## 미검증
- 진짜 AI 가 커스텀 글에 `custom` 을 얼마나 붙이는지
- 진짜 Wing 화면에서 단추 누르기
- 두뇌 전체 시험(관련 것만 돌림) · 올릴 때 CI `heavy-mac-pos` 는 대기 중

## Kyu 확인 항목
- 상담봇: 고친 뒤 켜기 전에, Wing 상담창에서 "이거 주문할게요" 단추가 그 상품 화면으로 가는지 한 번 눌러 보기.

이연 순증감: 0 (새로 미룸 0 · 끝낸 것 0)
