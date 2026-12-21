M1-1219-CQ · storeport #736 APPROVE · blocker 0 nit 1 · 본 head b2c25f8a03ddb5dfa617a0a905db39eee2fea709

## 쉬운 말 결론
1. **정말 되나**: 된다. main 에서 깨지던 Wing 언어 시험이 이 PR 을 합치면 초록이다(141개 모두 통과).
2. **안전한가**: 한국어 · 일본어 글 파일 두 개에서 안 맞는 글 11개씩만 지웠다. 화면에 보이는 글은 코드로 볼 때 그대로다. 보내기 버튼의 읽기용 이름만 아래 nit 처럼 바뀐다.
3. **머지해도 되나**: 된다. 단, 리뷰 때 아직 안 끝난 CI 2개(`heavy-mac-pos` · `heavy-mac-cd`)가 초록인지 본 뒤에. #735 와는 부딪히지 않는다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/736#pullrequestreview-6443714877
- 올린 뒤 주소가 `storeport/pull/736` 인 것과 리뷰가 붙은 커밋이 위 head 인 것을 확인했다.
- PR 을 낸 계정과 같은 계정이라 COMMENT 리뷰로 올렸다. 본문 첫 줄은 `판정: APPROVE`.

## blocker 기준 셋
| 기준 | 결과 |
|---|---|
| Wing 시험이 아직 빨강인가 | 아니다. 종료 0 · 141 통과 · 0 실패 |
| #735 의 ko · ja 와 다른 줄이 있나 | 없다. 두 파일의 git blob 이 #735(`8f212490`)와 같다 |
| 언어 파일 말고 다른 파일을 건드렸나 | 아니다. `ko.json` · `ja.json` 만, 각각 13줄 삭제 |

## nit 1
- 보내기 버튼의 읽기용 이름(`ask.tsx:532`)이 지워진 글을 찾는다. 그래서 답을 기다리는 동안 화면 읽기 프로그램이 `ask.status.sending` 같은 열쇠 이름을 읽게 된다. 영어 · 인니어는 이미 그렇고, 이 PR 뒤에는 한국어 · 일본어도 같아진다. #735 가 이 줄을 고친 것을 코드로 확인했다. #736 에서 할 일은 없다.

## 시험 (새 워크트리에서 직접 돌림)
명령: `pnpm --filter ./apps/wing test`

| 상태 | 종료 코드 | 전체 | 통과 | 실패 |
|---|---|---|---|---|
| main `cd39848e` | 1 | 141 | 140 | 1 ("네 언어의 열쇠와 끼워 넣는 값이 같다") |
| #736 head | 0 | 141 | 141 | 0 |
| main + #736 | 0 | 141 | 141 | 0 |
| main + #736 + #735 | 0 | 144 | 144 | 0 |

- `git merge-tree --write-tree` 로 #736 과 #735, #736 과 main 을 합쳐 봄: 둘 다 종료 0 · 충돌 0
- 네 언어의 열쇠: 각 318개 · en 과 견줘 남는 것 0 · 빠진 것 0
- `pnpm install --offline --frozen-lockfile --ignore-scripts`: 종료 0
- 진짜 AI · 결제 · 메시지: 이 PR 은 글 파일만 지우므로 새로 생기는 호출이 없다. 리뷰에서도 서버를 띄우지 않았다.
- 로그: `/private/tmp/claude-501/s/373785471551/scratchpad/` 의 `head.log` · `main.log` · `main+736.log` · `main+736+735.log` (임시 폴더라 지워질 수 있다)

## CI (리뷰를 올린 직후)
- 통과: `check` · `route` · `changes-filter` · `markers-and-forbidden`
- 건너뜀: `heavy-cloud` · `heavy-cloud-shard`
- 안 끝남: `heavy-mac-pos`(대기) · `heavy-mac-cd`(도는 중)

## 미검증
- 브라우저 화면
- lint. PR 본문에는 main 에 원래 있던 오류 1개(`product-calls.test.mjs:75`) 때문에 `check:pr` 이 빨강이라고 적혀 있다. 직접 돌려 보지 않았다.

## Kyu 확인 항목
- Wing 언어: #736 이 머지된 뒤 한국어 · 일본어로 채팅 창을 열어 글이 제대로 나오는지 한 번 보기.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0)

코드 수정 · push · 머지는 하지 않았다. 리뷰용 워크트리는 지웠다.
