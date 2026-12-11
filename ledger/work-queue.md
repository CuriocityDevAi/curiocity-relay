# 작업 큐 (Kyu 의뢰 → 허브 할당 · 우선순위 · 상태 · 이유)

갱신 2026-12-02 14:00 WIB (handoff-20261202 이관 · 오케 대행 M1) · 갱신 2026-11-27 05:00 WIB (handoff-20261127 이관 · 오케) · 그 전 2026-11-17 WIB (전화번호 발부 · 오케 작업자) · 그 전 2026-11-13 06:40 WIB (Kyu 06:35 회신 반영 · 오케 작업자) · 그 전 2026-11-13 WIB (handoff-20261113 병합) · **최신 handoff = `ledger/handoff-20261211.md`** · 그 전 `ledger/handoff-20261202.md` · 그 전 `ledger/handoff-20261130.md` · 그 전 `ledger/handoff-20261127b.md` · 직전 = `ledger/handoff-20261112.md` · 직전 갱신 2026-11-11 16:20 WIB · 규칙(Kyu 11-05): 오케는 매 응답 현황판 아래에 이 표를 붙이고(바뀐 줄 굵게), 우선순위 변경 시 "↑/↓ 이유". 정본 = 이 파일 · **오케가 갱신** · 최소 하루 1회. 프롬프트별 실시간 상태 = 상태판 https://claude.ai/artifact/Fpm1UFYvxX4mzCJYHtnBGE

결정 정본 파일(원문 보존 · 유지): [decision-next-big-20261113](decision-next-big-20261113.md) · [decision-payment-icons-qris-sim-20261113](decision-payment-icons-qris-sim-20261113.md) · [decision-qris-20261112](decision-qris-20261112.md) · [decision-refund-nav-20261112](decision-refund-nav-20261112.md) · [decision-split-delivery-test-20261112](decision-split-delivery-test-20261112.md) · [decision-delivery-ui-20261110](decision-delivery-ui-20261110.md) · [decision-p6-20261110](decision-p6-20261110.md) · [decision-p6-split-20261111](decision-p6-split-20261111.md) · [decision-checkout-ui-20261111](decision-checkout-ui-20261111.md) · [decision-p6-test-20261111](decision-p6-test-20261111.md) · 장치 사건 [device-incidents](device-incidents.md) · 지표 [metrics](metrics.md)

## 12-11 21:00 WIB 출국 대비 저녁 (이 절이 최신 · 아래 16:10 절은 이력)

장비: AIR-M1 = 허브 5 + 러너 + **설계심 상시 서버(주)** + **텔레그램 조치 세션 `tg`** · IMAC-M1 = CI 전용 (MBP CI 러너 4개 20:46 종료) · MBP = 보기 전용 · 경보 = 텔레그램 봇 @curiocity_watch_bot (Air·iMac 서로 감시 · 30분 무응답 → 경보 / 복구)

| 순서 | 일 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|---|
| T1a | 설계심 상시 서버 — **주 Air · iMac 예비는 나중** (Kyu 17:33) | M2 → R0 | 계획 #235 머지 · 구현 M2-1211-F PR #238 착지 · **R0-1211-C 리뷰 중** → 머지 → Air 설치(`sim-always-on.sh --install` · tailscale serve) | 접속 https://air-m1.taild09147.ts.net/ · iPad Tailscale ✅ |
| 0n | 텔레그램으로 조치 지시 (Claude Code Channels) | Kyu + 오케 | **Air `tg` 세션 동작 ✅ (20:58 실기 · allowlist)** · 남음 = 재부팅 후 자동 시작(launchd) | iMac 엔 claude·bun·tmux 없음 → Air 로 결정 · Air→iMac ssh 별명 없음 |
| 3c | tower 출처 GitHub(로컬 읽기 유지 + tower 켜져 있을 때만 5분 fetch · 새로고침마다 API 금지 — Kyu 20:48) + 러너 `모델:` 반영 | M1 | M1-1211-I 진행(Opus) | 🔴 이 일감이 20:53 러너 링크를 worktree 로 바꿈 → 텔레그램 조치로 20:59 메인 복구 · 착지 때 재변경 검수 |
| 3d | 🔴 포크 실서버 e2e 약 90h 공백 + MBP 러너 없이 포크 CI 전 job 커버 확인 | M3 | M3-1211-B 큐 | — |
| T1b | 주간 오케 1시간마다(아침 말풍선 읽고 발부 · 시간마다 착지/머지 · 저녁 테스트 목록) | 오케 | **토요일 저녁 시작 (Kyu 17:08)** | 설계심 보완 뒤 |
| V2 | 하루 2회 tower 검증 + 개발 환경 자동 수리(최대 2 발부 · R0 APPROVE+CI 초록 자동 머지 · 제품 코드 머지 금지) | 예약 작업 | 12-12 11:41 첫 실행 | — |
| CLT | Air Command Line Tools 가 macOS 27 미지원 → Homebrew 설치 막힘 (bun 은 공식 스크립트로 설치) | Kyu | 다녀온 뒤 · 화면공유 Software Update | — |
| 3b | (이연 그대로) sim A5 30건 · pos-payment-flow 2행 · sim-fake-server-check 69행 · 기존 테스트 실패 2 | — | 원장 | — |
| 8 | 러너 구조 전환 | — | 보류 · 다녀온 뒤 | — |
| ✅ | #227 paste-buffer(보면서 투입 0j ✅) · #233·#236·#237 서로 감시 + 텔레그램 경보(Air·iMac 실기 ✅) · storeport #550 MBP heavy fallback off · #235 설계심 계획 · Air 재부팅 자동 복귀 ✅ · 핫스팟 원격 접속 ✅ · MBP CI 러너 4개 종료 · iPad Tailscale ✅ · 5c 브랜치 삭제 취소(Kyu "지울필요없잖아") | — | ✅ | — |

## 12-11 16:10 WIB Air 허브 이전 · 사무실 상주 (handoff-20261211 · 이 절이 최신)

장비: AIR-M1 = 허브 5개 + 러너 (12-11부터 **사무실 상주 · 약 1달** · 사무실 Wi-Fi BCCard_Office_5GHz 자동연결 1순위 · 배터리 80% 상한 · AC) · IMAC-M1 = CI 전용 · MBP = 개인 노트북(보기: cmux hubview · 아이폰 Termius `hv <hub>`).

| 순서 | 일 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|---|
| 0i | 🔴 읽기 전용 보기(attach -r)가 붙은 허브는 투입 불가(`send-keys: client is read-only`) → 어댑터 paste-buffer 전환 + push 지시 모순(HEAD:main ↔ guard) 제거 + stale started 자동 정리 + 실패 사유 기록 | M1 | **M1-1211-D 진행(16:06 started · Opus)** | C 는 같은 원인으로 미시작 |
| 0j | 실기: MBP cmux 5칸 hubview 로 보면서 큐 투입되는지 | Kyu | 0i 머지 뒤 | — |
| 1 | 실기: Air 재부팅 → 허브 5세션·러너 자동 복귀 + 사무실 Wi-Fi 자동 재연결 + 충전기 재연결 시 자동 부팅 | Kyu | 0j 뒤 · 12-13 출국 전 | — |
| 0m | Air 상태 보고(runner-status) 30분 끊기면 경보 (12-11 14:40~16:05 끊김을 아무도 못 봄) | M1 | 다음 M1 라운드 | — |
| 4 | iMac 단독 CI 준비 진단 → MBP CI 러너 4개 종료 | M2 → Kyu | M2-1211-B 미시작(0i 원인) · 0i 머지 뒤 재투입 | — |
| 3c | token-meter·watchdog·기기 라벨 새 배치 반영 | M1 | 0i 뒤 | — |
| 5c | relay 원격 브랜치 약 20개 삭제(머지됨 3 · main 동일 8 · 증거만 9 · backup/* 제외) | 오케 | Kyu 허락 대기 | 되돌릴 수 없음 |
| 3b | sim 옛 파일 A5 위반 30건 정리 · pos-payment-flow SUCC-DONE/RESET-CD 2행 · sim-fake-server-check.sh 69행 오류 · main 기존 테스트 실패 2파일(ci-watch-m2-1129-k · tower-m2-1203-e) | — | 원장 등재 | R0-1211-B · M0/M3-1211-A 이연 |
| 2b | Air 화면 잠금 Never | Kyu | 후순위 | Air 외부 모니터 출력 안 됨(12-11 실측) |
| 8 | 러너 구조 전환 설계(B: R0 → GitHub Actions 시험 · A: 화면 추측 → 헤드리스/Agent SDK 다이어트) | — | **보류 (Kyu 12-11 12:55 "지금은 안 바꿈")** · 다녀온 뒤 | — |
| 7 | MBP relay 폴더가 m1/M1-1210-A 브랜치에 머묾 → main 정리 | Kyu ↔ 오케 | 대기 | — |
| ✅ | #226(러너 v8.11.6 · status-wt 자가복구 · self-update 차단 해소 · 허브별 tmux) · #222 · #223 머지 · relay 열린 PR 10→0(8건 닫음) · Air 폴더 신뢰 5개 · Tailscale 키 만료 off(air·imac) · 아이폰 Termius 보기 · Air 사무실 Wi-Fi(USB-C 브리지로 설정) | — | ✅ | — |

## 12-02 14:00 WIB 설계심 M-α (handoff-20261202 · 이 절이 최신)

| 순서 | 일 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|---|
| 1 | α6 말풍선 비공개 저장 PR #116 재리뷰 (R0-1201-T timeout) | R0 | **R0-1202-A 발부** | verify 쓰는 라운드는 직렬(8095 경합) |
| 2 | α5b MEROS 세 구성 — 브랜치 feat/sim-alpha5b-meros-lanes(8ea317e) PR 열기 + 세 구성×현금 실측 + verify 36/36 | M0 | 대기(R0-1202-A 뒤 발부) | M0-1201-Q main 직접 push → revert c780a29 · 8095 경합 회피 |
| 3 | α5c QRIS 시험 경로 · α7 enforce · M-β | — | 대기 | — |
| K1 | 실기 ① 설계심(main) POS 현금 결제 1건 + 손님 화면 따라옴 + 말풍선 1개 | Kyu | 실기 | — |
| K2 | 실기 ② 스테이징 QRIS: paid 건 cancel/void 거절 · QRIS 결제 후 POS completed | Kyu | 실기 | storeport #520~#524 |
| K3 | 승인 ③ relay PR #111 러너 claim push 재시도(러너 교체 동반) | Kyu | 승인 대기 | — |
| K4 | 결정 ④ 시험 DB·워크트리 잔여 정리 | Kyu | 결정 대기 | R0-1202-A 가 본인 잔여는 정리 |
| K5 | 결정 ⑤ "실측 로그 없으면 PR 열지 말 것" 강제 조항 | Kyu | 결정 대기 | 오케 제안 |
| K6 | v2 변경점 아티팩트 검토 · P-1130-1718 승인(M-α 뒤) | Kyu | 대기 | — |
| ✅ | relay #112~#115 머지 · storeport #520~#524 머지 | — | ✅ | — |

## 11-30 19:50 WIB 설계심 전환 (handoff-20261130 · 이 절이 최신)

| 순서 | 일 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|---|
| 0.1 | 🔴 설계심 첫 사용 — 셸 착지(M0-1130-AA) · R0 수정 요청 localhost 바인드 → M2-1130-X | M2 → Kyu | blocked(pane busy) | Kyu 17:52 "언제 내가 써볼수있나" |
| 0.2 | 🔴 Kyu 17:18~17:40 새 규칙 R-A~R-E → 설계심 제안 P-1130-1718-v1 착지 → **Kyu 승인 후 코딩** | Kyu | 승인 대기 | decision-kyu-cd-handover-phone-20261130-1718 |
| 0.3 | 러너 수거 막힘(M2-W·M3-Z·M1-AC/AD) 진단 | R0-1130-AA | 발부 | — |
| 0.4 | fork e2e 남은 실패 건 1·3 보정 · 2 재확인 · 4 보류 → fork#325 머지 | M1-1130-AC | 진행 | — |
| 0.5 | EXP-0001 G-S3 B APPROVE(M2) → 채점·결과표 | M1-1130-AD | 진행 | Kyu 08:20 |
| ✅ | storeport#514 · #515 · fork#326 · relay#100~#103 머지 · 러너 v8.6 | — | ✅ | — |

## 11-27 05:00 새 창 시작 (handoff-20261127 §4 이관 · 이 절이 최신)

| 순서 | 일 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|---|
| 0.1 | 🔴🔴 손님 화면 흐름 storeport#474 — R0-1127-K CHANGES 필수 1(20초 Skip 이 흐름 상태를 안 바꿔 영수증으로 되돌아감) → **M0-1127-J(Opus)** · 머지 직후 fork e2e dispatch 로 case1 + case1b 실서버 확인 | M0 | 수정 | — |
| 0.2 | 🔴 POS 시트·점 3개(fork#288) · 주문 칩 중복(#289) — R0-1127-L 코드 OK · **CI 안 돈 원인 = PR 충돌(dirty)** → M2-1127-K 충돌 해소 | M2 | 진행 | — |
| 0.3 | 🟡 POS 첫 상품 담을 때 주문 칩 #1 두 개 깜빡임 → M3-1127-H(M3-G 뒤) · 🟡 POS 칩 #1 ↔ 손님 화면 #209 번호 불일치 → R0-1127-H 판정 뒤 · 🆕 키패드 카운트다운 = Kyu 확인 대기 | M3 · R0 · Kyu | 대기 | 同 |
| 0.35 | 🔴 번호 입력 입구 3곳 — POS 쪽 fork#290(Link customer → Phone entry · 칩 재사용) 착지 · 서버 쪽 거절(not_paid/no_snapshot) → **M0-1127-L(Opus · #474 뒤)** | M0 · R0 | 진행 | Kyu 14:08 |
| 0.36 | 🔴 POS 손님 화면 미리보기 — 시안 확정(Kyu 14:30 "이대로 구현하자" · https://claude.ai/artifact/Y5ogGgGwp6QfxyYAPquVFL) → **M3-1127-K(M3-I 뒤)** | M3 | 대기 | Kyu 14:08~14:30 |
| 0.37 | 보이는 `Order #211`(display_id) 전부 `#N` 으로(Kyu 14:13 질문2 ok · 명세 order-number §2.2 갱신) → 영수증 R3·R4 + 손님 화면 머리(카운트다운 라운드에 같이) | M0 · M2 | 대기 | 同 |
| 0.4 | 🆕 키패드 카운트다운(Kyu 13:26 "이대로 가도 됨") + 결제 완료 → 키패드 **C안**(버튼 "N 포인트 받기" + 5초 자동 · Kyu 13:28) → M0-1127-G 머지 뒤 M0 | M0 | 대기 | decision-kyu-pos-test-20261127-1301 |
| 0.5 | 🔴 영수증 단일 출처 — R1 착지(storeport#475 · 패리티 차이 0) → **R0-1127-M 리뷰** → R2 프린터 | R0 | 리뷰 | decision-receipt-single-source-20261127 |
| 1 | POS·손님 화면 실기 (A~D · #275 #279 #280 #463~#468) | Kyu | 아침 | handoff-20261127 §3-1 |
| 2 | GitHub Actions 지출 한도 $73 → $0 | Kyu | 아침 | 클라우드 잡 0 확인됨 |
| 3 | 짧은 번호 초기화 결정 (매일 #1 vs 매장별 1~99 이어감) → 필요 시 M0 수정 | Kyu → M0 | 결정 대기 | 11-23 vs 11-26 결정 충돌 · specs/domain/order-number.md §2.2 |
| 4 | relay#60 머지 + Kyu 러너 폴더 정리 | 오케 + Kyu | Kyu 깨어 있을 때 | 러너 self-update 재시작 동반 |
| 5 | 아이맥 heavy2 (메모리 실측 → 등록) · 대기열 줄이기 | Kyu → M2 | 실측 대기 | — |
| 5.5 | **방법론 v2.0** — 뼈대 · HISTORY(시대 0~5) · 01~09 본문 · 10-sdd · 11-orchestrator-rules(오케 메모리 규칙 이전 · R8) · ROADMAP · MP-010~013 전부 ✅ (11-27 08:4x) · 남음: 04-artifacts/templates 나머지 · 07-incidents 11-19~23 · 주 1회 개정 | 오케 | ✅ 1차 완료 | Kyu 05:27 go |
| 5.7 | 🔴 ci-watch 9단계 띠 — relay#61(v1.18) · relay#62(v1.19 · 거짓 경보·제목·리포 목록 설정화·미등록 리포 표시 · 39e07b4) **둘 다 머지 ✅** → **Kyu 실화면 확인 대기** | Kyu | 실기 | — |
| 6 | 통합 리허설 — R4 착지(fork#286 · 단 새 테스트 미실행 발견) → **M1-1127-G**: 워크플로가 spec 목록 실행 + 테스트 DB 적립률 1% 로 정확한 포인트 · 다음 R3(Case 2-A/2-B) | M1 | 진행 | — |
| 6.4 | 손님 화면 spec drift check + 주문내역 `#N` 칩 복구 + **storeport CI 11시간 공백 수정** — storeport#470 **머지 ✅**(d5248b4 · CI 17분 전체 초록) → Kyu 실기(주문내역 구석 `#N` 칩) | Kyu | 실기 | decision-storeport-ci-dead-20261127 |
| 6.45 | ci-watch "main CI 실패" 경보(relay#66) — R0-1127-J CHANGES 필수 2(fork 리포 이름·브랜치 틀림) → **M0-1127-H** | M0 | 진행 | — |
| 6.7 | 짧은 번호 `#N` = 레지스터 열 때마다 #1 — **storeport#473 머지 ✅**(769090c · R0-1127-H APPROVE · CI 14m56s 초록) · R0 판정: 영수증은 서버 번호 · POS 칩은 레지스터 열 때 0 리셋 → POS fork 수정 불필요 · Kyu 화면 #1 ↔ #209 는 #473 배포 전 상태 → 배포 뒤 실기 | Kyu | 실기 대기(배포 뒤) | — |
| 6.8 | ci-watch iMac heartbeat 거짓 경보 — **relay#63 머지 ✅**(27b8e76 · v1.21 · 문턱 12분 · 가벼운 길 첫 적용: R0 생략, 테스트 489 pass/14 fail = main 과 같은 환경 실패) | — | ✅ | — |
| 6.9 | MP-014 규칙 검사기 — M2-1127-G 착지(relay#64 · 519 pass) → **R0-1127-I 리뷰** · 오케가 큐 검사기 먼저 사용 중(오늘 큐 1건 누락 잡음) · MP-015·016 대기 | R0 · 오케 | 리뷰 대기 | — |
| 6.10 | ci-watch 허브 칸 빈 화면 — **relay#65 머지 ✅**(v1.22) | — | ✅ | — |
| 6.5 | relay#60(v1.20 · 상태 파일 분리) — **머지 ✅**(3874cf3 · Kyu 12:32 자리) · 남은 Kyu 손: `events/runner-main-guard-…md` 삭제 | Kyu | 손 1개 | — |
| 6.6 | 오케 러너 로그 직접 접근(~/.hub-runner) — 연결 · 결정 파일 · 방법론(HISTORY · MP-013 · 06 · 09) 전부 ✅ | 오케 | ✅ 완료 | Kyu 05:59 |
| 7 | POS fork 자체 #N 카운터 PATCH 제거 | M3 | 후순위 | 선택 |
| 8 | feature-map cd-keypad planned → live | M0 | 후순위 | — |
| 9 | C 계획 (아이맥 통합 리허설) R3~R6 — R1+R2 는 6번 ②로 착수 | M0 · M1 | R1+R2 착지 후 | 계획서 plans/cd-scenario-e2e-imac-20261126.md |

허브(05:00): M0·M1·M2·M3·R0 전부 쉼 · 진행 중 프롬프트 없음 · 러너 v8.3.2 heartbeat 정상 · last_error = Kyu 러너 폴더 로컬 변경(events/runner-main-guard-20261126T085622Z.md)로 pull 막힘(queue 는 별도 checkout 으로 계속 받음).

## 11-24 00:55 마감 (handoff-20261124 · 이 절이 최신)

| 항목 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|
| 아침 실기 1부(어제 실패 재확인)·2부(규칙 B) | Kyu | 대기 | handoff-20261124 표 |
| 아이맥 CI 전용 러너 | Kyu ↔ 오케 | 대기 | 맥북 CI 정착 후 |
| 감시 화면 결함 3종 재확인 | Kyu 맥 → 오케 | 대기 | 오케 컨테이너 Actions API 차이 의심 |
| 사이트 Business Profile · apex→www · Search Console | Kyu | 대기 | — |
| ✅ 11-23 머지 | — | fork #231 #233~#245 · storeport #414 | — |

## 11-17 밤 마감 (handoff-20261117 · 이 절이 최신)

| 항목 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|
| Wing 픽업 예약 설계서(대사표) | M0 | **M0-1117-Q 야간 발부** | 구현은 Kyu 신호 대기 |
| NET 환불 통합 테스트(축소) | M1 | **M1-1117-W 야간 발부** | U 60분 초과 → 축소 |
| 주문 목록 표준화 진단 | M2 | **M2-1117-AB 야간 발부** | 공용 정리 다음 순서 |
| 오래 열린 PR #296 #320 #325 판정 | R0 | **R0-1117-AR 야간 발부** | 머지·닫기는 오케가 내일 |
| 실기: Customer 재빌드 · POS 환불 미리보기 | Kyu | 대기 | #351 · fork#190 머지됨 |
| 러너 v7.4 설치 | Kyu | 대기 | 전 허브 유휴일 때 |
| ✅ 오늘 머지 | — | #345 #347 #349 #350 #351 · fork#190 | — |

## 11-17 전화번호 식별 정리 (storeport #320 · Kyu 08:22 "Q2~Q4는 권장대로" · 이 절이 최신)

| 항목 | 허브 | 상태 | 이유 / 막힌 것 |
|---|---|---|---|
| R1·R2 서버: 손님 만들기·검색 API(번호 정규화·레거시 포함 조회) | M0 | **M0-1117-A 발부(자동 투입)** | — |
| R2·R3 서버: 주문 목록 번호 검색 + 마스킹 통일 | M0 | **M0-1117-B 발부(큐 2번째)** | A 와 파일 안 겹침 |
| R1·R2 fork: Add new customer + 손님 검색 교체 · 숫자패드 | M3 | **M3-1117-A 발부** | 머지 순서 = M0-1117-A 먼저 |
| R2 fork: Orders 탭 검색 교체 | M3 | **M3-1117-B 발부(큐 2번째)** | — |
| fork 긴급 핫픽스(draft-orders.tsx · _layout.tsx) | M1 | M1-1117-A(오케 메인 발부) | 전화번호 프롬프트는 이 두 파일 금지 |
| R3 백필 정규화 · R4 중복 병합 · link S2 레거시 조회 | M0 | ⏸ 보류 | **Kyu Q1(운영 DB 조회) 대기** |
| R5 full unique | M0 | ⏸ 보류 | R4 운영 적용 뒤 |
| anchor W1·S3 | — | ⏸ 후순위 | 매장 미사용 |
| Kyu: Q1 SQL 실행(#320 §7) | Kyu | 대기 | Kyu 나중에 |

## 11-13 06:35 Kyu 회신 반영 (이 절이 최신)

### Kyu 할 일
| # | 항목 | 상태 |
|---|---|---|
| K3 | **실기: QRIS 테스트 결제**(#233 03226a1 · #236 19f38d5 머지됨) | **지금 가능** — Railway 배포 2~3분 뒤 iPad QRIS → "Simulate payment (test)" → 영수증 · Admin Paid · Webhook Logs 200 |
| K2 | 실기: #118 아이콘 | 부분 통과 · 선택된 버튼에서 아이콘 흰색 여부만 재확인 |
| K5 | 외부 신청 3건 | Kyu 나중에 |
| K6 | 11-12 실기 잔여 | Kyu 나중에(몰아서) |
| ~~K1 · K4 · K7 · K8~~ | #233 머지 · 다음 큰 것 = EAS만 · CI 비용 = 안 함 · 러너 재설치 | ✅ 종결 |

### 진행 / 대기
| 항목 | 허브 | 상태 |
|---|---|---|
| **EAS 새 앱 빌드(옛 dev client 교체) — 계획서만** | M2 | **M2-1105-BE 발부(11-13)** · 계획서 승인 뒤 코딩 라운드 분할 발부 · 서랍 범위 밖 · 프린터 이연 |
| fork #122 vitest 2 fail 수정(M2-1105-BD) | M2 → R0 | 착지(clean · CI pass) → **R0-1105-DH 리뷰** → 오케 머지 |
| **storeport #232** reservation ghost 재현 테스트 | R0 → 오케 | **R0-1105-DI 판정 리뷰 발부**(#237 BC-1 과 대조 · 폐기 / it 전환 / 실제 버그) |
| **QRIS simulate 실제 DB 통합 테스트(#236 이연)** | M0 | **M0-1105-BM 발부**(테스트만 · Kyu 06:38 "허브 놀지 않게" 품질 일) |
| **세금 이연 R0-CJ-3 마커 · R0-CJ-4 다품목 정밀도 가드** | M1 | **M1-1105-BN 발부**(보이는 금액 바뀌면 계획서만 · 멈춤) |
| **fork lint warnings 46 → 0 근처(동작 변경 없음)** | M3 | **M3-1105-BP 발부**(void-refund-nav-bc 테스트 파일 제외) |

### 이연 갱신
BLE 프린터 BT-58D(Kyu 11-13 "나중으로") · 현금 서랍(Kyu 11-13 "당분간 필요없을듯" — 범위 밖) · CI 비용 절감(Kyu "아니" — 종결).

### 07:00 갱신 (오케 작업자)
- ✅ R0-1105-DH APPROVE → **fork #122 머지 5b760c4**(M2-1105-BD · vitest void-refund-nav-bc 2 fail 테스트만 수정) → 둘 다 완료.
- ✅ R0-1105-DI 판정 A(#237 로 충분) → **storeport #232 머지 없이 닫음** → 완료.
- **M2-1105-BE 계획서 머지 fork #124 1a74335** · **Kyu 결정 3건 대기: R2 타이밍 · preview 빌드 · EAS 무료 플랜** → 결정 뒤 코딩 라운드 분할 발부.
- M3-1105-BP 착지 fork #123(head 8f08767 · lint 경고 46→44 · 미사용 변수 2건) → **R0-1105-DJ 리뷰 발부**(최신 master 반영 vitest 0 failed · 이월 44건 표 확인) → 오케 머지.

## 11-13 현재 상태 (05:40 판 · 위 06:35 절이 최신 · 출처 = handoff-20261113.md 05:40 WIB · 아래 11-11 절 이하는 이력)

모든 허브 idle → M2-1105-BD 발부(11-13). 프롬프트별 실시간 상태 = 상태판.

### Kyu 할 일 (우선순)
| # | 항목 | 막힌 것 / 다음 |
|---|---|---|
| K1 | storeport #233 머지 결정(Xendit 키 저장 화면 · R0-DE APPROVE) | Kyu "머지해" → 오케 #233 → #236 머지 |
| K2 | 실기: 결제수단 버튼 아이콘(fork #118) | 지금 가능 — `cd ~/projects/agilo-fork-test && git pull && bash scripts/dev-refresh.sh` |
| K3 | 실기: QRIS 테스트 결제 | K1 + Railway 배포 뒤 |
| K4 | 결정: 다음 큰 덩어리(오케 추천 EAS 새 빌드 + BT-58D 프린터·서랍) | Kyu 결정 |
| K5 | 외부 신청 3건(Xendit KYC · Meta WA 번호 · MTI EDC) | Kyu |
| K6 | 실기 잔여(#224 세금 · 앱 #111~#114 · Stock cleanup #82~#85 · #81 Release) | Kyu |
| K7 | CI 비용 절감 "줄여"/"아니" | Kyu 답 |
| K8 | 러너 재설치(허브 전부 idle — 지금 가능) | `cd ~/projects/curiocity-relay && git pull && bash scripts/hub-runner-install.sh` |

### 진행 / 대기
| 항목 | 허브 | 상태 |
|---|---|---|
| fork master vitest `void-refund-nav-bc` 2 fail(테스트만 수정) | M2 | **M2-1105-BD 발부(11-13)** · 원인 추정 = #120 이 #118/#119 와 겹침 |
| storeport #236 Simulate 버튼 서버(M0-BK·BL) | M0 → 오케 | R0-DG APPROVE · **K1(#233) 대기** |
| storeport #233 Xendit 키 저장 화면(M1-BL 리베이스) | M1 → Kyu | CI 초록 · R0-DE APPROVE · **K1 대기** |
| fork #118 결제수단 아이콘(M3-BN · BO) | M3 | 머지 · **실기 필요 K2** |
| **storeport #232** reservation ghost 재현 테스트(M2-1105-BB) | M2 → 오케 | **OPEN · handoff 미언급 · 판정 필요(오케)** — 머지 여부 + /refund 서버 수정(M0) 발부 결정 |

### ✅ 완료 (11-12 밤 ~ 11-13 새벽)
storeport #235(M0-BJ docs) · #237(M2-BC) · fork #117(M3-BM · 허브 직접 머지) · #119(M0-BK 앱) · #120(M2-BC) · #121(M1-BM lint) · #118(M3-BN·BO) · R0-DE/DF/DG 리뷰.

### 다음 (K4 결정 전이면 품질 일만 쌓기)
- QRIS 매입사 확인: 테스트 qr_string tag 26~51(GUID·NMID) 디코드해 Kyu 에게(오케).
- 품질 후보: #236 pos-integration 실제 DB 케이스 · R0-CJ-3/4.
- 이연: split+QRIS 환불 · /refund-retry QRIS A안 · fork lint warnings 46 · BLE 프린터 · EAS 재빌드(Share PNG).

### 마일스톤
Anchor 테스트 모드 결제 완성 → QRIS live(Xendit KYC · xenPlatform) · EDC(MTI) · 프린터·서랍(EAS) · 고객·포인트·WA 영수증(라운드 C) · 매장 투입 준비. Wing · CareAgent 미착수.

## 11-11 현재 상태 (이력 · 당시 최신)

### ✅ 완료 (머지 · 실기)
| 항목 | PR | 상태 |
|---|---|---|
| 배달·선주문 결제 완료 화면 · 상태 표시 이름 · 서버 courier 가드 | fork #79 · #83 | ✅ 머지 · 실기 통과(주문 상세 상태 이름 · 11-11) |
| P6 void/refund 서버 · 영수증 | storeport #207 · #208 · fork #77 · #80 · #84 | ✅ 머지(11-11) · 실기 B 는 아래 보류 |
| 결제 화면 3건(영수증 폭 · 머리줄 Order #N · 현금 빠른 버튼) | fork #85 | ✅ 머지 · 실기 통과(11-11) |
| 서버 CI/인프라 관련 | storeport #209 | ✅ 머지 |
| 실기 A(11-10~11) · 주문 상세 · 결제 화면 3건 | — | ✅ 통과 |
(머지 sha 는 각 PR 페이지 참조 — 이 표에는 미기재)

### 진행 중
| 항목 | 허브 | 상태 |
|---|---|---|
| **P6 실기 B**(Void·환불·매니저 PIN · 상태판 K-1111-p6-test) | Kyu | **보류 — Void 무반응 수정(fork #86) 머지 뒤 오케가 "시작" 안내** |
| fork #86 Void 무반응(원인 = Modal 위 Modal 중첩) | M3 → R0 | 착지 · **R0-1105-BH 리뷰 대기**(11-11) |
| storeport #211 Admin 상단 4자리 PIN 버튼 | M1 → R0 | 착지 · **R0-1105-BH 리뷰 대기** |
| storeport #212 나눠 결제 서버(split tender S1~S4) | M0 → R0 | 착지(M0-1105-AJ) · CI pos-integration 2회 초록 미확인 · **R0 리뷰는 BH 다음(한 번에 하나)** |
| 방법론 리포 curiocity-devai-method(private · v1.0 · 29파일) | M2 → 오케 | 생성 완료(M2-1105-AG · 4567df4) · **Kyu: Claude GitHub 연결에 리포 추가(K-1111-method-access)** · MP-006 후보 2건 Kyu 결정 대기 |

### 외부 대기
- Xendit key(QRIS · EDC 자동) · BLE 프린터 기기(도착 시 실기) · Sentry `pos-app` 프로젝트(Kyu 생성) · Apple 관련(EAS dev build · 완료분 제외).

### 다음(대기 · 발부 안 함)
- 분할 결제 영수증 renderer(M0-1105-AK) · 앱 "Pay in parts" UI(M0-1105-AL) · 추가 통합 시나리오(M0-1105-AM) — #212 머지 뒤.
- 앱 반품 품목 선택 화면 · 주문 상세 상태 이름 추가분 · Fulfill 시트(M3).
- Void 수정 머지 → P6 실기 B 시작 안내.

## 이력 — 11-09 판 (11-09 11:05 WIB · 아래는 당시 스냅샷 · 삭제하지 않음)

규칙: ⓐ 쌓인 PR 합쳐 머지 ⓑ 앱 mock = 서버 fixture ⓒ chore/docs(src 0) 오케 직접 머지 ⓓ 자동 투입 = `queue/<hub>/<ID>.md` ⓔ 허브 상시 금지(운영 SSH·railway CLI·운영 DB·키체인) ⓕ **R0·M2 = Sonnet · 허브 1회 실행 60분 상한(11-09)** ⓖ 오케 세션·허브 세션 매일 새로 · 인수인계 = handoff 파일 ⓗ **(11-09) 허브 프롬프트 = 항목마다 commit+push · 45분 시점 미완 명시 후 종료**.

| # | Kyu 의뢰 (원문 요지 · 날짜) | 우선 | 허브 | 상태 (11-09 11:05) | 이유 / 막힌 것 |
|---|---|---|---|---|---|
| **0** | **운영 장애: Admin·앱 주문 목록 500 · 영수증 화면 Server Error (11-07 22:50)** | **0** | M0 → R0 | **M0-1105-V = 25분 작업 뒤 한도로 끊김(push 0) → M0-1105-W 재발부(11-09 11:05 · 자동 투입) → R0 → 머지·배포 → Kyu 복구 curl** | #199 collection 삭제 경로 추정 · 로그 relay `logs/railway-api-…log` |
| 1 | 결제 서버 API · 자동 전환 · 세금/로고/quote | 1 | M0 | #193 #196 #197 #199 머지 · 배포 ✓ | — |
| 1d | Hand over = 예약 소진·재고 차감·전달 기록·Completed + 전달 교통정리 + 찌꺼기 예약 정리 도구 | 1 | M0/R0 | **#200 착지 · M0-W 가 같은 PR 에 커밋 → 그 뒤 R0 리뷰 → 머지** | Kyu 5차 실기(Reserved 누적) |
| 2 | 앱 P2 현금 · 주문 목록/상세 · 영수증 v2 | 1 | M3 | 머지 완료 · Kyu 실기 ✓(로고 크기는 #62/#63 뒤 재확인) | — |
| 2b | P3 선주문(보드 7·9·10) | 1 | M3 | #56 머지 · 칩·입력 ✓ · 날짜 피커·버튼 색 → #62 | → #2e |
| 2c | P4 결제 탭 Cash/Card(EDC)/QRIS + Hand over 문구 | 1 | M3/R0 | **#62 = M3-R 미완(코드 0인데 러너가 done 오표기) → M3-1105-S 재발부(자동) → R0 재리뷰** | 머지 뒤 Kyu 실기 |
| 2d | P5 교대(Open shift 강제 · Close shift · 캐셔) | 1 | M3/R0 | **#64(Z Report 가림 뿌리) → R0-1105-AG 리뷰 중** | 머지 뒤 Kyu 실기 |
| 2e | M3 화면 폴리시: 피커 · 선택 칩 연회색 · 로고 110 | 1 | M3 | **M3-1105-S 진행(#62)** · Fulfill 시트는 #200 머지 뒤 별도 | 충돌 방지 순차 |
| 2f | Fulfill 시트(Pickup/Delivery · 택배사·기사·운송장) + Delivery 칩 활성 | 1 | M3 | 대기(#200 머지 + M3-S 뒤 발부) | 서버 계약 #200 |
| 3 | 팔레트 D1 · accent 정리 | 2 | M3 | #47 #52 머지 ✓ | — |
| 5 | 프린터 BT-58D · ESC/POS(로고 비트맵·세금·캐셔) | 2 | M2 | **#63 착지 → R0-1105-AG 리뷰 중** | BLE 실기는 프린터 도착·EAS 뒤 |
| 5b | 앱 번들 안전(node: import 금지 · CI 가드 · R0 ⑦) | 2 | M2/R0 | #61 머지 · r0/README ⑦ | — |
| 6 | 통합 리허설 — R4 착지(fork#286 · 단 새 테스트 미실행 발견) → **M1-1127-G**: 워크플로가 spec 목록 실행 + 테스트 DB 적립률 1% 로 정확한 포인트 · 다음 R3(Case 2-A/2-B) | M1 | 진행 | — |
| 7 | EAS dev build | 3 | M2 | Apple Pending | — |
| 7e | 자동 투입 러너(hub-runner) | 2 | M1 | **v3 가동(M1-Y 완료 10:57 · R0·M2 Sonnet · 60분 상한 · heartbeat 30분) · M1-1105-Z(수동) = 착지 검증(exit 0 ≠ 완료) + cmux 탭 표시** | 러너 수정은 수동 투입만 · 교체는 허브 전부 idle 때 |
| 8 | Admin 리브랜딩·Settings(세금·로고 URL) | 3 | M0 | 배포 ✓ · Kyu 설정 ✓ | — |
| 8e | Admin Inventory Available 열 / POS Inventory 페이지 | — | — | Kyu 취소(11-07) | 유사 화면 혼란 |
| 9 | QRIS(Xendit) · EDC 자동 | 4 | M0 | 대기 | Xendit key |
| 10 | 분할 결제 · 환불/보이드 | 4 | — | 대기 | P6 (→ 11-11 위 절로 이동) |
| 12 | 외부 신청 3건 | 1 (Kyu) | Kyu | Apple 대기 · Xendit·은행 미착수 | — |
| 13 | 운영 SSH 허브 특정 · 금지 조항 ⑱ 전파 | 2 | 오케/M1 | 전파 완료 · 허브 특정 미착수(M1-Z 범위 밖 · 후순위) | 로그 16:04Z |
| 14 | 토큰 비용 절감(11-09 결정) | 1 | 오케/M1 | **R0·M2 Sonnet · 60분 상한 적용 완료(M1-Y)** · 세션 매일 새로 · 감시 10분 · 5허브 병렬 | — |

## 우선순위 변경 이력
- 11-07 11:45: #2c 해소 · #7c 종료 · #1c Delivery 서버 신설 · #8d 신설.
- 11-07 23:25: #0 운영 장애 신설(0순위) · #1d · #2e · #7e · #13 신설 · #8e 취소.
- 11-07 야간 자율 운영: tick 3(16:46Z)에서 한도 소진으로 중단 · 허브는 #63·#64 를 끝냄 · 랩업 미작성.
- 11-09 10:20: #14 신설(1) — 토큰 결정. #2f 신설(Fulfill 시트 분리). #2e 는 #62 에 흡수. #0 은 M1-Y 뒤 M0-V 재투입으로 재개.
- **11-09 11:05: M1-Y 착지 → 진단으로 M3-R "done" 이 가짜(코드 0)였음 확인. M0-V → M0-1105-W · M3-R → M3-1105-S 로 재발부(항목별 push 규칙 ⓗ 추가). #64·#63 은 R0-1105-AG 로 먼저 리뷰(#62·#200 은 재작업 뒤). M1-1105-Z 신설(러너가 리포트 없는 exit 0 을 done 처리하지 않게).**
- **11-11: 원장 통합(11-09 판 이후 누락분 합침). P6 환불·보이드·분할 결정 파일 5개 링크. P6 실기 B 는 Void 수정(#86) 머지 뒤. 분할 결제 서버 #212 착지. 방법론 리포 생성.**
- **11-13: handoff-20261113 병합. 허브 전부 idle → M2-1105-BD(vitest 2 fail · 테스트만) 발부. #232 판정 필요(오케) 추가. K1(#233 머지해)이 #236·K3 을 막고 있음.**
- **11-13 06:40: Kyu 06:35 회신 7항 반영(decision-next-big-20261113). #233·#236 머지. 다음 큰 것 = EAS 만(서랍 제외 · 프린터 이연) → M2-1105-BE 계획서 발부. M2-BD 착지 → R0-1105-DH. Kyu 06:38 "모든 허브들이 놀고있는데, 테스트없이는 투입할 프롬프트가 없어?" → 품질 일 4건 발부: M0-1105-BM · M1-1105-BN · M3-1105-BP · R0-1105-DI.**
- **11-13 07:00: #122(5b760c4)·#124(1a74335) 머지 · #232 닫음(R0-DI 판정 A) · M3-BP #123 → R0-1105-DJ 발부 · EAS Kyu 결정 3건 대기.**
- **11-14 09:15: 창 교체 → handoff-20261114.md. storeport #247(qris-status) 머지 → Kyu QRIS 재실기 대기. fork #131(BV+BW+BX+BY) CI 초록 · R0-1105-DX 진행 → APPROVE 뒤 Kyu 아이패드 실기 → 머지. 나눠결제 QRIS R1~R3 는 QRIS 재실기 통과 뒤. M1-1105-BT(러너 v7.3) Kyu 수동 투입 대기.**

## 11-15 13:30 마감 (오케 자율 구간 · 이 절이 최신 · 상세 = handoff-20261115.md "13:30 마감")
| 항목 | 허브 | 상태 |
|---|---|---|
| 로열티 R2 서버 #257 · R3 #258 · 계획서 #254 · 플러그인 #255 | — | ✅ 머지 |
| 손님 화면 설계 #139 · 서버 계약 #259 #260 #264 | — | ✅ 머지 |
| 손님 화면 서버 S1a #262 · S1c #265 · S2 #266 | — | ✅ 머지 |
| 손님 앱 G1 #263 | — | ✅ 머지 |
| R7 적립금 소멸 #261 | 오케 | 리뷰 대화 resolve 후 머지 |
| S1b 번호 연결 + R4 적립 | M0 | CH 시간 초과 → 이어받기 재발부 |
| R2 Admin #256 | M2 | CI 빨강(e2e · pos-integration) 원인 확인 |
| 손님 앱 G2 #268 | R0 | 리뷰 대기 |
| A0 웹 빌드 서빙 + CI | M2 | 진행 중(M2-1105-BQ) |
| G3 · A1 · A2 · POS 라운드 | — | 대기(설계서 §8 순서) |
| Kyu: QRIS 실기 · 러너 폴더 정리 · Mac 잠듦 방지 · GitHub 앱 Checks 권한 | Kyu | 대기 |

## 12-01 (09:17 WIB 인수인계 시점)
| 의뢰 | 허브 | 상태 | 비고 |
|---|---|---|---|
| 설계심 v1 실전 검증 | Kyu | 실기 | R0-1201-E 리허설 ✓36/✕0 · 8095 |
| P-1130-1718 시제품 승인 | Kyu | 대기 | 승인 시 fork#332 · storeport#519 코드·테스트 라운드 |
| sequential 3-5 fixme | — | 대기 | R-A 승인 후 해제 |
| 러너 v8.8 report 파일 미생성(M1-1201-E · R0-1201-E) | 오케 | 대기 | report_src 경로 원인 확인 |
| 설계심 도메인 결정 | Kyu | 대기 | sim.curiocity.dev / sim.meros.id / sim.storeport.app · 로그인 벽 필수 |
| 이연(v1 동결): 아티팩트 업로드 · artifact db · 다상품 | — | 이연 | v1 안정 후 |
