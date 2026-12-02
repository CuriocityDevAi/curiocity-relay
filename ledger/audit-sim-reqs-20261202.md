# 설계심 요구 대사표 (11-30 ~ 12-02) — Kyu 15:48 "빠진게 있나 … 미구현된게 잇나 확인해줘"

근거: decision-kyu-simulator-20261130-1357 · decision-sim-v2-20261201 · plans/sim-v2-20261201.md · 시안 sim/design/v2-mockup-20261201.html · Kyu 12-02 실기 스크린샷.
상태 판정 = 오케가 12-02 실기 화면으로 본 것. "확인 필요"는 M3 가 코드로 확정.
🔴 = Kyu 재언급(12-02 15:44 · 15:48) → 다음 발부 무조건 포함.

## A. 설계심 v2 (12-01 12:58 원문 · 13:18 결정)
| # | 요구 | 상태 |
|---|---|---|
| A1 🔴 | 자유 테스트 / 시나리오 테스트 두 모드 | 미구현 · core/shell/app.js 전역에 mode 플래그 없음 · renderMap(1268-1511) 단일 뷰 |
| A2 🔴 | 맵 색: 무채(안 감) · 노랑(시나리오 기대 길) · 초록(지나감·맞음) · 빨강(틀림) + 순서 번호·화살표 | 부분 · core/shell/app.js:1402-1500 walked/안걸은+current 2색 + 번호만 · 노랑·빨강 없음 |
| A3 🔴 | 안 가본 길 / 테스트한 길 구분 표시(⑧) | 미구현 · core/shell/app.js:1270 pathStatuses 경로 단위 · 노드 단위 coverage 없음 |
| A4 | 맵 한글·줄임 없음(문제2) | 부분 · apps/meros-pos-cd/names/pos.json(500줄)·cd.json(407줄) 채워짐 · core/shell/app.js:1306 cellLabel fallback 존재 · Kyu 실기에서 `__CAROUSEL_ITEM_0__` 류 fallback 노출 확인 |
| A5 | 자동 발견 토스트 [적용]/[무시](⑤) · 전환 전 경로 저장 | 미구현 · core/model/match.js:17 matchTrace 는 있음 · core/shell/app.js 에 Toast 호출 없음(renderUndoToast 만) · runs/ 저장 없음 |
| A6 | 승인 시 안 보낸 말풍선 "지금 보낼까?" | 미구현 · core/shell/app.js:736 '이 경로 승인' 버튼이 unsent 체크 없이 바로 approve · "지금 보낼까" 문자열 0회 |
| A7 | 종 알림 · 안 본 제안 수 · 제안 목록 모달 → 시나리오 자동 선택 | 미구현 · core/shell/app.js 에 bell·notifications·inbox 폴링 없음 |
| A8 | ① 기대 결과 · 단계별 ✓/✕ · ✕ = 말풍선 · 분기 마름모(기존/신규 고객) | 미구현 · core/model/expect.mjs 는 존재하나 shell 에서 verdict UI/저장 미사용 · machine.meta.branch 없음 |
| A9 | ② 두 레인(POS/손님 화면) + 동기화 화살표 | 미구현 · renderMap 단일 행(cells 1 줄) · pos_chip/cd_shows 메타 존재하나 레인 분리 로직 없음 |
| A10 | ③ 시간 경과 칸 + [시간 건너뛰기] | 미구현(S2 연결) · core/server/clock.js:1-44 있음 · 전역 G-clock-skip 버튼만 · 맵 ⏱ 노드 없음 |
| A11 | ④ "이 경로 승인" → "이 버전 승인" · 자유 테스트 승인 = 새 시나리오 | 미구현 · core/shell/app.js:736 라벨 '이 경로 승인' 그대로 · scenarios/ 저장 경로 없음 |
| A12 | ⑥ 제안 1~N 누적 영향 → 재테스트 필요 시나리오 표시 | 미구현 · core/model/impact.mjs:36-107 단건 영향만 · 셸에 뱃지 없음 · 누적 래퍼 없음 |
| A13 🔴 | ⑦ 하단 단계 기록 → 맵 통합 · 말풍선 아이콘 · 맵에서 + | 미구현(S8) · core/shell/app.js:775 renderSteps 그대로 · 노드에 💬 아이콘·사이 ＋ 없음 |
| A14 | ⑧ 오케 응답 "작업 중"(예상 시간 없음) | 미구현 · claim/<proposalId>.flag 경로 없음 · "작업 중" 문자열 셸 0회 |
| A15 | "시나리오" 이름 변경 | 완료 · core/shell/app.js:1365,1373,1462 '시나리오' 사용 |
| A16 | ⑧ 맵 명세 자동 생성 | 완료 · apps/meros-pos-cd/model/paths.json(9031줄 자동) · apps/meros-pos-cd/model/paths.mjs:1-24 어댑터 |

## B. 11-30 결정
| # | 요구 | 상태 |
|---|---|---|
| B1 | 승인 흐름 = 자동 테스트 대본(Playwright) · 착지 기준 = 승인 대본 초록 (14:00) | 미구현(23:20 v1 동결로 연기) · core/export/playwright.mjs:7 는 대본 생성만 · 승인 게이트 없음 |
| B2 | 바뀐 지점(값·화면) 눈에 띄게 표시 · 흐름 글 요약 (13:57) | 부분 · core/shell/app.js:751-755 "다른 단계 N개" 숫자만 띠 · 셀 레벨 하이라이트·흐름 글 없음 |
| B3 | 확인 완료 경로의 테스트 데이터 보관·재사용 (15:00) | 미구현 · runs/*.json 저장 로직 없음 · pathStatuses 메모리만 |
| B4 | Shift+클릭 한 개 선택 시 부품 **공식 명칭** 표시 (15:50 ②) | 부분 · names/pos.json(500줄)·cd.json(407줄) 채워짐 · Kyu 실기에서 `__CAROUSEL_ITEM_0__` 류 fallback 노출 확인(A4 와 짝) |
| B5 | 말풍선 ON/OFF 버튼 (15:50 ④) | 미구현 · core/shell/app.js·index.html 에 bubble 토글 속성·버튼 0회 |
| B6 | 제안 = 눌러 볼 수 있는 시제품 빌드(23:34) → 12-01 15:57 "제안 = 진짜 코드 브랜치" | 미구현 · core/shell/app.js:843 'no-build' class 분기 존재 = 빌드 없는 상태 · 브랜치 switch 경로 미구현 |

## C. 12-01 오후 ~ 12-02
| # | 요구 | 상태 |
|---|---|---|
| C1 | POS만 / 손님 화면만 / 둘 다 띄우기 (17:03) | 부분(α5a) · core/shell/app.js:16,266-268 selected_lanes/off_lanes 서버 측 필터 · CLI/UI 선택기 없음 |
| C2 | 말풍선 → 비공개 저장소 → 오케 (16:04·16:27) | 부분 · core/build/serve.mjs:341-377 채널 저장 경로 있음 · core/store/channel.mjs:82-122 push 실패 fail-open(S7 버그) |
| C3 | 결과 보기 아티팩트 | 미구현(이연) · Kyu "아주 나중에" (12-01 R-STRP amend 4 폐기 뒤 "아주 나중" 이연) |
| C4 | 12-02 실기 S1~S8 | 미구현(계획) · plans/sim-fix-20261202.md(M3-1202-A) R-S4-1 진행 중 · S6·S5·S7 대기 |

## 누락 원인 (오케)
1. v2 계획서(M3-1201-D)는 나왔지만 같은 날 15:52 진짜 storeport 전환 · 16:54 플랫폼화로 우선순위 이동 → v2 화면 라운드 0건 발부.
2. 원장 open-requirements v2 절이 "문제1 + ①~⑧" 한 줄 → 개별 항목이 발부 대사에 안 잡힘.
3. 11-30 23:20 v1 동결(Kyu)로 B1·B6 등 의도적 연기분이 연기 상태 표시 없이 사라짐.
→ 조치: 이 표가 정본. 항목별 상태는 M3 코드 확인으로 확정 후 갱신.
