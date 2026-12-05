PR #184 · 리베이스 ✓ · 충돌 4파일 해소 · 실측 ✓ · 스샷 3

## 리베이스 결과

- **브랜치**: `feat/sim-map-v2-r4`
- **base**: `origin/main` (`9f92db6ce`)
- **충돌 파일 4개**: `sim/core/shell/state.js` · `app.js` · `ui.js` · `index.html`
- **해소 방식**: R3(미매핑 카드 M1-1204-F) + R4(경로 종료 M2-1204-I) 양쪽 기능 모두 살림
- **추가 커밋**: `fix(sim-shell): M2-1205-A — map-title 테스트 'TEST TYPE(테스트 유형)' 로 갱신 (R4 반영)`
  - R4가 맵 타이틀을 '시나리오' → 'TEST TYPE(테스트 유형)'으로 변경, 테스트 기댓값 갱신
- **push**: `git push origin feat/sim-map-v2-r4 --force-with-lease` ✓ (`08d62fa → ab3e47007`)

## 테스트 결과 (`sim/core/shell/__tests__`)

- **실행 환경**: storeport 포트 8094 · 설계심 포트 8197
- **결과**: 11 passed · 6 failed
- **기존 실패(origin/main 동일)**: action-line · level-3-collapsed · goes_to · initial · grouping · cross-lane-line (renderer 테스트 · R3/R4 무관 기존 실패)
- **R4 추가 실패 → 수정**: `map-title` — 'TEST TYPE(테스트 유형)'으로 기댓값 갱신 → pass

## 실제 설계심 실측 결과

| 항목 | 결과 |
|------|------|
| TEST TYPE(테스트 유형) 라벨 | ✓ |
| 자유/시나리오 토글 | ✓ |
| 경로 종료 후 활성화 버튼 (초기) | ✓ 비활성 |
| 현금 한 바퀴 → sim:done → 화면 1 복귀 | ✓ |
| "한 바퀴 끝났어요. 경로 종료할까요?" 바 표시 | ✓ |
| [종료] 클릭 후 [이 경로 승인] 활성 | ✓ |
| 종료 후 steps 초기화 | ✓ (steps=0) |
| 자유↔시나리오 전환 — steps=0이므로 dialog 없이 전환 | ✓ |
| 미매핑 카드 스택 (R3 R066) 동작 | ✓ |
| 콘솔 JS 에러 | 0 (HTTP 410 는 POS iframe 서버 측 · 쉘 무관) |

## 스크린샷

- `01-initial-test-type.png` — 초기 화면: TEST TYPE 라벨 · 자유 테스트 중 · 경로 종료 후 활성화
- `02-end-suggest-bar.png` — "한 바퀴 끝났어요. 경로 종료할까요?" 바 + 미매핑 카드 스택
- `03-approved-unmapped.png` — [이 경로 승인 ⌘A] 활성 + 미매핑 카드(totally-unmapped-btn-xyz)

## 참고

- storeport 허용 포트 범위(8093·8094·8096·8097) 로 인해 `--sp-port 9293` 대신 `8094` 사용
- 모든 프로세스 종료 완료 (8094·8197)
