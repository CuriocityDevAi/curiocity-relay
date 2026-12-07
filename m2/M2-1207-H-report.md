M2-1207-H · PR #211 · 지속 5분 ✓ · 사건당 1+해결 1 ✓ · 깜빡임 1번 ✓ · 60분 재알림 ✓ · 락 1곳 ✓ · 상세 파일 ✓ · 테스트 14/14

## 작업 완료

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/211
브랜치: feat/tower-alerts
커밋: 41c25a09a

## 변경 파일

- `scripts/watch/alert-notify.mjs` (신규) — AlertNotifier 클래스 · ALERT_RULES 상수 표
- `scripts/watch/runner-alerts.mjs` — needs_human/git_conflict 분리 · computeHubAlerts 추가
- `scripts/tower.mjs` (v1.44 → v1.45) — AlertNotifier 싱글턴 · 기존 macNotify 제거
- `scripts/__tests__/alert-notify.test.mjs` (신규) — 14개 단위 테스트

## 구현 요약

### 보내는 경보 5종 (NOTIFY_TYPES)
needs_human / git_conflict / heartbeat_timeout / main_ci_failure / main_ci_start_failure / hub_question

### ALERT_RULES 상수 표
| 타입 | 임시방편 | 근본 해결 |
|------|----------|-----------|
| needs_human | relay 폴더 git status → 충돌 파일 삭제·커밋 | 러너 재시작 |
| git_conflict | git checkout HEAD -- <파일> | 러너 재시작 |
| heartbeat_timeout | Mac 화면 깨우기 · tmux ls | 러너 재설치 |
| main_ci_failure | Kyu 할 일 없음 — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기 | gh run list --branch main |
| main_ci_start_failure | Kyu 할 일 없음 — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기 | ci.yml 문법 확인 |
| hub_question | cat status/claims/<ID>.json | QUESTION 답변 후 허브 재개 |

### 알림 규칙
- 5분 이상 지속 후 첫 알림
- 같은 사건 = 시작 1회 + 해결됨 1회
- 10분 깜빡임 내성 (꺼졌다 10분 내 재등장 → 같은 사건)
- 60분마다 재알림 (미해결 시)
- notify.lock (pid) → 단일 발송자 · 소유자 사망 2분 후 인수
- state.json → 창 재시작해도 중복 없음
- CI 타입 2회 연속 감지 후 타이머 시작

### 상세 파일
~/.hub-runner/alerts/<날짜>-<종류>-<6자해시>.md
- 언제부터: HH:MM (N분째)
- 임시방편 / 근본 해결
- all.json git_state JSON
- 러너 로그 마지막 20줄

### 발송
terminal-notifier -open file://<상세파일> → 클릭 시 상세 파일 열림
없으면 osascript 폴백 (본문에 파일 경로)

## 테스트 결과
14/14 신규 · 97/97 전체 통과
node --test scripts/__tests__/*.test.mjs

## Kyu 실기 항목
가짜 all.json (needs_human=true) → tower → 6분 뒤 macOS 알림 1개 + 클릭 시 상세 파일 열림 확인 필요
terminal-notifier 인자 로그는 테스트에서 _send 모킹으로 검증 완료
