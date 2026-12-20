R0-1219-CF · storeport #687 APPROVE · blocker 0 nit 0 · 본 head cc66f210c4b81b94a762b1afa2ef43b0445c3854
(같이 본 것: storeport #683 APPROVE · blocker 0 nit 2 · head d9165a2cef86485bf80cb858ab1790ca2c53a454 / relay #390 APPROVE · blocker 0 nit 1 · head 1b2d427d927c432877d2facf64e45d017bcd4be7)

## 쉬운 말 결론
1. **정말 된다.** 셋을 합쳐 `care on` 하니 8초에 떴고, 직접 쓴 글에 답이 나온다. AI 는 아직 가짜다.
2. **안전하다.** 열쇠 글자는 열쇠 파일에만 있다. 다른 프로그램 · 로그에 0건이고, 다른 사이트가 부르면 막힌다. 끄면 남는 것이 없다.
3. **셋 다 머지해도 된다.** 진짜 열쇠는 #687 과 #390 이 둘 다 머지된 뒤에 넣는다.

**Kyu 확인 항목**: 없음(합친 뒤 `ds care on`).

## 리뷰 주소 (리포 · 번호 · head 를 올리기 직전과 올린 뒤에 확인함)
- https://github.com/CuriocityDevAi/storeport/pull/687#pullrequestreview-6432053242
- https://github.com/CuriocityDevAi/storeport/pull/683#pullrequestreview-6432053355
- https://github.com/CuriocityDevAi/curiocity-relay/pull/390#pullrequestreview-6432053501

같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## nit (머지를 막지 않음)
1. #683: `vite.config.ts` 의 "가짜 로그인의 표 …" 주석이 두 번 있다. `configure` 위의 줄을 지우면 된다.
2. #683: 브라우저가 `sec-fetch-site` 를 안 보내는 평문 주소(`vite --host` 로 연 Wi-Fi 주소 등)에서는 같은 화면의 POST 도 401 이 된다. 헤더만 흉내 내 확인했다. `ds care on` 은 127.0.0.1 과 https 문만 써서 해당 없다.
3. #390: `--browser webkit` 걷기가 여전히 빨강이다. R0-1219-BZ 의 nit 1 과 같은 까닭(걷기 도구의 문이 "이 주소로는 열 수 없습니다" 로 막힘)이고 이번 커밋 탓이 아니다.

## 실측
storeport main `a7913d92` + #687 + #683 을 합친 로컬 커밋(push 안 함) · relay `1b2d427d9` · 임시 HOME · 표시 글자를 열쇠로 넣음.

| 명령 | 결과 |
| --- | --- |
| `node scripts/sim-up.mjs care on` | 종료 코드 0 · 8초 · 서버가 "AI 열쇠 있음" 이라고 말함 |
| `ps -axEww` 에서 표시 글자 찾기(뜬 직후 · 다 쓴 뒤) | 모든 프로세스의 명령 · 환경에 0건. 서버와 esbuild 에 파일의 자리만 보임 |
| 임시 HOME · 임시 DB · 로그의 파일 약 16,900개에서 찾기 | 열쇠 파일 말고는 내 측정 스크립트의 캐시 1개뿐 |
| 같은 화면(Chromium · WebKit) | 읽기 3개 · 시험해 보기 POST 모두 200 · 답이 나옴 |
| 다른 포트 · `localhost` 의 화면에서 부르기(두 브라우저) | 기록된 부름 모두 401 (그림 부름은 WebKit 만 기록됨) |
| 헤더만 흉내: 다른 origin · `null` · cross-site · same-site | 401 · 모르는 Host 는 403 |
| `walk/run.mjs … --only trial-direct,trial-own-text,menu` | Chromium 3/3 · 종료 코드 0 / WebKit 0/3 · 종료 코드 1 (nit 3) |
| `node scripts/sim-up.mjs care off` | 종료 코드 0 · 프로세스 · 포트 · 임시 DB 0 |
| 열쇠 파일 644 로 켜기 | 까닭을 말하고 멈춤 · 종료 코드 1 · 로그에 열쇠 0건 |
| storeport `vitest run tests/serve-admin.test.ts` | 26 통과 · 종료 코드 0 |
| storeport `apps/careagent-admin` `vitest run` | 90 통과 · 종료 코드 0 |
| relay `cd sim && npm run test:unit` | 796 통과 · 0 실패(바닥 값 796) · 종료 코드 0 |
| relay `node --test scripts/__tests__/cmds.test.mjs` | 23 통과 · 0 실패 |
| CI | #687 · #683 성공 6 건너뜀 2 / #390 성공 5 건너뜀 1. 실패 0 |
| 머지 충돌 | #687 · #683 은 GitHub 가 MERGEABLE · #390 은 UNKNOWN 이라 `git merge-tree` 로 보니 충돌 없음 |

시험 합계 935 통과 · 0 실패. 진짜 AI · WhatsApp · 결제 호출 0.

## 미검증 · 측정의 빈칸
- macOS 가 `/bin/sh` 와 postgres 의 환경을 안 보여 준다. 둘이 `PATH` 와 `LC_ALL` 만 받는 것은 코드로 봤다.
- 파일 찾기에서 `node_modules` 안은 뺐다.
- 진짜 Tailscale 문 · 진짜 Safari 앱 · 맥북에서 `ds care key` 는 해 보지 않았다(열쇠 넣기는 `app-key.mjs set` 을 바로 불렀다).
- 걷기 5개 중 all-menus · reload 는 돌리지 않았다.

## 알려 둘 것
- 안쪽 포트를 바꾸는 값이 안 먹어 시험하는 약 10분 동안 기본 포트 8374~8376 을 썼다(바깥 문은 18390). 상시 서버 8094/8095 는 안 건드렸고, 다 내렸다.
- WebKit 시험이 처음 세 번 멈췄다. 세 번째는 앱을 열기 전에 멈춘 것을 확인했고, 다시 돌리니 끝까지 됐다. 멈춘 까닭은 모른다.
- 내 실수: 명령 하나에 `ln -sfn /nonexistent /dev/null` 이라는 필요 없는 줄을 넣었다. 권한이 없어 바뀌지 않았고 `/dev/null` 이 그대로인 것을 확인했다.
- 내가 만든 워크트리 둘과 임시 HOME 은 지웠다. 로그는 `/private/tmp/claude-501/s/194435817631/scratchpad/out/` (재부팅하면 없어질 수 있음).

이연 순증감: +2 (새로 미룬 것 2 = #683 nit 둘 − 끝낸 것 0). #390 nit 은 BZ 때 이미 센 것이다.
