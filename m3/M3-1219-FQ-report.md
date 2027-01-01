M3-1219-FQ · relay #456 APPROVE · blocker 0 nit 1 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 5df949606a8471e0804756d5ca8aa831165c45dc

## 쉬운 말 결론
1. 정말 된다: 진짜 Wing 을 따로 띄워 보니, 전에는 "Not found" 이던 개인정보 화면이 이 PR 에서는 열린다(한국어도).
2. 안전하다: 열린 것은 정해 둔 길 넷(개인정보 · 아이콘 · 검색 로봇용 파일 둘)이다. 지어낸 주소는 전처럼 막히고, 늘 켜진 설계심은 그대로다.
3. 머지해도 된다. 합친 뒤 시험 서버를 껐다 켜야 폰에서 열린다. 폰에서는 아직 안 열어 봤다(미검증).

Kyu 확인 항목: 도구 — 합친 뒤 시험 서버를 껐다 켜고, 폰으로 Wing 로그인 화면의 개인정보 글을 누르면 안내 화면이 열린다.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/456#pullrequestreview-6586616159
- 같은 계정이라 승인이 막혀, 첫 줄이 `판정: APPROVE` 인 COMMENT 리뷰다.

## blocker 로 볼 것 다섯
| # | 본 것 | 결과 |
| --: | --- | --- |
| 1 | 연 길 넷 | `/privacy` · `/icon.svg` · `/robots.txt` · `/sitemap.xml`. 상품 서버 · 관리 화면 · 가짜 폰 · 설계심의 길과 겹치지 않는다 |
| 2 | 같이 열린 것 | `/no-such` · `/cart` · `/privacy-all` · `/api/brand-new` 는 전처럼 문의 404. `/privacy/` 아래의 없는 주소만 새로 Wing 으로 가고, Wing 이 `/id/privacy/…` 로 돌린다. 다른 sim 앱의 목록은 안 바뀜 |
| 3 | 낡음을 잡는 시험 | CI 는 건너뛴다. push 훅도, 러너가 돌리는 줄도 없다. Air 에서 직접 돌릴 때만 잡는다. main 에는 없던 검사라 나빠진 것은 아니다(nit) |
| 4 | 늘 켜진 sim | `meros-pos-cd` 를 띄우고 Wing 설정을 읽지 않는다. `sim/core` 변경 0 |
| 5 | 실제로 띄움 | 아래 표 |

| 주소 | main 설정 | 이 PR 설정 |
| --- | --- | --- |
| `/privacy` | 404 | 200 · "Privacy" |
| `/privacy?lang=ko` | 404 | 200 · "개인정보 처리방침" |
| `/icon.svg` · `/robots.txt` · `/sitemap.xml` | 404 | 200 |
| `/id/no-such-page` | Wing 의 "Page not found" 404 | 같음 |
| `/` | 설계심 | 같음 |

- Wing 은 이미 구워 둔 storeport `ad42d5f` 의 복사본이다. 상품 서버는 빈 답을 주는 가짜라, 첫 번째 재기에서 `/sitemap.xml` 이 500 이었다. 가짜에 상품 길을 채우니 200 이 됐다.
- 개인정보 화면이 부르는 주소 25개 가운데 23개가 200. 나머지 둘(`/bridge.js` · `/vendor/html-to-image.js`)은 설계심을 조립할 때 생기는 파일인데, 이번 문은 조립하지 않은 빈 셸로 띄워서 없었다.

## nit 1
1. 낡음 검사가 저절로 도는 자리가 없다. `ds wing on` 이 켤 때 같은 검사를 하게 하는 것이 맞다(M2-1219-KI 리포트의 "다음 일감" 1번). 이 시험은 그 컴퓨터가 마지막으로 받은 storeport 를 읽으므로 먼저 fetch 해야 한다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --: | --- |
| `node --test --test-concurrency=1` wing-routes · wing-door · wing-address · wing-ask · one-shop-adapter · front/adapters | 0 | 52/52 · 건너뜀 0 |
| `node --test` compose · sim-up · no-body-log | 따로 안 적음 | 46/46 · 실패 0 |
| 문 견주기 스크립트(main 설정 · PR 설정) | 따로 안 적음 | 위 표 |
| `sim-charter-check.sh --mode report` | 따로 안 적음 | 합계 36 |
| CI sim-unit(#456 로그) | 초록 | 915 통과 · 알려진 건너뜀 1 · 문제 0 |

- 시험 합계 98/98. `git merge-tree` 로 본 main 과의 충돌 0.
- 타입 검사 · lint: 돌리지 않음(JSON 과 `.mjs` 시험만 바뀜).
- 진짜 AI · 결제 · 메시지 0. Wing 에는 바깥 연결을 막는 장치를 끼웠고, 막힌 시도 기록도 없었다.
- Kyu 의 시험 서버는 꺼져 있었고 만지지 않았다. 내가 띄운 것은 184xx 포트뿐이고 모두 껐다(남은 것 0). 리뷰용 worktree 와 임시 복사본도 지웠다.

## 범용 5항
1 · 2 · 3 · 4 = 해당 없음(intake · 레인 · 화면 · 단계 사진을 만지지 않음). 5 = 통과(`sim/core` 변경 0 · 헌장 합계 36, M2-1219-KI 리포트가 적은 main 값과 같음).

이연 순증감: 0 (새로 미룸 0 − 끝낸 것 0 · nit 1 은 M2-1219-KI 가 이미 미룬 것)
