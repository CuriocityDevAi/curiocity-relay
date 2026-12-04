# Kyu 결정 — kyu-bridge 꺼 둠 · ci-watch-web 미사용 (2026-12-04 16:09~16:13 WIB)

## Kyu 원문
- 16:09 "근데 ci-watch 는 이제 더 안쓰고, tower 로 바꿨는데, 이건 왜 ci-watch 로 남아있지?"
- 16:12 "안쓰면 꺼두자." (kyu-bridge)

## 확정
1. **kyu-bridge(com.curiocity.kyu-bridge · test-portal 데몬 · 9876) 꺼 둠** — `launchctl disable` + `bootout` 완료(16:13 · list 에 없음 · 재부팅해도 안 켜짐).
   - 근거: 요청 0건(포털·k0 loop 미사용) · #144 적용 뒤에도 RSS 384MB.
   - 다시 켤 때 1줄: `launchctl enable gui/$(id -u)/com.curiocity.kyu-bridge && launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.curiocity.kyu-bridge.plist`
2. **감시 화면 정본 = tower(터미널 · scripts/tower.mjs)**. 브라우저용 `ci-watch-web` 서버는 미사용 → relay #175 설치 안 함(16:09).
   - 월요일 정리(오케 판단): ci-watch-web 서버·#175 plist/install.sh 퇴역 · 자동 점검(ci-watch-audit)이 ci-watch-web state.json 기준 경보 내지 않게 · 이름 흔적 정리.

## 같은 시각 처리
- 러너: relay 작업 폴더 `status/hubs.json` 로컬 변경으로 pull 막혀 13:55~16:07 30초 재시작 반복 → Kyu `git checkout -- status/hubs.json && git pull` → v8.8.3 16:07 기동 ✓. 재발 방지(러너가 hubs.json 을 작업 폴더에 쓰는 문제)는 월요일 러너 라운드.
