reqs.jsonl · 추가 3 · 수정 17 · JSON ✓ · 커밋 56cf240e4

## 신규 (3줄)
- R069 (P1) TEST TYPE 라벨 · 자유면 시나리오 칸 비활성 — wait: app.js 쪼개기 뒤 R-γ1
- R070 (P0) 경로 종료 시 자유 경로 = 기존 시나리오 → Yes/No → 성공 (R005 대체) — wait: R4 뒤 R-γ2
- R071 (P1) 앱 트랙 시간축 동기 — 옵션(기본 기존 레인) · text_versions 2개(16:50·23:00) — wait: R-γ4

## 갱신 (17줄)
- R005 state_manual → 대체됨(R070)
- R006·R008·R011·R021·R033 wait → R-γ8 별도 계획
- R007·R012·R014·R018·R019 wait → R-γ7
- R009·R023 wait → R-γ4 (R071)
- R010 wait → R-γ5
- R022 text_versions 22:27·22:29 추가(3개) + wait → R-γ6 제안 시제품(M3-1204-D 서버측 진행)
- R060·R064·R065 state_manual → 실기
- R061 state_manual → 완료 · memo: kyu-bridge 꺼 둠(decision-kyu-bridge-off-20261204)
- R062·R063 wait → PR #181 머지 대기

## 검증
- JSON 전 줄 node -e parse 통과 · ID 중복 없음 · 총 71줄
