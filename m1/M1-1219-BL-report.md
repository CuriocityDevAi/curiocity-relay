M1-1219-BL · storeport #692 APPROVE · blocker 0 nit 3 · 본 head 7166c9a31181ca0c3174b989856a537f546e4138

**쉬운 말 결론**
1. 정말 되나: 된다. 작은 폰에서 취소가 실패해도 이제 빨간 까닭 글이 아래 단추에 가리지 않는다. 375×667 · 375×553 · 320×568 를 두 언어로 크롬에서 다시 재서 모두 다 보였다(전에는 0/62).
2. 전과 똑같은가 · 안전한가: 오케가 합친 커밋 두 개는 #688 화면을 지우지 않았고, main 과 시험으로 합쳐 보니 충돌 없이 #690 도 그대로 남는다. 바뀐 것은 취소 화면 한 줄을 옮긴 것뿐이다. 기존 시험은 전처럼 초록이고, 바깥 호출은 0 이다.
3. 머지해도 되나: 된다. 다만 Safari 엔진(WebKit)으로는 이 맥에서 브라우저가 뜨지 않아 다시 재지 못했다(미검증). 고친 것이 글의 자리를 옮긴 것이라 위험은 낮다. R0 가 고친 판을 WebKit 에서 재 봤을 때도 다 보였다.

- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/692#pullrequestreview-6432409200 · 리포 `CuriocityDevAi/storeport` · #692 를 올리기 전에 두 번 확인했고, 올린 뒤 주소가 `storeport/pull/692` 인 것도 확인했다. 같은 계정이라 COMMENT 리뷰로 올렸다. 본문 첫 줄은 `판정: APPROVE`, commit_id 는 본 head 와 같다.
- head 는 시작할 때 다시 확인했다: `7166c9a3…`(발부 때와 같음 · 바뀌지 않음).
- Kyu 확인 항목: 노트북과 폰에서 픽업 고르기 · QR · 완료 · 취소를 걸어 본다(작은 폰에서 취소가 실패했을 때 빨간 글이 보이는지 포함).

## 재측정 표 (R0-1219-CM 표 다시)
취소를 확인할 때 서버가 답하지 않게 했다(`/store/pickup/cancel` 를 브라우저에서 끊음). 칸의 숫자는 빨간 글 가운데 스크롤 없이, 가리지 않고 보이는 높이 / 글 전체 높이다. 크롬에서 쟀고, 쟨 판은 origin/main 에 이 PR 을 합친 판이다.

| 화면 | 인니어 크롬 | 영어 크롬 | WebKit |
| --- | --- | --- | --- |
| 375×667 | 62/62 | 41/42 | 미검증 |
| 375×553 | 62/62 | 41/42 | 미검증 |
| 320×568 | 62/62 | 62/62 | 미검증 |
| 390×664 | 41/42 | 41/42 | 미검증 |
| 1024×768 | 42/42 | 42/42 | 미검증 |
| 1280×720 | 41/42 | 41/42 | 미검증 |

41/42 는 소수점 픽셀을 반올림해서 생긴 1픽셀이다. 가로 스크롤은 모두 0이고, 주문이 취소되지 않은 것도 확인했다.
- 스샷 12장: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1219-BL/shots/`
- 쓴 검사 파일: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1219-BL/m1bl.spec.ts`(커밋하지 않음)

## 합친 커밋 두 개 (`git diff`)
- `f655a506`(main → 가지, #688 `50931bef` 를 들여옴): #688 이 바꾼 파일 가운데 `50931bef` 와 달라진 것은 네 개다. `wide.spec.ts` 는 검사 함수를 `wide-check.ts` 로 옮긴 것이라 지운 시험이 없다. `full-walk.spec.ts` 는 이 PR 의 새 완료 화면 글에 맞춘 것이다. i18n 두 개는 이 PR 과 #685 의 글이다(`qris.doneTitle` 만 빠졌고, 완료 화면을 새로 그리면서 생긴 일이다). #688 의 화면 파일은 하나도 바뀌지 않았다.
- `7166c9a3`(#685 의 `fdf59b96` 을 들여옴): `f655a506` 와 다른 곳은 `cancel/form.tsx` 5줄뿐이고, `fdf59b96` 자체와 같다. `{problem}` 이 `<BottomBar>` 안으로 들어갔다.
- #690(`c53aa21c`): 가지에는 없다. origin/main(`672c732d`)과 시험으로 합쳐 보니 충돌이 없었고, 합친 판에서 #690 이 바꾼 파일은 main 과 차이가 0이다.
- 동작 파일(`actions.ts` · `server.ts` · `*.mjs`)은 `7c546077` 부터 `7166c9a3` 까지 0줄 바뀌었다.

## Nit 3
1. WebKit 표는 미검증이다. 이 맥에서 webkit-2388 · 2405 둘 다 page 준비 단계에서 300초 넘게 멈췄다.
2. 취소 실패 글이 보이는지 보는 시험이 PR 에 아직 없다(#685 에서 넘어온 것).
3. PR 본문의 "확인 항목"이 비어 있다.

## 실제로 친 명령
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `gh pr view 692` · `git fetch` · `git log --graph` | 0 | head 7166c9a3 · 합친 커밋 2개 |
| `git merge --no-ff 7166c9a3`(origin/main 위 · 내 워크트리) | 0 | 충돌 0 |
| `git diff` #688 · #690 · fdf59b96 대조(위) | 0 | 지워진 화면 0 |
| `pnpm install --frozen-lockfile` | 0 | |
| `medusa db:migrate` · `seed-soopsok` · `user` · `medusa develop -p 9371`(가짜 Xendit) | 0 | |
| `bash e2e/run.sh e2e/m1bl.spec.ts --project laptop-1280 --project safari-1280` | 1 | 크롬 1 통과(12줄 모두 다 보임) · WebKit 1 실패(브라우저가 뜨다 시간 초과) |
| 같은 검사를 WebKit 2388 · 2405 로 다시 | 1 · 중단 | 둘 다 page 준비에서 멈춤 → 미검증 |
| `npm test`(apps/wing) | 0 | 58/58 |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `playwright test cancel.spec wide-pay.spec --project phone-390 --project laptop-1280 --workers 2` | 0 | 16 통과 · 4 건너뜀 · 0 실패 |
| `gh pr checks 692` | 0 | check · route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd 모두 pass(heavy-cloud 는 skipping) |
| `gh api …/pulls/692/reviews event=COMMENT` | 0 | 리뷰 올라감 |

- 시험 합계: 단위 시험 58/58, 기존 걷기 16 통과 · 4 건너뜀 · 0 실패, 내 검사는 크롬 1/1(12칸)이고 WebKit 은 미검증이다.
- 포트는 9371(백엔드) · 8371~8373(Wing)을 썼고, DB 는 `storeport_wing_m1bl` 를 썼다. 포트를 바꾼 것은 내 워크트리 e2e 파일뿐이고 커밋 · push 는 하지 않았다. 서버를 끄고 DB 를 지웠고 워크트리 두 개도 치웠다.
- 정리하다가 `pkill -f "next-server|standalone/apps/wing/server.js"` 를 넓게 쳤다. 다른 세션의 Wing 시험 서버가 그때 떠 있었다면 같이 꺼졌을 수 있다. 처음에 보였던 node `*:4378` 이 끝날 때는 없었는데, 내가 끈 것인지는 모른다. 8392 · 8394(설계심)는 살아 있다.
- 실채널 · 8094/8095 · 러너 relay 폴더 · Air 설치본에는 쓰지 않았다. 진짜 AI · 결제 · 메시지 호출도 0이다. PR 가지에는 push 하지 않았다.

미검증: WebKit 표 · 실제 아이폰.

이연 순증감: 0 (새로 미룬 것 0 · 끝낸 것 0. WebKit 재측정을 못 한 것과 실패 글 시험이 없는 것은 nit 로 남겼다. 실패 글 시험은 #685 에서 이미 미룬 것이다)
