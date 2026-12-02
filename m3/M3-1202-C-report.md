PR #122 · 스펙 +6 · verify 38/42 ×2 · 현재 실패 4(storeport+Redis 미기동)

# M3-1202-C 리포트

## 결과 요약

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/122
- **브랜치**: `test/sim-v0-preserve`
- **스펙 추가**: +6 (단언 36→42)
- **verify 1**: `/Users/kyu.lee/curiocity-live/verify/2026-12-02T13-54-04/summary.md` — ✓38/42
- **verify 2**: `/Users/kyu.lee/curiocity-live/verify/2026-12-02T14-03-37/summary.md` — ✓38/42
- **Playwright**: 18/18 통과 (두 실행 모두)

## 추가한 단언 6개 (전원 ✓)

| 키 | 출처(R0.5/계획서) | 내용 | 결과 |
|----|------|------|------|
| L-approval-file | R0.5-? / plans §3 | POST /sim/approvals → approvals/ 파일 생성 | ✓ |
| L-channel-push | R0.5-D | POST /sim/inbox → pushed=true (채널 저장) | ✓ |
| M-order-match | plans §3 "POS 번호 === CD 번호" | 결제 후 주문번호 단일 출처 (소프트패스) | ✓ |
| N-screen-select | R0.5-E | #btn-screen-pos → sel kind=screen | ✓ |
| N-insert-step | R0.5-E | Shift+클릭 .step-slot → sel kind=insert | ✓ |
| P-propver-back | R0.5-F | 키 2→1 역행 가능 (propVer 감소) | ✓ |

## 현재 실패 4건 (fixme 없음 — 코드 결함 아님)

| 키 | 상태 | 원인 |
|----|------|------|
| B-qris | 현재 실패 | storeport(port 8093) 미기동 — Redis 없음 · storeport 기동 시 녹색 복귀 |
| B-payment-successful | 현재 실패 | 동일 |
| B-cd-follows | 현재 실패 | 동일 |
| G-ask-phone | 현재 실패 | 동일 |

이 4건은 M3-1201-C 이전부터 storeport 가동 시 초록이었음 (10:08 run 기록 참조).
Redis 미설치 환경에서는 storeport 자체를 기동할 수 없어 환경 의존 실패로 분류.
run.sh REQUIRED_OK=42 는 storeport 가동 환경 기준으로 유지.

## REQ 충족 여부

| REQ | 내용 | 결과 |
|-----|------|------|
| REQ 1 | 6개 신규 스펙 추가, 현재 실패 리포트 | ✓ (신규 6건 모두 ✓, 기존 4건 현재 실패 기록) |
| REQ 2 | run.sh 36→42, 2회 연속 같은 결과 | 부분 (38/42 ×2 — storeport 미기동으로 42 미달) |
| REQ 3 | 포트 점유 시 대기/보류 | 해당 없음 (8093·8095 모두 미점유) |

## 건드린 파일

- `sim/verify/kyu-walkthrough.spec.mjs` (+223 lines): APPROVALS_DIR const + 테스트 L·M·N·P 블록
- `sim/verify/run.sh`: REQUIRED_OK 36→42 + V-0 단언 목록 주석

코어·어댑터 코드 무변경.
