계획서 72f6caa53 · 대사 25줄(됨 9 · 고침 10 · 신규 6) · 라운드 5 · Kyu 질문 3

# M1-1202-C · 손님 화면 결제 후 흐름 계획서

## 산출물
- relay `plans/cd-thankyou-flow-20261202.md` 신규 1건 · 327 lines · 코드 0줄 · 포트 사용 안 함.
- 커밋: `72f6caa53 docs(plans): M1-1202-C — 손님 화면 결제 후 흐름 계획서` (origin/main 직접 푸시).

## 대사표 요약 (결정 12-02 "A 로 해줘" 각 줄 ↔ 현재 코드 25줄)
- **됨 9** · **고침 10** · **신규 6**
- 핵심 고침: EarnedPanel 5s 뒤 이름·포인트 가림(현재는 패널 전체 그대로 노출) · Skipped 5s 뒤 Welcome 직행(감사합니다 중간 단계 없음) · "끝남" 정의 5s → **10s** (Points earned 5s + 감사합니다 5s).
- 핵심 신규: CD `earned-thanks-only` / `skipped-thanks-only` 전용 화면 · Skipped 뒤 감사합니다 상태 · R-B 자동 SKIP 트리거(라운드 외 M1-1130-AI 머지에서 처리).

## "끝남" 재정의 전파 영향
- POS `paymentLocked` 잠김 시간: 5s → **10s** (POS 코드 변경 없음 · `occupant.state === 'in_progress'` 식 그대로).
- 다음 카트 자동 승격(`shouldAutoReleaseFinishedOccupant`): 5s → 10s.
- Hand over 뒤 CD: 감사합니다까지 자연 유지 (in_progress 10s 윈도 안).
- R-C 초기화 아이콘: 즉시 released (결정 요구 — 변경 없음).
- Welcome 복귀(다음 카트 없을 때): **Q3 로 질문** (서버 자동 release 조건 확장 필요성 — 현재 `shouldAutoReleaseFinishedOccupant` 는 "다른 active+상품 카트" 필수라 결정과 어긋남).

## 상태 모델 선택
- **안 A 권장** — 윈도 상수만 5000→10000 · enum/랭킹/가드 전부 그대로. 테스트는 elapsed 4경계(2s·5s·7s·11s).
- 안 B — `sub: 'points_earned'|'thanks'` 서브스테이트 추가. 가독성 高, 코드 변경 多.

## 명세 갱신 목록 (라운드 R4 대상)
- `specs/screens/customer-display.md`: `CD-EARNED` · `CD-SKIPPED` · `CD-OCCUPANCY-STATE` · `CD-RELEASE-REQUEST` + 신규 `CD-THANKYOU` 행
- `specs/flows/pos-cd-sync.yaml`: `cd.earned`·`cd.skipped` 체류 10s · timer 엣지 10s
- `specs/screens/pos-payment-flow.md`: `POS-PAYMENT-LOCK` 해제 조건 문구 · `SUCC-HAND-OVER` 주석
- `plans/cd-occupancy-20261129.md`: 규칙 9 각주(대체 표기)

## 설계심 확인 경로
- V-3 시간 칸(sim-clock env 주입) **필요** — 10s 실시간 대기 flaky 회피. sim-clock R-STRP-3 기반(이미 머지).
- V-3 전 확인: 단위 테스트(`now: Date` 주입) · CD 컴포넌트 테스트(RNTL `remaining_ms` prop) · 통합 테스트는 `advance(11000)`.

## 라운드 분할 (R1 이 PR → R2→R3→R4→R5)
| R | 리포 | 소요 | 핵심 파일 | 기계 판정 + Kyu 실기 |
|---|---|---|---|---|
| R1 | relay | 45m | `plans/cd-thankyou-flow-20261202.md` (완료) | markdown lint · Kyu §6 질문 3개에 답 |
| R2 | storeport | 40m | `register_session/lifecycle.ts` 상수 5000→10000 · 단위/통합 테스트 | `pnpm test:unit && test:integration` 그린 · iMac "A Correct→10s→B Payment 활성" |
| R3 | storeport/CD | 40m | `EarnedPanel.tsx` · `SkippedPanel.tsx` · `app/index.tsx` SKIPPED_DISMISS 변경 | Playwright `cd-sync-flow` · `receipt-done` · "5s 이름 사라짐 · 다시 5s Welcome" |
| R4 | relay | 30m | 명세 3파일 + plan 각주 | `check:pr` 그린 · Diff OK |
| R5 | pos-m1 | 20m (코드 無) | e2e "앞 손님 5s" 상수 → 10s | `check:pr` · 실매장 1회 |

## Kyu 질문 3개
1. **Q1**: 감사합니다 5초 중 캐셔가 Ask Phone 누르면? (a 번호 재입력/b 무시/c 되돌림) — 오케 권장 **a**.
2. **Q2**: "다음 카트 payment 진행" 이 Payment 버튼 활성만인지 Checkout 진입까지 포함인지 — 오케 해석 **Payment 버튼 활성만**(상품 담기·Checkout 진입은 10s 전에도 규칙 3 로 허용).
3. **Q3**: 다음 카트 없을 때 "감사합니다 5초 뒤 Welcome" 트리거 — (a 서버 자동 release 카트 유무 무관/b CD 로컬 fallback) — 오케 권장 **a** (서버 단일 원천 유지). K5 Hand over 안 끝난 주문 표시는 기존 보류 유지.

## 보존 요소 체크
- [x] 제품 코드 0줄 · 포트 미사용.
- [x] fork/storeport/relay 기존 e2e 손 안 댐 (영향 목록 §7 보존 목록).
- [x] R-A·R-B·R-C·R-C2·R-D 11-30 결정 그대로 유효(라운드 외).
- [x] 11-29 규칙 1~8 유지 · 규칙 9 는 이 결정으로 대체 명시.
- [x] 11-30 M1-1130-AH(EarnedPanel "Thank you only 영원 유지") 는 결정 12-02 로 추가 전환 필요 — proposal/P-1130-1718 머지 전/후 모두 R3 범위.

## 변경 안 하는 결정
- `CdOccupancyState` enum 그대로 · `pickBestSnapshot` 랭킹 그대로 · POS `occupant.state` 소비 식 그대로 · OrderSnapshot 컬럼 추가 없음 · 적립·결제·환불 라우트 무관.
