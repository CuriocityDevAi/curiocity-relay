PR #194 · APPROVE · 대본 재실행 ✓ · 말풍선 차단 ✓ · 시안 교체 ✓

## 실측 요약

- 브랜치: `feat/sim-vlite-r3-change-model` (07e0f42)
- 실행: `bash scripts/sim-try.sh feat/sim-vlite-r3-change-model --sp-port 8094 --sim-port 8198`
- worktree: `~/projects/curiocity-relay-wts/R0-1206-N`

## REQ 체크

| REQ | 항목 | 결과 |
|---|---|---|
| 0 | 변경 파일 범위 (14건, sim/·scripts/ 전용) | ✓ |
| 1 | 승인 → Playwright 대본 생성 (5/5 자기검증 통과) | ✓ |
| 1 | 생성 대본 재실행 (53ca02d292.spec.mjs, 1/1 통과) | ✓ |
| 2 | 전화번호 원문 0건 (81234567890→00000000000 scrub) | ✓ |
| 3 | 말풍선 차단 UI (승인 버튼 비활성) | ✓ |
| 3 | 말풍선 차단 서버 (POST /sim/approvals → 400 bubbles_present) | ✓ |
| 4 | 변경 건 ▾ 드롭다운 · 시안 iframe 교체 | ✓ |
| 5 | 콘솔 에러 | 0건 ✓ |
| 5 | 헤더 버튼 실클릭 (force·JS 금지) | ✓ |
| 5 | R2 hex (#5E5E59·#D0D0C8) PR 추가 없음 | ✓ |
| 5 | 헌장 hex 정의부 밖 0 (추가 16줄 전부 `<style>` 블록 안) | ✓ |

## 판정: APPROVE

PR #194 코멘트 게시 완료.

## 주의사항

자기 검증(`vlite-r3-change-model.e2e.spec.mjs`)은 `sim-try.sh`로 띄운 서버와 동일 worktree(`sim-try`)에서 실행해야 REPO_ROOT 경로가 일치함. 별도 worktree에서 실행 시 `sim/verify/approved/` 경로 불일치로 REQ-1 실패.
