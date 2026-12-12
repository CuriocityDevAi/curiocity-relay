M2-1212-E · 경로 자립 · 상태 보호 · 설계심 변경만 재빌드 · 테스트 58/58 · PR #251

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/251 (브랜치 M2-1212-E · 머지 안 함)

## 변경 (scripts/sim-always-on.sh · sim-always-on-decide.mjs · 테스트 · docs/sim/always-on.md)
1. 경로 자립: 맨 앞 PATH 보강(/opt/homebrew/bin · ~/.local/bin · ~/.bun/bin · nvm 최신 · Tailscale.app). node/git/tailscale 없으면 mkdir 등 어떤 쓰기도 전에 한 줄 오류 + exit 3.
2. 상태 보호: write_state = tmp → JSON(객체) 검증 → rename, 빈 값/깨진 JSON 거부, 성공본은 state.json.good. read_state 는 손상(빈/깨짐) 시 .good 자동 복원 + 로그 1줄(.good 도 없으면 {} 로 판단하되 파일 미변경).
3. 재빌드 조건: relay key = RELAY_SIM_PATHS(sim · seed · scripts/sim-* · launchd plist · port-map.txt)를 바꾼 마지막 커밋. queue/status/ledger/m* 커밋은 key 불변. clone 없음/fetch 실패 시 기존처럼 HEAD. storeport·fork 는 기존대로. ls-remote 에 20초 타임아웃 추가.
4. --status 끝에 "다음 재빌드=없음(최신…)" 또는 "다음 재빌드 대상=<key> (relay <sha>) · 이유=<action>:<reason>" (읽기 전용 · state 안 씀).
5. 테스트(node --test) 58/58: 기존 B1~B5·N1 회귀 0(status 한 줄 정규식 1건만 새 문구에 맞게 갱신) + 신규 — PATH 없음 → exit 3·쓰기 0 · 1바이트/깨진 state → .good 복원 · write_state 거부 · queue 커밋만 → key 불변 · sim 커밋 → key 갱신 · nextLine. bash -n OK.

## 안전
상시 서버(슬롯 B · launchd)·Air·iMac 미접촉. 테스트는 임시 STATE_DIR · 고포트(39xxx)만 사용.

## 머지 후 확인 (PR 본문에도 기재)
ssh air 'bash …/sim-always-on.sh --status' (PATH 없이)가 정상 한 줄 출력. 컨트롤러는 self_update 로 자동 갱신되나, 상시 clone 이 main 을 받은 뒤부터 적용됨.

## 참고
- 첫 배포 시 상시 clone 의 key 가 "마지막 sim 커밋"으로 바뀌므로 1회 재빌드 대상으로 표시될 수 있음(이후 queue 커밋엔 안 움직임).
- 테스트용 훅 SIM_AO_NO_PATH_AUGMENT=1 · SIM_AO_SOURCE_ONLY=1 · SIM_AO_RELAY_BASE 추가(운영 기본값 영향 없음).

## 이연 순증감
0 (신규 이연 없음 · 해소 없음)
