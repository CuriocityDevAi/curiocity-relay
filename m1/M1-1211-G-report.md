M1-1211-G · ntfy 푸시 · 테스트 8/8 · PR #237

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/237 (머지 안 함)

## 한 일
- `scripts/peer-watch.mjs`: alert·recover 때 ntfy 발송 (토픽 `~/.peer-watch/ntfy-topic` · 없으면 생략 · 10초 타임아웃 · 실패는 로그 1줄 · alert=high · 시험 모드 `[시험]`) · `--test-push` 추가. GitHub 이슈 동작은 그대로.
- `scripts/peer-watch-install.sh --status`: `ntfy: 설정됨/없음` (토픽 값 미출력)
- `docs/hub-runner.md` 감시 절 갱신 · `scripts/__tests__/peer-watch-ntfy.test.mjs` 신규
- 한글 제목은 HTTP 헤더에 못 실어 `https://ntfy.sh/<topic>?title=…` 쿼리로 보냄
- iMac·Air SSH 안 함 · 실행 중 러너·감시 안 건드림

## 미검증
- 실제 ntfy 발송·폰 수신은 미검증 (테스트는 fetch 를 가로챔)

## 남은 일 (머지 후)
- Air·iMac 각각 토픽 파일 생성(오케가 명령 제공) → `--test-push` 로 폰 수신 확인. 재설치는 불필요(둘 다 main 최신 스크립트를 받아 실행).
  - Air: `node ~/.peer-watch-relay/scripts/peer-watch.mjs --test-push`
  - iMac: `node ~/.ci-box-relay/scripts/peer-watch.mjs --test-push` (CI_BOX_RELAY_DIR 기본값 · node 가 PATH 에 없으면 nvm 경로 사용)
- `--status` 의 ntfy 줄은 설치 스크립트(Air용)에만 해당. iMac 은 `--test-push` 로 확인.

## 한계
- 발송이 실패하면 재발송 없음 (이슈가 열려 있어 다음 tick 은 hold). 결과는 jsonl 의 `push` 필드(sent/no-topic/failed)에 남음.
- 판정이 GitHub 조회·이슈 생성에 의존 → GitHub 장애나 감시 기기의 인터넷 끊김이면 푸시도 없음.

## 이연 순증감
+2 (신규: 실기 폰 수신 확인 · 푸시 실패 재발송 없음 / 해소: 0)

## 테스트 로그
```
✔ 토픽 파일 없음/빈 줄 → 미발송 · 이슈 경보는 그대로 (988.295083ms)
✔ alert → 1건 · high · 제목 · WIB · 이슈 링크 (587.427416ms)
✔ recover → [복구] 1건 · 우선순위 지정 없음 (461.720083ms)
✔ hold · ok · dry-run → 미발송 (1228.264083ms)
✔ PEER_WATCH_TEST=1 → 제목 앞 [시험] (925.859ms)
✔ 발송 실패(예외·HTTP 429) → exit 0 · 로그 1줄 · 토픽 미노출 (934.620459ms)
✔ --test-push → 1건 발송 후 종료 · 토픽 없으면 exit 1 (116.627042ms)
✔ install --status: 설정됨/없음 · 토픽 값 미출력 (218.707834ms)
ℹ tests 8
ℹ pass 8
ℹ fail 0
--- selftest
selftest OK 9/9
selftest-sync OK 3/3
--- ci-box-find-node
✔ nvm 에만 node 가 있으면 선택 (10.196834ms)
✔ 두 버전이면 높은 쪽 (문자열이 아닌 숫자 비교) (18.052459ms)
✔ 기존 후보가 nvm 보다 우선 (6.295916ms)
✔ 어디에도 없으면 실패 (7.781542ms)
✔ peer_watch_air: nvm node 로 실행하고 결과 줄을 남김 (323.230458ms)
✔ peer_watch_air: 못 찾으면 nvm 확인 문구 로그 (22.842041ms)
ℹ tests 6
ℹ pass 6
ℹ fail 0
```
