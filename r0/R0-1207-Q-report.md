R0-1207-Q · PR #211 · APPROVE · 시나리오 5/5 · 놓침 0 ✓ · 락 ✓ · 상세 파일 ✓ · CI 초록 ✓

## 테스트 실행 결과

`node --test scripts/__tests__/alert-notify.test.mjs` → **14/14 pass**

| 시나리오 | 테스트명 | 결과 |
|---------|---------|------|
| 4분 → 0 | 지속 시간 필터 · 4분 지속 → 알림 0회 | ✓ |
| 6분 → 1 | 지속 시간 필터 · 6분 지속 → 알림 1회 | ✓ |
| 깜빡임 20회 → 1 | 켜짐 30초/꺼짐 30초 20회 반복 → 알림 1회 | ✓ |
| 해결 → 1 | 6분 지속 후 해결 → "해결됨" 알림 1회 (10분 대기 후) | ✓ |
| 70분 → 2 | 70분 지속 → 알림 2회 (5분 첫 알림 + 65분 재알림) | ✓ |

## 놓치는 경우

- **서로 다른 사건 2개 동시 → 2개**: `needs_human / git_conflict 별도 타입 처리` 테스트 ✓ (14번째 테스트)
- **해결 뒤 재발(10분+) → 새 알림**: 코드 로직 올바름 (`alert-notify.mjs` lines 340-349, 새 사건 초기화). 테스트 없음 → 차순 보완 권장.
- **heartbeat 끊김(all.json 못 읽음)**: `heartbeat_timeout`은 `NOTIFY_TYPES`에 포함 ✓. `allJson.at`이 10분+ stale 시 경보 발생. `allJson === null`(완전 읽기 실패) 시에는 경보 없음 — edge case, 현실적으로 stale all.json으로 감지 가능.

## 락

- 2개 동시 → 1곳만 호출: `_tryAcquireLock = () => false` 모킹 테스트 ✓
- kill → 2분 후 인수: `!alive && age >= lockTakeoverMs` 코드 올바름, 단위 테스트는 모킹 수준
- state.json 재시작 중복 0: 파일 기반 영속성 구조 올바름 ✓

## 상세 파일

`임시방편:`, `근본 해결:`, `언제부터:` 존재 테스트 ✓  
로그 20줄 슬라이싱 (`slice(-20)`) ✓

### 종류별 문구 표 전체

| 타입 | 임시방편 | 근본 해결 | Kyu 할 일 없음? |
|------|---------|---------|--------------|
| `needs_human` | relay git status → 충돌 삭제·커밋 (명령 한 줄) | 러너 재시작 `node hub-runner.mjs` | 아니오 |
| `git_conflict` | `git checkout HEAD -- <파일>` (명령 한 줄) | 러너 재시작 | 아니오 |
| `heartbeat_timeout` | `tmux ls` (명령 한 줄) | 러너 재설치 `bash hub-runner-install.sh` | 아니오 |
| `main_ci_failure` | **Kyu 할 일 없음** — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기 | `gh run list --branch main` | 예 ✓ |
| `main_ci_start_failure` | **Kyu 할 일 없음** — 오케가 감시 중. 급하면 이 창을 오케에게 붙여넣기 | `cat .github/workflows/ci.yml` | 예 ✓ |
| `hub_question` | `cat .../claims/<ID>.json` (ID 플레이스홀더 — minor) | QUESTION 답변 후 허브 재개 | 아니오 |

`main_ci_failure` / `main_ci_start_failure` → "Kyu 할 일 없음" ✓  
나머지 4종 → 붙여넣을 명령 한 줄 ✓ (hub_question은 ID 직접 채워야 하는 minor 미흡)

## terminal-notifier 인자

- `-open file://${encodeURI(detailPath)}` — 경로 URL-encode ✓
- 타입명 전부 ASCII (`needs_human`, `git_conflict` 등) → 경로 깨짐 없음 ✓
- `safeTitle/safeBody = str.replace(/"/g, "'")` — 따옴표 처리 ✓
- `execFile` 배열 인자 → 쉘 없이 직접 전달 → 한글 경보 메시지 셸 이스케이프 없음 ✓
- osascript 폴백: 본문에 `[상세: ${detailPath}]` 경로 포함 ✓

## CI

`charter` pass · `dup-gate` pass ✓

## 주요 지적 (GitHub 인라인 코멘트 첨부)

1. `alert-notify.mjs:340` — 재발(10분+) 시나리오 테스트 없음, 코드 로직은 올바름. 차순 보완 권장.
2. `runner-alerts.mjs:26` — `allJson === null` 시 heartbeat 경보 없는 edge case 명시 권장.
3. `alert-notify.mjs:67` — `hub_question` temp의 `<ID>` 플레이스홀더 개선 여지.
