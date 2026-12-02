# 결정 2026-12-02 14:00 WIB (Kyu)

## Kyu 원문
"③ relay PR #111: 진행해. ④ 시험 DB·작업 폴더 잔여 정리: 진행해 ⑤ "실측 로그 없으면 PR 금지" 조항: 넣어줘."

## ③ relay PR #111 (러너 v8.9 · claim push 재시도)
- 머지 ✅ c8d5e5b (새 파일 3개만 추가 · 가동 중 러너 v8.8 영향 없음).
- 교체 = 허브 전부 쉼일 때 Kyu 터미널: `cd ~/projects/curiocity-relay && git pull && TARGET=hub-runner-v8.9.mjs FALLBACK=hub-runner-v8.8.mjs bash scripts/hub-runner-install.sh` → 오케가 heartbeat·launchd.err.log 확인.

## ④ 시험 DB·작업 폴더 잔여 정리
- 승인. M2-1202-A 발부. 사용 중(포트 LISTEN · DB 접속 · ~/projects/sim-try)은 제외 · 12-02 06:00 WIB 이전 생성분만 삭제.

## ⑤ 실측 증거 관문 (상시 조항 · 전 코딩 허브 [REPORT])
**"PR 열기 전에 실제로 돌린 로그(명령 · 종료 코드 · 합계 줄 · 스샷/summary 경로)를 PR 본문에 붙인다. 로그가 없으면 PR 을 열지 않고 리포트에 '미검증 — PR 안 엶' 으로 끝낸다."**
- R0 는 PR 본문에 실측 로그가 없으면 코드 읽기 전에 REQUEST_CHANGES "증거 없음" 한 줄로 반려.
- 배경: 12-01 밤 R0 재리뷰 왕복(#113 2회)이 비용 주원인 · 11-04 터미널 자기 검증 규약의 강제판.
- 적용 시작: M2-1202-A 부터 모든 발부문.
