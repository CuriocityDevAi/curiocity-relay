# tower 검증 2026-12-13

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB = 12-12 17:00Z~): done m* 51 · r0 26(R0-1213-A~Z) · started 2(M1-1213-N · M3-1213-J) · 미해결 blocked 2(M1-1213-B 19:06Z · M2-1213-B 19:21Z · 둘 다 timeout 60m · 뒤이은 C 일감으로 넘어감) + 어제 M2-1212-J
- runner-status all.json: 04:40:43Z · v8.11.10 · pid 13914 · last_error null · mem 13.16/16GB pressure normal 스왑 0.89GB(오늘 최고 15.94)
- events/runner-selfupdate-blocked-*: 오늘 0 · 열린 alert 이슈 0
- iMac ci-box: heartbeat 커밋 04:36:51Z health=ok · imac.json 04:35:13Z listener 4 · worker 3 · 메모리 여유 49% · 디스크 65GB · tailscale up
- CI(1차): storeport #570 heavy-mac-pos ✓ 26m48s(04:13~04:40Z) · heavy-mac-cd ✓ · 오늘 storeport main 머지 5건(#565~#571) · fork master 머지 4건(#353~#357) → 오늘 잡 수십 건. storeport main(#571 머지 03:41Z) CI run 49062798207 이 heavy 러너 1대 대기로 59분째 queued · 뒤에 #572 rehearsal-dispatch 3건
- status/ci/2026-12-13.jsonl: 4줄(전부 17:00~17:02Z) · 마지막 커밋 12-12 17:19Z
- PR: relay 열린 #261(CHANGES) · #263(R0 APPROVE · 러너) · #268 · #269 · #270 / storeport 열린 #564 · #568 · #570 · #572 / fork #356 외
- 기본 브랜치: storeport main · fork master 실패 기록 없음 — Actions API 403 으로 직접 조회는 미검증

### 원자료
- ci-watch-state state.json: _fetched 04:40:43Z(1분 내 · 신선) · tower v1.52 · 렌더 시각 11:41:07 WIB

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 2 (R0-1213-Z 는 04:41:21Z done) | 진행 3 | 일치 | 원자료 04:40:43Z 가 Z done 보다 38초 앞 — 시점 차 |
| 2 | 허브별 상태 | m0·m2 쉼 · m1 N · m3 J 작업 · queue 대기 0 | 같은 값 | 일치 | — |
| 3 | 오늘 완료 | m* 51 (+ r0 26) | 완료 51 | 일치 | tower 는 프롬프트 허브만 셈 |
| 4 | 막힘 | blocked 미해결 3 (오늘 2 + 어제 1) | 주의 blocked 3 | 일치 | — |
| 5 | 오늘 CI잡 | 수십 건 · #570 heavy-mac-pos 26m48s 포함 | CI잡 2 · storeport 마지막 10:01 WIB(99분 전) · iMac 오늘 잡 2 · heavy 평균 실행 1.2분 | **불일치** | status/ci/<날짜>.jsonl 이 17:19Z 이후 안 쌓임 — 러너 git 위생이 로컬에 덧붙인 jsonl 을 "runner-owned 상태 origin 기준 복귀"로 되돌림(err_tail 04:38:24Z · files=status/ci/2026-12-13.jsonl · jsonl_added 2) + ci 스캔 partial(repos_scanned storeport 만 · api_budget 40) |
| 6 | iMac heartbeat | 04:36:51Z (약 5분) · ok | iMac 러너 online · 잡 표시 중 | 일치 | — |
| 7 | Air 러너 응답·버전 | 04:40:43Z · v8.11.10 | runner v8.11.10 · 갱신 11:40 WIB | 일치 | — |
| 8 | 러너 경보 | last_error null · selfupdate 막힘 0 | 경보 없음 | 일치 | — |
| 9 | CI 러너 기계별 | iMac 4대 online · MBP 4대 꺼짐(정상) | 같은 값 | 일치 | — |
| 10 | storeport heavy 대기 | main 59분 · #572 ×3 · 러너 1대가 #570 27분 처리 | SH 4 · 대기 59m · "CI 멈춤 의심" · 평균대기 0s | 부분 일치 | 대기 건수는 맞음. "멈춤"이 아니라 heavy 러너 1대 병목. 평균대기 0s 는 #5 와 같은 원인(오늘 기록 없음) |
| 11 | PR별 CI (#570) | 최신 실행 전부 ✓ | ci-summary "❌ 7 failed" | **불일치** | storeport `.github/workflows/ci-summary.yml` 이 같은 SHA 의 모든 실행을 합산 — 옛 실행 49059003649(2초 실패 7건)가 최신 ✓ 와 섞임 |
| 12 | 원자료 신선도·버전 | state.json 1분 내 · v1.52 | v1.52 · "GitHub 2초 전" | 일치 | — |
| 13 | 기본 브랜치 CI·e2e | 실패 기록 없음(직접 조회 미검증) | 실패 표시 없음 | 일치 | — |

일치 10 / 불일치 2 / 부분 1

### 말이 안 되는 조합
- storeport heavy "대기 59분" 인데 같은 줄의 평균대기 0s
- iMac 이 오늘 27분짜리 heavy 잡을 돌렸는데 "오늘 heavy 평균 실행 1.2분 · 잡 5"
- #570 은 최신 CI 가 전부 초록인데 PR 코멘트 머리줄은 "❌ 7 failed" — 사람·오케가 빨강으로 오판할 수 있음

### 자동 수리
- 자동 발부 M0-1213-O (sonnet): storeport ci-summary 가 워크플로마다 최신 실행만 세게 — 대조표 #11
- 발부 보류 1건: 대조표 #5 (CI 기록 jsonl 되돌림) — 담당 m1 이 M1-1213-N 진행 중(한 허브 = 진행 중 1개) → 다음 실행에서 m1 비면 발부
- 자동 머지 0건: relay #263 은 R0 APPROVE 지만 러너 자체 PR 이고 본문에 self-update preflight status=0 로그가 없음(체크박스만) · #261 CHANGES · #268~#270 R0 승인 없음(메인 오케가 리뷰 진행 중)
- 보고만 2건: ① storeport heavy 러너가 iMac 1대뿐이라 main CI 가 1시간 대기 — 용량 판단(메인 오케/Kyu) ② blocked claim 2건(M1-1213-B · M2-1213-B) 9시간째 주의 칸에 남음 — 후속 C 일감으로 넘어간 것으로 보이며 정리는 메인 오케 몫
- 참고: 이 실행 환경은 GitHub 커넥터로 커밋 · Actions/check-runs API 는 403 이라 CI 판정은 ci-summary 코멘트·iMac 보고·state.json 으로 함
