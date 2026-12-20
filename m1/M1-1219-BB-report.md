M1-1219-BB · relay #387 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 4aa17b12636c3af90a2d7a4b02df8e22c44526d9

## 쉬운 말 결론
1. **정말 된다.** 견본 앱 둘을 묶어 직접 띄웠다. 칸 넷이 다 뜨고 서버 프로세스는 1개다. 둘째 앱에서 전구를 켜면 첫째 앱의 표시 칸도 켜진다.
2. **묶지 않은 앱은 전과 같다.** 앱 5개를 main 과 나란히 조립하고 켰다. 조립한 파일 · `/sim-config.json` 답 · 켤 때 로그가 모두 같았다.
3. **머지해도 된다.** 일감 2 · 4a 를 막는 것은 없다. 다만 4a 가 꼭 알아야 할 것이 둘 있다(아래).

**Kyu 가 볼 것**: 없음(밑바닥 공사).

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/387#pullrequestreview-6431291084
올리기 전에 리포와 번호를 두 번 확인했고, 올린 뒤 주소가 `curiocity-relay/pull/387` 인 것도 확인했다. 같은 계정이라 COMMENT 리뷰로 올렸고 첫 줄이 `판정: APPROVE` 다.

## 돌린 것
| 무엇 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 776개 · 문제 0 |
| `compose.test.mjs` ×3 | 종료 0 · 10/10 세 번 |
| 견본 둘 묶어 띄우기(임시 사본 · 빈 포트) | 서버 1개(`ps`) · 칸 넷 · `--look` 초록 1/1 · 가로 넘침 0 · 끝난 뒤 남은 프로세스 0 · 포트 0 |
| 칸 이름이 겹친 묶음 | `assemble` · `serve` 둘 다 종료 1 · `칸 이름 'ca' 이 겹침 (sample-toy · toy-replay)` |
| 묶지 않은 앱 5개 main 대조 | 모두 같음 (화면 파일은 가짜로 대신함) |
| 실제 POS + Wing 설정 묶어 읽기(띄우지 않음) | 칸 다섯 · commerce 는 POS 서버 하나를 가리킴 · `backend_from` 을 빼면 까닭을 대고 멈춤 |
| `sim-charter-check.sh --mode report` | 36 · main 도 36 |
| `sim-flow` 화면 시험 103개 | 종료 0 · 103 passed (19.7분) · 새 DB 한 벌 |
| CI | 초록 (`sim-e2e` 는 건너뜀) |

## 망가뜨리기 (버리는 사본에서)
- 같은 서버 합치기를 뺌(`planBoot` 의 건너뛰기) → 빨강 4개. `shared_id` 잇기를 뺌 → 빨강 9개.
- 칸 이름 겹침 검사를 뺌 → 빨강 2개.
- 안 고친 사본 → 10/10 초록.

## 일감 2 · 4a 를 막나
1. **나눠 쓰는 서버의 포트가 늦게 넘어감**(`stack.mjs:232`): 막지 않는다. 다시 만들어 봤다 — 뒤 단계가 받은 값이 `ONE=63082 TWO=undefined` 였다. 4a 가 가게 서버를 8386 에 띄우면 Wing 앞단의 기본값과 맞는다.
2. **iframe 막**: 막지 않는다. POS · Wing 칸은 같은 주소다.
3. **`channel-interrupted` 가 가끔 빨강**: 막지 않는다. 이번 단위 시험에서는 안 났다.
4. **CHANGELOG 한 줄**: 막지 않는다.

PR 본문에 없는 것 둘:
- **4a**: Wing 의 `commerce` 를 남의 서버로 돌리면 Wing 의 `boot.json` 이 통째로 안 돈다. Wing 화면 서버(8387)와 시작 기록(`wing-p8386.json`)도 그 안에서 나오므로 같이 빠진다. 묶은 뒤 남는 단계는 `storeport · wing.bank · wing.storefront` 뿐이다. 4a 의 `boot.json` 이 이 둘을 직접 만들어야 한다.
- **2**: `sim-up.mjs:54 · 57 · 218` 은 구성 자신의 설정만 읽는다. 그대로면 묶인 앱이 미리 구워야 하는지 모르고, 칸마다 200 인지도 안 본다. `loadAdapter` 로 바꾸면 된다(일감 2 의 파일).

## nit 3
1. `adapter-manifest.mjs:111-114` — 경로가 **똑같을 때만** 멈춘다. 서로 다른 서버가 `/` 와 `/shop` 을 받으면 조용히 지나가고 `/shop/x` 가 앞에 적힌 `/` 서버로 간다(재현함). POS + Wing 에는 이런 경로가 없다.
2. `docs/plans/sim-contract-v3/cross-app.example.json` — 구성 견본이 새 스키마와 안 맞는다(`primary` · `lanes` · `boot` · `external_callbacks` 없음 · `lane_id` 옛 규칙). 보고 베끼면 틀린다.
3. `stack.mjs:131` — 재생은 `primary` 가 아니라 **처음 뜬** 서버의 포트를 쓴다. 둘이 다른 묶음에서는 어긋난다(코드로만 읽음).

## 요구 대조 (M3-1219-AV)
- 묶어 읽기 · 같은 서버 한 번: 됨 · `adapter-manifest.mjs:80 · 145 · 235`
- 칸이 다 뜨는 시험: 됨 · `compose.test.mjs:175`
- 칸 이름이 겹치면 멈춤: 됨 · `adapter-manifest.mjs:159` · `compose.test.mjs:70 · 164`
- 첫째 서버를 설정으로: 됨 · `adapter-manifest.mjs:116` · `serve.mjs:135` · `compose.test.mjs:92`
- 묶음이 아닌 앱은 그대로: 됨 · `adapter-manifest.mjs:148` · `compose.test.mjs:121`
- 103개 초록: 됨 · 103/103
- 주인 파일: 코드는 적힌 6개만 고침. 나머지는 시험 · 바닥 값 · 사진

## 범용 5항 — 통과 2 · 해당 없음 3 · 빠짐 0
1. intake `app`: 해당 없음. 채널에 쓰는 코드는 안 바뀌었고, 구성은 `channel` 을 물려받지 않는다.
2. 레인 수 무관: 통과. 새 화면은 없고 칸 수를 가정하지 않는다. 칸 넷에서 가로 넘침 0.
3. `whereOf` 레인 3개: 해당 없음(안 건드림).
4. 단계 사진: 해당 없음(안 건드림).
5. 앱 이름 · 경로 금지: 통과. 더한 줄에 앱 이름 0 · charter 는 늘지 않음.

미검증: Safari · 묶음을 `sim-up` 으로 켜기(일감 2) · POS + Wing 을 실제로 띄우기(4a).

## 정리
- 이번 화면 시험이 쓴 DB · 폴더 · 포트 8092 는 시험이 끝나며 치워졌다. 리뷰용 워크트리 둘도 지웠다.
- 같은 시간에 돈 포트 8090 한 벌(`storeport_replay_8090_…`)은 다른 세션 것이라 건드리지 않았다.
- 코드 수정 0 · 커밋 0 · 실채널 · 8094/8095 · 러너 폴더에 쓴 것 0.

이연 순증감: +5 (새로 적음 5 = nit 3 + 일감 2 · 4a 에 알릴 것 2 − 끝낸 것 0)
