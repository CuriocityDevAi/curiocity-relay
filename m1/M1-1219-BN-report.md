M1-1219-BN · storeport #694 CHANGES · blocker 1 nit 4 · 본 head 7b1842a98679d3275bfbef97742695ddc80c974b

**쉬운 말 결론**
1. 정말 되나: 거의 됩니다. 앞 리뷰(R0-1219-CJ)가 찾은 새는 글은 모두 막혔고, AI 가 지어낸 날짜 · 숫자도 23개 중 22개를 막습니다. 그런데 새로 지은 환불 글 5개("ganti rugi" · "minta ganti" · "compensation" · "charged me two times" · "보상")는 AI 가 잘못 알아들으면 아직 봇이 답합니다.
2. 전과 똑같은가/안전한가: 옛 설정(판 5)의 판정은 1,578건 그대로이고 두뇌 시험 1292개가 모두 초록입니다. 새는 쪽 말고, 우유 · susu 같은 넓은 낱말 때문에 보통 빵집 질문이 사람에게 많이 갑니다(일부러 고른 글 20개 중 11개). 손님에게 새는 것은 아니라 막을 일은 아닙니다.
3. 머지해도 되나: 아직 안 됩니다. 한 파일 두 줄을 고치면 됩니다(리뷰에 그대로 적음). 로컬에서 대 보니 새는 글 29번 → 0, 기존 시험 401개 초록, 정상 글이 사람에게 가는 수는 102개 중 12개 그대로였습니다. 고친 뒤 그 두 줄만 다시 보면 됩니다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/694#pullrequestreview-6432598390
- 올리기 전 리포 · PR 번호 · head 확인(`CuriocityDevAi/storeport` #694 · `7b1842a9…`). 같은 계정이라 REQUEST_CHANGES 가 막혀 COMMENT 리뷰로 올림. 첫 줄 `판정: CHANGES`. 올린 뒤 API 로 주소(`storeport/pull/694`) · commit_id · 첫 줄을 다시 확인함.

## blocker 1
- 잠긴 종류에 봇이 답함: 세 언어로 새로 지은 잠긴 글 56개(환불 16 · 알레르기 14 · 큰 주문 12 · 사람 부르기 14) × AI 가 말한 틀린 종류 6개 → 환불 글 5개가 29번 봇까지 감. 나머지 세 종류는 0.
- 고침: `apps/careagent-brain/src/gates/near-locked.ts` 의 환불 줄 두 개(`(?:me|sy|saya|aku)` 끼움 · `two times|2 times` · `ganti rugi|minta ganti|kompensasi|compensat*|보상`). diff 는 리뷰에 있음.

## nit 4
1. `Only a couple left` 가 나감(재고를 지어낸 말이지만 숫자는 없음).
2. 손님이 먼저 쓴 수는 1 만 허락. `I want 2 jars` → `Sure, 2 jars noted` 가 막힘(새지는 않고 위로 감). 정상 글 10개 중 잘못 막힌 것은 이 1개.
3. 넓은 낱말(susu · milk · 우유 · uang · orang)이 든 보통 글 20개 중 11개가 사람에게 감. 표본이 일부러 넓은 낱말을 넣은 것이라 실제 비율은 더 낮음.
4. `Nastar Isi 20 ready?` · `order ZV-1042 udah sampai mana` 가 `human_by_setting`(상품 이름 · 주문 번호 숫자를 개수로 셈). 판 5 에서도 같은지는 미검증.

## 실제로 친 명령
| 명령 (`apps/careagent-brain`, 리뷰용 워크트리 · head 7b1842a9) | 종료 코드 | 결과 |
| --- | --- | --- |
| `gh pr view 694` · `gh pr checks 694` | 0 | head 그대로 · check · route · markers · heavy-mac-pos · heavy-mac-cd 통과 · heavy-cloud 둘 건너뜀 |
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | - |
| `npx vitest run tests/zz-bn-probe.test.ts` (리뷰용 임시 시험, 고치지 않은 head) | 0 | 잠긴 글 56 × 6 · 샘 29 · 보통 글 24 중 사람 15(넓은 낱말 11) · 지어낸 글 23 중 샘 1 |
| 같은 명령 (고침을 댄 상태) | 0 | 샘 0 · 정상 글 10 중 막힘 1 |
| `npx vitest run tests/gates.test.ts tests/ladder.test.ts tests/old-configs.test.ts tests/own-words.test.ts` (고침을 댄 상태) | 0 | 401 통과 · 판 5 1,578건 해시 같음 · BF 54개 샘 0 |
| `npx vitest run tests/ladder.test.ts -t "정상 글"` (고침을 댄 상태) | 0 | 시험 묶음 정상 글 102 중 사람 12(앞과 같음) |
| `npx tsc --noEmit -p .` (고침을 댄 상태) | 0 | 오류 0 |
| `npx vitest run` (고침을 되돌린 head 전체) | 0 | 20 파일 · 1292 통과 · 119초 |
| `gh pr review 694 --comment -F review.md` | 0 | 위 주소 |

- 진짜 AI · WhatsApp · 결제 · 바깥 호출 0(가짜 AI `FakeLadderAi` 만 씀). 실채널 · 8094/8095 · Air · 러너 relay 폴더에 쓴 것 0.
- 코드 수정 · PR 가지 push 0. 임시 시험 파일과 고침은 되돌렸고 리뷰용 워크트리는 지움.
- 미검증: 진짜 AI 의 정확도 · 실제 손님 글에서 넓은 낱말이 사람에게 보내는 비율 · 고침을 댄 상태의 두뇌 전체 시험(네 파일만 돌림) · nit 4 의 판 5 동작.

## 그 밖
- Kyu 확인 항목: 없음
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0. nit 는 리뷰에 적음)
