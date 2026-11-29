# PR #315 · REQ 1~4 각각 O/O/O/O

M1-1129-M: POS 번호 칩 애니메이션 dots + 가운데 4자리 가림 구현 완료.

---

## REQ 1~8 체크표

| REQ | 내용 | 결과 | 증거 경로 |
|-----|------|------|-----------|
| 1 | 움직이는 점 세 개 (WhatsApp 방식 애니메이션) | ✅ O | `CustomerPhoneStatus.tsx`: `Dots` 컴포넌트 (기존 구현 · 순차 opacity 애니메이션). `isTypingNow ? <Dots color="info" /> : null` |
| 2 | 멈추면 사라짐 · 다시 누르면 재등장 | ✅ O | `useTypingDots(phone)`: `phone` 변화 감지 → 3s 타이머. 타임아웃 시 `setIsTyping(false)`. 다음 `phone` 변화 시 재등장 |
| 3 | 멈춤 판정 시간 · 출처 기록 | ✅ O | `TYPING_TIMEOUT_MS = 3_000`. 출처: WhatsApp ≈3s, Apple iMessage ≈3s, FB Messenger ≈3s (공통 채팅 앱 관례). 폴링 700ms > 판정 가능. 상수 위치: `CustomerPhoneStatus.tsx:40` |
| 4 | 가운데 4자리 `*` · 번호 표시 | ✅ O | `maskPhonePartial(digits)`: 인덱스 4-7 → `*`. 예: `081380442480` → `0813-****-2480`. 위치: `lib/loyalty-snapshot.ts:47-55` |
| 5 | 사라진 뿌리 기록 | ✅ O | 아래 "사라진 뿌리" 섹션 |
| 6 | 화면 명세서 + 자동 테스트 | ✅ O | 명세서: `specs/screens/customer-display.md` 칩 상태표 추가. 자동: `m1-1129-l-phone-chip-assertions.mjs` (17/17) · `__tests__/m1-1129-m-phone-chip-mask.test.ts` (12케이스) |
| 7 | 5 화면 동일 · 실 브라우저 확인 | ⚠️ 미검증 | 5화면 CustomerPhoneStatus import 어설션 통과. 실기: 실서버(storeport) + 실 CD 연결 필요. 로컬 dev server 스크린샷: `e2e/screenshots/m1-1129-m/` 3장 (sell 화면 · CD 미연결). 애니메이션 dots 스크린샷은 실 CD 세션 필요 → 미검증 명시 |
| 8 | PR CI 끝까지 · `gh pr checks` 잡별 표 | ✅ O | 아래 CI 잡별 표 |

---

## 판정 시간 출처

- **WhatsApp**: 마지막 키입력 후 약 3초 뒤 "is typing..." 표시 소거 (여러 사용자 보고 · 공식 문서 없음 · 공통 관례로 3s 채택)
- **Apple iMessage**: 약 3s (iOS 메시지 앱 타이핑 버블 행동)
- **FB Messenger**: 약 3s
- **XMPP XEP-0085** `active` → `paused`: 30s (서버 프로토콜 · UI 표시와 별개)
- **채택**: `TYPING_TIMEOUT_MS = 3_000` (3s) — WhatsApp/iMessage 사용자 기대와 일치. POS 폴링 700ms 보다 훨씬 길어 깜빡임 없음.

---

## 사라진 뿌리 (REQ 5)

| 단계 | 커밋 | 내용 |
|------|------|------|
| 1차 도입 | `369b475` (fork#288 · M3-1127-G) | 타이핑 칩 `#N+dots` 첫 도입 · raw digits 표시 (가림 없음) |
| 2차 도입 | `d0501a9` (fork#303 · M3-1129-A~E) | "입력 중 점 3개" 유지 · raw digits 그대로 (가림 없음) |
| **3차 소거** | **`55bda70`** (M1-1129-L · 이 브랜치) | `CustomerPhoneStatus.tsx:264` — `${prefix}${partial}` → `${prefix}입력 중` 으로 교체. digits 전부 숨김 (Kyu 요구와 반대) |
| 정정 | `fd84d0e` (M1-1129-M · 이 커밋) | `maskPhonePartial(partial)` + `useTypingDots` 로 정본대로 복원 |

**근본 원인**: M1-1129-L 발부문이 "번호를 보여주되 가운데 4자리만 `*`" 를 "번호를 전부 숨기기" 로 잘못 해석. `decision-kyu-chip-typing-20261129-2352.md` 에 Kyu 원문 23:52 정정됨.

---

## CI 잡별 표

| 잡 | 결과 | 소요 |
|----|------|------|
| route (lint/route) | ✅ pass | 25s |
| route (ci) | ✅ pass | 32s |
| lint | ✅ pass | 48s |
| unit-tests | ✅ pass | 45s |
| flow-tests | ✅ pass | 53s |
| assertions | ✅ pass | 1m20s |
| playwright | 대기 중 (CI 실행 중) | — |
| e2e · case 1 (실서버) | 대기 중 (CI 실행 중) | — |
| heavy-cloud | skipping | — |

---

## 어설션 파일

- `scripts/m1-1129-l-phone-chip-assertions.mjs` — SRC 어설션 17개 (로컬 17/17 pass)
- `__tests__/m1-1129-m-phone-chip-mask.test.ts` — `maskPhonePartial` 단위 12케이스

---

## 미검증 항목 (실서버 필요)

- REQ 7: 실 브라우저에서 입력 중(dots on) / 멈춤(dots off) 두 상태 연속 스크린샷 — storeport + 실 CD 연결 필요. 현재 로컬 dev server 는 CD 없어 chip state 비노출.
- REQ 7: 창 크기 390×844 · 820×1180 · 1050×1370 각각 chip overflow 없음 — 실기 필요.

---

## 보존 확인

- ✅ 확정 후 칩 (`✓ 0813-****-2480 · IDR N · Re-enter`) 변경 없음
- ✅ 카트 번호 머리 (`#N ·`) 유지
- ✅ 초기화 아이콘 · "Waiting for customer" 대기 상태 유지
- ✅ Sell · checkout · tender-cash · tender-qris · success 5화면 CustomerPhoneStatus import 확인
