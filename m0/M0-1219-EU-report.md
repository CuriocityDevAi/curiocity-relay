M0-1219-EU · curiocity-relay #428 · 내려받기

**쉬운 말 결론**
1. Kyu 말씀이 맞았습니다. 설계심의 틀에 내려받기 허락이 없어 브라우저가 조용히 막고 있었고, 그 허락 하나만 더했습니다.
2. 크롬 계열과 사파리 계열 브라우저 모두, 고치기 전에는 파일 0개, 고친 뒤에는 한 번 눌러 파일 1개가 떨어집니다.
3. 머지하고 설계심을 새로 조립 · 새로 고침해야 Kyu 화면에 들어갑니다. 실제 아이폰과 실제 [결과 파일 받기] 단추는 아직 눌러 보지 못했습니다.

## 못 했거나 미검증
- 미검증: 실제 아이폰 사파리. 맥에서 도는 WebKit 으로만 확인했습니다.
- 미검증: 실제 상담봇 관리자 화면. 그 코드(`apps/careagent-admin/src/pages/trial/batch/index.tsx` 의 `saveFile`)와 같은 꼴의 시험 화면으로 확인했습니다.
- 안 함(REQ 2): 막혔을 때 한 줄 알림. 브라우저가 막았다는 신호를 페이지에 주지 않아 `bridge.js` 에서 내려받기 누름을 따로 살펴야 하고, 파일 범위 밖입니다. 칸은 이제 막히지 않지만 합본 · 제안 시안 틀에서는 여전히 조용히 막힙니다.

## 바꾼 것
- `sim/core/shell/app.js` · `sim/core/build/dev-host.html`: sandbox 에 `allow-downloads` 추가
- 새 시험 `lane-download.e2e.spec.mjs`(브라우저) · `frame-sandbox.test.mjs`(CI 에서 돎), `lane-host.playwright.config.mjs` 에 새 시험 등록
- `.github/workflows/sim-unit-floor.txt` 874 → 880. 지시의 파일 목록에는 없지만, 시험이 늘면 올리라는 그 파일의 규칙을 따랐습니다.

## 실측
| 명령 | 결과 |
|---|---|
| `playwright test -c …/lane-host.playwright.config.mjs lane-download` · 고치기 전 | 종료 1 · Chromium 과 WebKit, 설계심과 dev-host 모두 파일 0개 |
| 같은 시험 `--repeat-each=5` · 고친 뒤 | 종료 0 · 18 passed · 2 flaky |
| `lane-(up\|wrap\|host)` | 종료 1 · 37 passed · 1 flaky · 1 failed |
| `cd sim && npm run test:unit` | 초록 · 880개 · 문제 0건 |
| `sim-charter-check.sh --mode report` | 합계 36 (고치기 전 36) |
| PR CI | charter · dup-gate · sim-unit · toy replay · result 통과 · sim-e2e 는 건너뜀 |

- flaky 는 모두 WebKit 이 시험용 page 를 여는 단계에서 멈춘 것입니다. 설정 파일에 이미 적힌 현상이고, 다시 돌려 통과했습니다.
- failed 1건은 `lane-wrap` "타임라인: 칸 셋 이하는…" 입니다. 고치기 전 코드로 3번 돌려도 똑같이 첫 번째가 빨강이라 이번 변경과 무관합니다.
- 원격 가지 `M0-1219-EU` = 내 HEAD `687bc61ce24c8561af0a21a91fb3ed192aadf011` 확인.

## 내기 전에
- 다른 허락까지 넓힘 → 아님. 틀 여섯 곳의 허락을 시험으로 못 박았고, 합본 · 제안 시안 틀 네 곳은 그대로입니다.
- 단추를 여러 번 눌러야 됨 → 아님. 칸 셋에서 한 번 눌러 파일 1개, 0.5초 뒤에도 1개입니다. 처음에 가끔 빗나간 것은 설계심이 켜지는 약 0.1초 사이에 칸이 32px 내려가 로봇 클릭이 칸 머리에 맞은 것이었습니다(좌표로 확인).

## 범용 5항
1. intake app 필드: 해당 없음 (intake 안 건드림)
2. 레인 수 무관: 새 시험이 칸 셋을 모두 돕니다. 새 화면이 없어 가로 스크롤은 따로 재지 않았습니다.
3. whereOf 레인 3개: 해당 없음 (`whereOf` · `targetLabel` 안 건드림). CI 의 견본 앱 재생(toy replay)은 통과.
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: 새로 늘지 않음 (합계 36 그대로)

## 선택지
- A 칸이 보이자마자 누르기 · B 칸 자리가 멎은 뒤 누르기
- 채택: B
- 이유: A 는 위의 32px 이동과 겹쳐 내려받기와 무관하게 가끔 빨강이 됩니다.

## 다음 일감으로
- 합본 · 제안 시안 틀에서 내려받기가 막힐 때의 한 줄 알림
- `lane-wrap` "타임라인: 칸 셋 이하는…" 시험이 첫 번째에 빨강인 것

## 이연 순증감
+1 (새로 미룬 것 1: 막혔을 때 알림 − 끝낸 미룬 것 0)
