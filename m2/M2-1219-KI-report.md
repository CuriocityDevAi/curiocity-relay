M2-1219-KI · relay #456 · 문이 막던 Wing 의 길 4개 → 0 · `/privacy` 200 ✅ · 낡음을 잡는 시험 ✅(storeport 사본이 있는 컴퓨터에서만 · CI 는 건너뜀) · 시험 52/52

## 쉬운 말 결론
1. 시험 서버의 문이 Wing 의 개인정보 안내 화면을 넘겨 주지 않던 것을 고쳤다. 같은 까닭으로 막히던 아이콘 · 검색 로봇용 파일 2개도 같이 열었다.
2. 지금 켜져 있는 시험 서버에는 아직 반영되지 않았다. #456 을 머지하고 시험 서버를 다시 켜야 폰에서 열린다. 폰에서는 아직 열어 보지 않았다(미검증).
3. Wing 에 새 화면이 생겼는데 문의 목록에 없으면 빨강이 되는 시험을 넣었다. 다만 relay 의 CI 에는 storeport 가 없어서, Air 에서 시험을 돌릴 때만 잡는다.

## 길 × 문 (storeport origin/main 의 `apps/wing/src/app` · `public` 에서 읽음)
| Wing 의 길 | 전 | 후 |
|---|---|---|
| `/privacy` (`?lang=ko` 포함) | 404 | 200 |
| `/icon.svg` | 404 | 200 |
| `/robots.txt` | 404 | 200 |
| `/sitemap.xml` | 404 | 200 |
| `/api/ask` · `/api/bag` · `/api/photos` · `/api/photos/*` | 지남 | 지남 |
| `/id` 와 그 아래 전부(로그인 · 비밀번호 다시 정하기 · 이메일 확인 · 대화 링크 · 장바구니 링크) | 지남 | 지남 |

- 없는 화면 `/id/no-such-page` → Wing 의 "Page not found"(404).
- `/id` 없이 지어낸 주소(`/no-such`)와 나라를 뺀 주소(`/cart` 등)는 전처럼 문의 `Not found` 다.
- `/health.json` 은 Docker 로 구울 때만 생기는 파일이라 시험 서버의 Wing 에는 없다. 넣지 않았다.

## 선택지
- A 목록에 채운다 / B 정해 둔 것 말고는 모두 Wing 으로.
- 채택: A.
- 이유: B 는 공용 코어(`serve.mjs`)를 바꿔야 하고, "모르는 주소는 Wing 에 닿지 않고 로그에 남는다"는 지금 시험(R0-1219-LT)을 뒤집는다.

## 실측
- 관련 시험 6파일 `node --test`: wing-routes 2 · wing-door 6 · wing-address 1 · wing-ask 27 · one-shop-adapter 9 · front/adapters 7 = **52/52**, 실패 0 · 건너뜀 0(Air).
- 거꾸로: manifest 를 옛것으로 되돌리면 새 시험 3개가 모두 빨강이고 막힌 주소 4개를 댄다.
- 진짜 Wing: 이미 떠 있던 시험 Wing 에 읽기(GET)만 하며, 빈 포트 18471(옛 설정) · 18472(새 설정)에 문을 따로 띄워 견줌 → `/privacy` 404 → 200, 제목 "Privacy", `?lang=ko` 는 "개인정보 처리방침". 로그인 화면의 링크도 `/privacy` 다. 띄운 둘은 껐고 남은 것 0.
- CI #456: sim-unit 초록(돈 시험 915 · 문제 0) · charter 초록 · dup-gate 초록 · sim-e2e 는 건너뜀.
- 헌장 검사 합계 36 = main 36(늘지 않음).
- 타입 검사 · lint: 돌리지 않음(이번에 바꾼 것은 JSON 과 `.mjs` 시험뿐).
- 원격 커밋 = 내 HEAD `5df94960`(`git ls-remote` 로 확인).

## 내기 전에
- storeport 를 고침 → 안 고침. storeport 는 읽기만 했고, 바뀐 파일은 모두 relay 에 있다.
- 늘 켜진 sim 을 만짐 → 켜고 끄지 않음. 떠 있던 시험 Wing(8385)에 읽기 요청만 보냈다.

## 범용 5항
1 · 2 · 3 · 4 = 해당 없음(intake · 레인 · 화면 · 단계 사진을 만지지 않음). 5 = `sim/core` 변경 0 · 헌장 합계 그대로.

## 적힌 범위 밖에서 만진 것
- `.github/workflows/sim-unit-known-skip.txt` 에 시험 하나를 등록했다(까닭 한 줄 포함). 등록하지 않은 건너뜀은 CI 가 빨강으로 본다.

## 다음 일감으로
1. 낡음 검사를 저절로 돌게: `ds wing on` 이 켤 때 받은 storeport 커밋으로 같은 검사를 하고 막힌 길을 켜기 글에 적는다. `boot.json` 을 만져야 해서 KH(#455)와 겹쳐 이번에는 뺐다.
2. 없는 화면의 "처음으로" 링크는 `/` 로 간다(storeport `apps/wing/src/app/not-found.tsx`). 시험 서버에서 `/` 는 설계심 화면이라 가게가 아닌 설계심이 열릴 것이다. 코드로만 보았고 눌러 보지는 않았다.

이연 순증감: +2 (새로 미룸 2 − 끝낸 것 0)
