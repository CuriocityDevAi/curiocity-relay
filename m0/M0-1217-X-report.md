M0-1217-X · relay #347 · head 107053717 · 단위 470(바닥 470) · 새 e2e 1/1 ×3 · sim-flow 103/103 · charter 합계 36(main 36)

**쉬운 말 결론**
1. 설계심 맨 위 "오케에게 보내기" 단추 바로 왼쪽에 "시험으로 보내기 (일감 안 만듦)" 체크가 생겼습니다. 기본은 꺼져 있고, 보내고 나면 다시 꺼집니다.
2. 체크를 켜고 보낸 말풍선은 채널의 시험 칸(`_test/`)에 저장됩니다. 감시 장치는 이 칸을 읽지 않으므로 허브 일감이 생기지 않습니다. 감시 장치 시험(옛 자리와 새 자리 둘 다 0건)으로 확인했습니다.
3. 체크를 끄고 보낸 진짜 말풍선은 예전처럼 `bubbles/` 최상위에 저장됩니다. e2e로 확인했습니다.

막힘: 없음 (감시 장치는 `bubbles/` 최상위만 읽어서 새 자리 `bubbles/<app>/_test/`도 이미 빠짐 · 감시 장치 코드는 안 바꿈)

## 바뀐 것 (relay 가지 M0-1217-X · 커밋 107053717 · 기준 origin/main 88277dd4e ⊇ 0a6a6f3ce)
- `sim/core/shell/app.js` (보내기 부분만): 체크 · `payload.test = true` · 성공하면 체크 꺼짐, 실패하면 켜진 채 둠 · 시험 토스트 · 말풍선에 `test: true` · 시험 말풍선은 접수 폴링 생략 · [보내고 계속] 경로도 같은 체크를 따름
- `sim/core/build/serve.mjs` `/sim/inbox`: `body.test === true` → `saveBubble(record, files, { test: true })`
- `sim/core/store/channel.mjs`: `saveBubble`/`writeBubble`에 호출 단위 `test` 옵션 추가(`channelRelAt(test, …)`) · 새 자리 `bubbles/<app>/_test/` · 옛 자리 `bubbles/_test/` · 기록에 `test: true` · 커밋 글 `bubble (test): …` · `SIM_CHANNEL_TEST` 동작은 그대로
- 시험: `channel-app.test.mjs` 단위 4개 · `sim-channel-watch.test.mjs` 1개(`_test/` 두 자리 → newItems 0) · 새 e2e `scripts/__tests__/sim-send-test/` · `sim-unit-floor.txt` 466 → 470
- 손대지 않은 것: 감시 장치 · intake.js · sidebar.js · proposal.js · renderer.js · flow.js · app.js 머리줄 안내 · 실채널 · 8094/8095 · 러너 폴더

## 실행 명령 · 종료 코드 (로그 = /private/tmp/claude-501/s/733985662758/scratchpad/)
| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 돈 시험 470 · 문제 0 |
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` | 0 | 64/64 |
| `playwright test -c scripts/__tests__/sim-send-test` ×3 (own-stack · 로컬 bare 채널 · 포트 8089/8090대) | 0·0·0 | 1/1 ×3 (e2e-1/2/3.log) |
| 망가뜨리기: serve.mjs `saveOpts` 전달 제거 후 같은 e2e | 1 | 빨강(Expected length 1 · Received 0) · e2e-break.log · 되돌림 · 커밋 안 함 |
| `playwright test -c scripts/__tests__/sim-flow2-intake` | 0 | 2/2 (intake.log) |
| `playwright test -c scripts/__tests__/sim-flow` | 0 | 103/103 (flow.log · 15.0분) |
| `bash scripts/sim-charter-check.sh --mode report` (가지 / main) | 0 | 36 / 36 |

- 실 브라우저 스크린샷(Playwright · 1440): 체크를 켠 보내기 화면 `/private/tmp/claude-501/s/733985662758/scratchpad/shots/send-test-checked-1440.png` · 보낸 뒤 화면 `/private/tmp/claude-501/s/733985662758/scratchpad/shots/send-test-sent-1440.png`
- 참고: 첫 망가뜨리기 시도는 "허브 동시 상한(3) 초과"로 백엔드가 뜨지 않았습니다(환경 문제). 다시 돌려 빨강을 확인했습니다. sim-flow 첫 실행은 실행 중 main 비교를 하느라 잠시 stash한 일이 있어 중단하고 깨끗하게 다시 돌렸습니다(위 103/103이 그 결과).
- CI: PR을 연 직후라 결과를 보지 않음(미검증).

## 선택지 · 채택 · 이유
- 체크 자리: A 보내기 단추 옆 / B ⌘O 확인 띠 / C 말풍선마다 → **A 채택**. ⌘O→Enter도 같은 보내기를 거치므로 한 자리에서 둘 다 다룹니다. C는 "켜면 전부 시험" 요구와 맞지 않습니다.
- 보내고 나면 꺼짐(실패하면 켜진 채 둠): 켜진 채 남으면 진짜 신고가 조용히 시험 칸으로 가 버립니다. 반대로 실패했을 때 꺼 버리면 [다시 보내기]가 진짜 신고가 되어 일감이 생깁니다.

## 범용 5항
- 1 · 5 (이번 범위): 말풍선 기록의 `app`/`app_id`는 기존대로 설정 id(`withApp`)에서 옵니다. 새 자리 `<app>`는 `setChannelApp`(설정) 값입니다. 코어 · e2e에 앱 이름이나 레인 이름을 박지 않았습니다(e2e는 첫 레인의 [화면 전체]를 씀). charter 36 = main 36. intake를 쓰는 코드는 바뀌지 않았습니다.
- 2 · 3 · 4: 해당 없음 (새 화면 · 팝업 · 레인 함수 없음)

## 이연 순증감
- 새로 미룬 것 1: 상태 문구 사다리와 사이드바의 "시험" 표시(intake.js · sidebar.js 주인 머지 뒤)
- 끝낸 미룬 것 1: M0-1217-PBB 6절 B안 (오케 판단 대기였던 것)
- **순증감 0**
- 기록만: 시험 말풍선 첨부를 다시 읽는 `bubbleFilePath`는 진짜 자리만 봅니다. 시험 말풍선은 원래 화면 목록에 나오지 않으므로 영향은 없습니다.
