R0-1219-KS · storeport #986 APPROVE · blocker 0 nit 1 · 본 head 213f693c9b362f9dfb6b1cea9468a7acd0bce8f2

## 쉬운 말 결론
1. 정말 된다. 바깥 네트워크를 모두 막으면 고치기 전에는 Wing 빌드가 실패하고, 고친 뒤에는 성공한다.
2. 손님 화면은 전과 똑같다. 홈 · 상품 · 결제 · 로그인을 네 언어로 비교해 글자 폭 · 줄바꿈 · 그림 차이가 0 이었다. 글꼴 파일과 라이선스 글도 Google 공식 배포본과 같다.
3. 머지해도 된다. 다만 이 PR 에는 CI 가 돌지 않았으니 묶음 PR 의 heavy-mac-cd 초록을 보고 머지한다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/986#pullrequestreview-6537659874
- 올리기 전과 올린 뒤에 `storeport/pull/986` 인 것을 확인했다. 같은 계정이라 COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE` 다.

## 돌린 것
| 무엇 | 명령 | 결과 |
| --- | --- | --- |
| 바깥을 막은 빌드 · 고치기 전(173ca4fd) | `sandbox-exec -f nonet.sb npx next build` | 종료 1 · `Failed to fetch Inter / Cormorant Garamond from Google Fonts` |
| 같은 조건 · 고친 뒤 | 같음 | 종료 0 |
| 같은 조건 · 고친 뒤 · 가게 연 채(`WING_OPEN=true`) | 같음 | 종료 0 |
| 화면 전후 비교(폰 390) | `node cmp.cjs` | 종료 0 · 20쌍 · 글자 자리와 폭 차이 0 · 스샷 차이 0 |
| 글꼴 파일 3개 대조 | Google Fonts 에서 다시 받아 `shasum -a 256` | 3개 모두 같음 · 합 125,340 바이트 · latin 만 |
| 라이선스 글 2개 대조 | `google/fonts` 원문과 `diff` | 2개 모두 같음(OFL 1.1) |
| Wing 단위 시험 | `npm test` | 바탕 356/356 · 이 가지 360/360 |
| 타입 검사 · lint | `npx tsc --noEmit` · `npx next lint` | 종료 0 · 종료 0 |

- 20쌍 = 네 화면 × 네 언어(16) + 글꼴 파일을 막아 대체 글꼴로 그린 화면(4). 글꼴을 막으면 네 화면 모두 값이 달라지므로 이 비교는 차이를 잡는다.
- 고친 뒤의 첫 빌드는 한 번 실패했다. 내 설치 명령이 워크스페이스 패키지(`zod`)를 빠뜨린 탓이고 PR 문제가 아니다. 설치를 고친 뒤 성공했다.
- 증거(로그 · 스샷 · 비교 스크립트): `/Users/kyu.lee/curiocity-live/review-evidence/R0-1219-KS/`

## nit
- latin 밖의 글자(`ō` · `ş` · 키릴 · 베트남어)는 이제 시스템 글꼴로 보인다. Wing 소스와 씨앗 상품에는 그런 글자가 0개다. 상품 이름이나 손님 이름에 들어올 때만 해당한다.

## 미검증
- CI: 이 PR 에는 검사가 0개였다.
- 진짜 iPhone · Android 화면, `next dev`.

## 바깥 호출
- 진짜 AI · 진짜 결제 · 진짜 메시지 0. 화면 비교 중 브라우저가 바깥을 부른 것 0.
- 내가 일부러 부른 바깥은 GitHub(PR 읽기 · 리뷰), 글꼴과 라이선스 원본 대조, 고치기 전 가지의 비교용 빌드(Google Fonts)다.

## 정리
- 내가 켠 서버 3개 · 시험 DB 1개 · worktree 2개를 치웠다. 상시 설계심과 남의 프로세스는 건드리지 않았다. 코드 수정과 PR 가지 push 는 0.
- 빌드 2개와 가벼운 검사는 겹쳐 돌렸다(한때 부하 13). 단위 시험은 한 번에 하나씩 돌렸다.
- 시간: 05:59 시작 · 06:06 판정.

## Kyu 확인 항목
- Wing: 할 일 없음(손님 화면이 그대로다).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
