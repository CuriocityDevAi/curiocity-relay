PR #201 · APPROVE · 화면 박스 ✓ · 개발 글자 0 ✓ · 노란 박스 ✓ · 보내기 중복 0 ✓ · 회귀 ✓

## 개요
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/201
- 브랜치: feat/sim-timeline-screens
- sim 포트: 8193 · storeport 포트: 8096
- 실행 명령: `bash scripts/sim-try.sh feat/sim-timeline-screens --sp-port 8096 --sim-port 8193`
  (--sp-port 8089는 storeport 허용 범위(8093/8094/8096/8097) 외라 8096 사용)

## 테스트 결과

| 테스트 | 결과 |
|---|---|
| vlite-m0-1207-b A~E (신규) | **5/5 ✓** |
| vlite-r1-timeline | **4/4 ✓** |
| vlite-r1b-polish | **3/3 ✓** |
| vlite-m0-1207-a | 4/5 (B = spec 파일 위치 기존 이슈, M0-1207-B 범위 외) |

## REQ 항목별 판정

### REQ 0 — 변경 범위 ✓
변경 파일 9개 (sim/core/shell/*, sim/core/build/serve.mjs, sim/core/store/channel.mjs, plans/, 테스트). 범위 외 혼입 없음.

### REQ 1 — POS 레인 화면 박스 ✓
- 타임라인: [INITIAL SCREEN: 1 Choose Sell] → [SELL: 2,3,4 Add product] → [CART: 5 New order]
- DOM 경로 글자 0건 ✓ · ULID 0건 ✓ · "미매핑" 0건 ✓
- order_ 노출 금지 (vlite-r1b-polish 테스트 2 통과) ✓

### REQ 2 — 크로스 레인 interleave ✓
- .tl-box-xlane 렌더 확인, ⋯ 텍스트 포함 ✓ (테스트 B 통과)
- POS 박스 안 "⋯ 손님 화면 N~M" 형식 ✓

### REQ 3 — 말풍선 오렌지 박스 + R057 ✓
- .tl-box.has-bubble 오렌지 테두리 ✓
- .tl-box-bubble-badge "말풍선 1" 뱃지 ✓
- .tl-box-step-dot ● 도트 ✓
- 화면 전환 후 .sel-dot = 0개 (R057 수정) ✓
- 테스트 C 통과

### REQ 4 — 보내기 연타 중복 차단 ✓
- 5회 연타 → sendState = 'sent' (한 번만 실행) ✓
- sentBubbleIds.size ≤ 2 ✓
- /sim/bubble-acks 엔드포인트 {"acked":[]} 정상 ✓
- channel.mjs::checkAcks export 확인 ✓
- 테스트 D 통과 · "보냄 ✓" 토스트 확인

### REQ 5 — 회귀 없음 ✓
- 콘솔 에러 0건 ✓ · raw hex 0건 ✓ · 미매핑 팝업 없음 ✓
- 경로 초기화·승인 대기 한 줄 회귀 없음 ✓

## 스크린샷
- screenshots/01-initial-shell.png — 초기 셸 화면
- screenshots/02-timeline-pos-lane-1.png — POS 레인 화면 박스 (SELL→CART)
- screenshots/03-bubble-orange-box.png — 말풍선 오렌지 박스 + 뱃지 + ●
- screenshots/04-after-screen-change-sel-cleared.png — 화면 전환 후 sel-dot 0 (R057)
- screenshots/05-after-send-5clicks.png — 보내기 5회 연타 후 "보냄 ✓" 상태
- screenshots/06-cd-initial.png — 손님 화면 초기 상태

## 판정
**APPROVE** — PR #201 GitHub 코멘트 제출 완료.
