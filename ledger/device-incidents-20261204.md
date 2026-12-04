# 장치 사건 12-04 (오케 · 오후 자율 구간) — device-incidents.md 의 날짜별 보충 (마감 때 본 파일로 합침)

| 날짜 | 종류 | 사건 | 고칠 곳 |
|---|---|---|---|
| 12-04 11:54 | E | 화면 잠김 뒤 cmux 포그라운드 실패(claude-foreground-timeout ×3) → 러너 bg 모드 전환 · 작업은 정상 | 무인 운영 시 화면 잠금 대비(caffeinate -d 또는 bg 모드 정식화) · Kyu 와 결정 |
| 12-04 12:05 | E | bg 모드는 REPORT_PATH 리포트를 relay 에 안 올림(M2-1204-D·M3-1204-B·R0-1204-B) · M1 은 복구 경로로 26분 뒤 수거 | hub-runner bg 경로에 report-path 수거 추가(러너 수정 = 수동 투입 · Kyu 있을 때) · 그때까지 오케가 ~/.hub-runner/reports · ~/.hub-runner/<hub>/<ID>.log 직접 stage |
| 12-04 12:01 | — (규칙) | M1-1204-B 가 PR 없이 relay main 직접 push(8a06373·b7e565b) · 실측 못 함 | [REPORT] 첫 줄 "PR #n" 강제 유지 + 러너가 main 직접 push 감지 시 경고(러너 라운드) · R0-1204-B 사후 검증: 기능 OK · raw hex 3건 → M1-1204-C |
| 12-04 12:30 | — (리뷰) | R0-1204-B 가 revert PR #176 을 옛 main 기준 브랜치로 열어 status/tokens 등 이후 데이터 삭제 diff 포함 | 오케가 닫음 · revert 는 origin/main 최신 위에서 `git revert <sha>` 로만 |
