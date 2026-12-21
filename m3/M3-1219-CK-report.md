M3-1219-CK · storeport #736 · head b2c25f8a · main 빨강 고침 · CI 도는 중(4개 통과 · heavy-mac 2개 대기)

## 쉬운 말 결론
1. Wing 언어 파일 시험이 다시 초록이다. 한국어 · 일본어 파일에 남아 있던 안 맞는 글 11개씩을 지웠다.
2. 다른 허브의 막힌 push 는 **#736 이 머지된 뒤** 각자 rebase 하면 풀린다. 이 가지의 push 는 시험을 모두 거쳐 통과했다.
3. #735 와 같은 내용이라 부딪히지 않는다. 다만 `check:pr` 은 main 에 원래 있던 lint 오류 하나 때문에 아직 빨강이다.

## 못 고친 것
- **`check:pr` 종료 1 (lint)**: `apps/wing/src/wing/pickup/product-calls.test.mjs:75` 의 `module` 변수 이름. #721 에서 온 것이고, 이 일감은 언어 파일 두 개만 허락돼 건드리지 않았다. push 는 막지 않는다. Wing 을 건드리는 PR 은 모두 `check:pr` 이 빨강으로 나온다.
- **보내기 버튼의 읽기용 이름**: 답을 기다리는 동안 버튼이 `ask.status.*` 를 찾는데(`ask.tsx:532`) 이 글이 없어, 화면 읽기 프로그램이 `ask.status.sending` 이라는 열쇠 이름을 읽는다. en · id 는 #725 때부터 그랬고, 이 PR 뒤에는 ko · ja 도 같아진다. 눈에 보이는 글은 그대로다. #735 가 이 줄을 고치므로 #735 가 머지되면 없어진다.

## 내기 전에 (실제로 해 본 것)
- [x] ko · ja 의 열쇠가 en 과 같다: 남는 것 0 · 빠진 것 0
- [x] 두 파일이 #735 의 파일과 글자 그대로 같다 (`cmp`)
- [x] #735 가지(8f212490)와 합치기: `git merge-tree --write-tree` 종료 0 · 충돌 0
- [x] 원격 커밋 = 내 HEAD (`git ls-remote` 로 b2c25f8a 확인)
- 브라우저 화면 확인: **미검증**

## 시험 결과
| 명령 | 결과 |
|---|---|
| `pnpm --filter ./apps/wing test` | 종료 0 · 141 통과 · 0 실패 |
| `git push -u origin M3-1219-CK` (pre-push) | 종료 0 · `--no-verify` 안 씀 |
| `pnpm run check:pr` | 종료 1 · 통과 4 · 실패 1 (위 lint) |

```
 precheck 요약  PASS=4  FAIL=1
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  FAIL: lint
  PASS: typecheck
  PASS: 단위 테스트
```

CI(마지막으로 본 때): `check` · `route` · `changes-filter` · `markers-and-forbidden` 통과, `heavy-cloud` 건너뜀, `heavy-mac-cd` · `heavy-mac-pos` 대기 중. 머지 전에 이 둘이 초록인지 봐야 한다.

로그: `/private/tmp/claude-501/s/710208386748/scratchpad/wing.log` · `/private/tmp/claude-501/s/710208386748/scratchpad/push.log` · `/private/tmp/claude-501/s/710208386748/scratchpad/pre.log` (임시 폴더라 지워질 수 있다)

새 시험은 넣지 않았다. 이미 있는 `messages.test.mjs` 가 이 어긋남을 잡는다.

## 다음 일감으로 (이연 순증감 +1 = 새로 미룬 것 1 − 끝낸 것 0)
1. main 의 lint 오류 고치기: `product-calls.test.mjs:75` 의 변수 이름 바꾸기
