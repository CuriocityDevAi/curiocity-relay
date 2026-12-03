# M2-1203-X — relay PR #168 리뷰 결과

#168 APPROVE · 초록 ✓ · 빨강 ✓ · ○ ✓ · 헌장 ✓

## 환경

- 브랜치: `feat/sim-action-map-color` (HEAD=0354725)
- 포트: storeport=8393(미기동) · sim=8395
- worktree: `~/projects/curiocity-relay-wts/M2-1203-X`

## REQ 1 — 자유 모드 액션 초록 + ○ 사라짐 ✓

- `sell-top-bar` 주입 → action 1.1 `Choose Sell` → `✓1` 초록 뱃지 (`data-badge-kind="walked"`)
- Screen 1 머리 ○ 사라짐 (`data-screen-unvisited="0"`)
- `checkout-button`, `payment-cash` 는 액션 맵 미등록 → 미매핑 섹션 출현 (정상)
- 스크린샷: `1-initial-all-unvisited.png`, `2-free-mode-cash-walked.png`

## REQ 2 — 미매핑 클릭 → 빨강 섹션 ✓

- `unknown-ghost-button-xyz` 주입 → "미매핑 (1) — 지도에 없는 testid" 섹션 출현
- `data-testid-map-unmapped="section"` · `data-unmapped-count="1"`
- `meros-logo-wordmark` (`non_action_testids`) 주입 → 미매핑 섹션 미출현 (정상)
- 스크린샷: `3-unmapped-red-section.png`

## REQ 3 — 시나리오 "변환 전" 정직 표시 ✓

- 시나리오 탭 전환 시 `data-testid-map-scenario-notice="pre-convert"` 안내 출현
- "시나리오 모드 — 기존 경로가 액션 id 변환 전 · 노랑 길 표시 없음 (변환기는 R-δ)"
- `data-badge-kind="expected"` 뱃지 0개 (가짜 노랑 없음)
- 스크린샷: `4-scenario-pre-convert-notice.png`

## REQ 4 — 헌장 · e2e · 회귀 ✓

| 항목 | PR | main | 결과 |
|---|---|---|---|
| 헌장 위반 합계 (A5) | 29 | 29 | 증가 0 ✓ |
| core e2e (shell.m3-1201-f) | 8/8 | — | green ✓ |
| 앱 e2e (shell.m1-1201-f R-β2) | 5/5 (1 skip) | — | green ✓ |
| 배지·말풍선 회귀 | bubble 코드 변경 없음 | — | 없음 ✓ |

### core e2e 상세 (8/8)

```
✓ R-β1 map-title — 지도 제목이 "시나리오"
✓ R-β1 lanes — 레인 2개 (매니페스트 기준)
✓ R-β1 screen-box — 화면 박스 1개 이상 · 박스 머리 "<번호> <이름>"
✓ R-β1 action-line — 액션 줄 3단 들여쓰기 (depth 1=16px, depth 2=32px)
✓ R-β1 goes_to — goes_to 가 다음 화면 번호(→ N) 로 보인다
✓ R-β1 toggle-removed — 단계/화면 토글(data-testid-map-mode) 0개
✓ R-β2 initial — 초기 상태 1.1 액션 ○ · 화면 1 머리 ○
✓ R-β2 scenario-notice — 시나리오 모드 전환 시 "변환 전" 안내
```

### 앱 e2e 상세 (5/5 + 1 skip)

```
✓ E-screen-select — [화면 전체] 클릭 → sel 에 kind=screen 아이템 추가
✓ M1-1203-T walked — 자유 모드 클릭 시 액션 초록 + ✓<step#>
✓ M1-1203-T walked-multi — 같은 액션 두 번 밟으면 ✓1 ✓2
✓ M1-1203-T unmapped — 미매핑 testid 누름 → 맵 아래 빨강 섹션
✓ M1-1203-T non-action-ignored — non_action_testids 는 미매핑 아님
- F-prop-ver-back (skip: 제안 2개 미만)
```

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/168#issuecomment-7380462874

(본인 PR 자동 승인 불가 → 코멘트로 대체 · Kyu 최종 승인 후 머지 가능)
