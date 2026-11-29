fork#306 APPROVE · fork#308 APPROVE

- fork#306 (M3-1129-F/G @1a771c0): 주문 상세 금액 포맷(세전 Subtotal + PB1 N% · Tax Total 중복 제거) · Orders "POS (마스킹 번호)" 라벨 모두 정상. 로컬에서 branch 3/3 pass · master 3/3 fail 로 레드→그린 계약 성립 · 서버 수정 불필요 (POS 쪽 `qc.invalidateQueries(['orders'])` 가 근본 조치).
- fork#308 (M2-1129-F @85be7bd): Settings 하단 "Build d0501a9 · 2026-11-29 06:57 WIB · #303" 노출. vitest 8/8 pass · git 없는 /tmp 에서 gen-build-info → "Build unknown" 안전 fallback · `.gitignore` 로 `constants/build-info.json` 커밋 차단 · 비밀값/절대경로 없음 · dev-refresh.sh 오프라인 보호 (`git fetch ... || true`).

## 실행 상세

### ① fork#306 (M3-1129-F/G)

- 재현 경로: `~/projects/curiocity-relay-wts/R0-1129-M/pr306` (브랜치) · `~/projects/curiocity-relay-wts/R0-1129-M/pr306-master` (master `faa4911`). 각 worktree 에서 `npx expo export -p web` + `SCREENSHOT_DIR=... npx playwright test e2e/flows/m3-1129-g-*.spec.ts`.
- 브랜치 결과: 3 passed (order-detail-amounts: PB1 분리 · legacy 옛 주문 · orders-phone-label).
- master 결과: 3 failed — 품목 Rp 16,500 · Subtotal Rp 16,500 · Tax Total row 존재 · #226 "POS (Unknown Customer)" (M3-1129-F 가 없을 때 실패 지점 확인).
- 스샷 쌍 (`e2e/screenshots/m3-1129-g/{master,branch}/*.png`, 1280×800) 눈 판정 — 보고서 ①·② 표와 일치.

#### 위험 항목 요약

| 항목 | 판정 | 근거 |
|---|---|---|
| `pos_totals` 없는 옛 주문 | 회귀 0 | legacy spec 분리 — Subtotal + Tax Total 1 count · PB1 label 0 count 확인 |
| 환불·부분 환불 | 안전 | 수정은 **표시 전용** — grandTotal/outstanding/payment collections 미터치 |
| SC 있는 주문 (PB1 없음) | 올바름 | hasPosBreakdown true + Tax Total 숨김 조건은 `pb1 > 0` 만 → Subtotal(세전)+Tax Total+SC |
| 할인(프로모션) 주문 | 다음 티켓 | item.subtotal 은 할인 전 값 — 현 POS 흐름은 프로모션 미사용 → 블로커 아님 |
| `['orders']` invalidate 과도 재조회 | 문제 없음 | phone-entry · link-customer 두 저빈도 mutation onSettled 에서만 트리거 |
| 총액·결제 계산 미터치 | ✓ | deriveGrandTotal / deriveOutstanding 호출 그대로 |

#### 서버 수정 가설 결론 (전달)

서버 수정 **불필요**. storeport `linkCustomerToOrder` 가 `order.customer_id` 를 phone-based customer 로 교체하고 새 customer 는 email=null + phone=+628... 으로 생성 → POS React-Query 캐시 무효화만 추가하면 됨. 본 PR `api/hooks/customer-flow.ts:77` + `api/hooks/pos-orders.ts:189` 의 `qc.invalidateQueries(['orders'])` 가 근본 조치. 추가로 포맷터가 "POS email + phone 있음" 케이스를 마스킹 번호로 뽑는 것은 edge path (서버가 기존 guest customer 를 유지) 대응.

### ② fork#308 (M2-1129-F)

- 재현 경로: `~/projects/curiocity-relay-wts/R0-1129-M/pr308`.
- vitest: `npx vitest run __tests__/m2-1129-f-build-info.test.ts` → 1 file · 8 tests passed (157ms). ⓐ 전체 포맷 · ⓑ Build unknown · ⓒ PR 없음 · ⓓ WIB 없음 · ⓔ hash 만 · behind true/false/null.
- 스샷 (`e2e/screenshots/M2-1129-F-settings-build-info.png`) 눈 판정: Log Out 섹션 바로 아래 "Build d0501a9 · 2026-11-29 06:57 WIB · #303" — ink-subtle (behind=0) 색. 규격 ① 영어 · 토큰 순서 일치.

#### 위험 항목 요약

| 항목 | 판정 | 근거 |
|---|---|---|
| 빌드 정보 파일 없음 / git 없음 (EAS·CI) | 안전 | /tmp 깔끔 디렉토리에서 `gen-build-info.mjs` 직접 실행 → "POS build unknown (git 없음)" · JSON 전 필드 null · exit 0. app.config.js getBuildInfo() 도 전 필드 null fallthrough → Settings "Build unknown" |
| 생성 파일 git 커밋 유입 | 차단 | `.gitignore` 에 `constants/build-info.json` (41-44 line) |
| 비밀값·절대경로 미포함 | ✓ | short hash · ISO · PR 번호 · behind 수만 |
| `scripts/dev-refresh.sh` 오프라인 | 안전 | 세 분기 모두 `git fetch ... 2>/dev/null \|\| true` · gen-build-info 내부 safeGit try/catch → behind null 로 전환해 경고색 OFF |
| 사고 11-28 재발 방지 설계 | ✓ | Settings 맨 아래 작은 줄 + behind 주황 + dev-refresh 첫 콘솔 줄 · 눈 확인 경로 확보 |

## 액션

- PR #306 승인 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/306#issuecomment-7248533662 (오너가 자기 PR 승인 불가라 `gh pr review --approve` 대신 commented APPROVE 로 남김)
- PR #308 승인 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/308#issuecomment-7248538726
- 미해결 리뷰 대화 없음 (자동 CI summary 뿐) → resolve 할 대상 없음.
- 머지 금지 (상시 조항 ⓒ).
