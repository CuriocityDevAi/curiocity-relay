거짓 busy 원인 확인 · 수정 PR #101 · 테스트 9/9 · 대상 버전 v8.5

## 원인

| 사고 | 화면 문자열 | 판정 경로 |
|---|---|---|
| M1-1130-X · M2-1130-U | `⏵⏵ bypass permissions on · 2 shells, 1 monitor` | `waitForLanding` → pane-busy **pattern(3)** `\b\d+\s+shells?,\s*\d+\s+monitors?\b` 매치 → idle streak reset 반복 (M1-1130-X 로그: "세션 busy 재진입 · idle streak reset (N → 0)" 반복) |
| M3-1130-V | 동일 | `recoverStuckStartedClaims` → `skip-claude` 가드 무조건 defer → 200분 이상 묶힘 |

pattern(3)은 M3-1129-C 사고(Monitor 대기 중 kill) 방지를 위해 추가됐으나, 그 화면에는 (2) thinking · (4) ◼◻ 도 존재 → (3) 없이도 충분히 커버.

## 수정 (PR #101)

1. `scripts/lib/pane-busy.mjs`: pattern(3) `N shells, N monitors` 두 패턴 제거
2. `scripts/lib/land-detect-v2.mjs`: `isReportStable` 콜백 파라미터 추가 — true 반환 시 pane busy 무시 → idle 처리
3. `scripts/hub-runner-v8.5.mjs`:
   - `isIsolatedReportStable()`: 세션 시작 후 쓰여졌고 3분 불변이면 true
   - `waitForLanding`: `sessionStartedAtMs` + `isReportStable` 콜백 주입
   - `recoverStuckStartedClaims`: skip-claude 가드에서 report-stable 체크 → /exit 후 done 수거
4. `scripts/hub-runner-install.sh`: TARGET v8.4 → v8.5

## 테스트

| 구분 | 케이스 | 결과 |
|---|---|---|
| A(busy 판정) | 백그라운드 표시만 → idle, +thinking → busy, pattern(3) 미등록 단언 등 6건 | 6/6 pass |
| B(report-stable) | isReportStable=false 착지 없음, =true 3폴 뒤 착지, 로그 확인 3건 | 3/3 pass |

## 다음 허브가 알아야 할 것

- v8.5 가 머지·설치되면 pane에 `2 shells, 1 monitor` 표시가 있어도 그것만으로는 busy 판정 안 됨.
- REPORT_PATH 파일이 세션 시작 후 쓰여지고 3분째 불변이면 pane busy 무시 착지 — 중간 보고 마커 있으면 안정화 대상 아님(기존 중간 보고 필터 유지).
- M3-1129-C 사고(Monitor 대기 중 kill) 재현 테스트(A2: thinking 패턴)는 여전히 통과 — 회귀 없음.
- recoverStuckStartedClaims 에서 report-stable 착지 시 `done` 으로 수거(기존 `blocked` 아님) → R0 불필요.
