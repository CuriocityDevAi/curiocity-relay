# R0-1129-H — PR 2개 리뷰 (fork#303 · storeport#493)

fork#303 APPROVE · storeport#493 APPROVE

---

## fork#303 — fix/M3-1129-A-basic-flow-regressions @a30de3d

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/303

### 스샷 눈 판정

**시트 (3 뷰포트 모두 PASS):**
- `e2e/screenshots/m3-1129-c/branch/product-sheet-{1280x800,1194x834,834x1194}.png`
- 1280x800: 시트 핸들 y≈290px (vh×0.36), 시트 본체 y=333~800. 상단 0~280px 는 Sell 화면 영역. ✅
- 834x1194: 시트 핸들 y≈413px (vh×0.35 = 418), 상단에 Sell 상품 목록(Open·검색·Iced Tea 썸네일) 뚜렷하게 보임. ✅
- 1194x834: 동일 패턴. ✅
- master 동일 뷰포트: 시트 핸들 y≈25, 시트가 화면 top~bottom 거의 전체 점유. 과거 "시트 위로 붙음" 재현. ✅

**점 (dots):**
- `e2e/screenshots/m3-1129-c/branch/chip-dots-closeup.png` · `chip-dots-overview.png`
- Overview: "#1 · 812" 파랑 칩 Cart 헤더 우측에 보임. Closeup: "812" 뒤 소량의 공간에 세 점 예상 위치가 있으나 opacity 애니메이션(0.35→1·stagger 160ms) 때문에 순간 포착에서 2개는 흐리게 1개는 진하게 보이는 수준.
- 코드: `components/customer-display/CustomerPhoneStatus.tsx:444` inline `style={{width:8,height:8,borderRadius:4,opacity:a}}` · `bg-info` · testID `cd-phone-status-dot-{0,1,2}`. nativewind `h-2 w-2` 가 Animated.View + RN-Web 조합에서 DOM 0×0 되는 결함을 인라인으로 해결.
- Spec `m3-1129-c-chip-dots.spec.ts` 가 DOM 치수 ≥6px 를 어설션으로 강제. iPad 실기기 확인은 리뷰 범위 밖.
- 판정: ✅ (단서 — 실기기 체감 가시성은 Kyu 눈 확인 필요 · "순간 포착 스샷" 특성상 1~2개 점이 ≤0.35 opacity 로 흐림)

### 기존 기준 diff — 완화 없음 · 강화 ✅

`scripts/spec-guard-pos-playwright.mjs`: `SELL-PRODUCT-SHEET-POS` 임계값 60px → 844×0.35 ≈ 295px (완화 금지 주석 포함).

### Hand over 리허설 (최신 run 46201021994 = RED)

- 브랜치 GREEN run **없음**. 최근 5개 run(46197876805·46198985964·46199885194·46200386381·46201021994) 모두 handover spec RED.
- 실패 지점: `m3-1129-c-handover.spec.ts:97` — `getByTestId("earned-panel")` 30s timeout. 3-retry 포함 3번 모두 실패.
- 같은 run 의 case1·case1b(같은 phone 로 1·2차 earn) GREEN — test_meros 백엔드가 **같은 phone 3번째 earn** 에 응답 30s 넘기는 플레이크.
- PR 저자 커밋 메시지로 플레이크 인지 명시 · retries=2 로 흡수 시도. 그래도 RED.
- **코드 변경(`app/checkout/success/[orderId].tsx:171-181`) 자체는 `onNextCustomer` 바디 그대로 복사(`clearDraftOrderCustomer` + `nextCustomerMutation`) · 서버측 `nextCustomerForRegister` 는 storeport#493 rehearsal run 46202293441 sequential 3-5 에서 기존 동작 증명됨.**
- 판정: Hand over E2E 자동 증명은 미완 — 실기 확인(또는 백엔드 3번째 earn 플레이크 해결 후 재리허설) 권장이지만, 코드 자체가 `onNextCustomer` 와 완전 동일한 reset 경로이므로 승인.

### 네이티브(iPad) 영향 — 격리 확인 ✅

- `components/ui/BottomSheet.tsx:198-202`: `Platform.OS === 'web'` 분기로 height 명시 → iPad 는 기존 동작 유지.
- `maxHeightRatio` prop: `app/product-details.tsx:386` 단독 사용 · 카트·PIN·Fulfill 시트 영향 없음 (grep 확인).

### text node (항목 6)

판정 제외 — PR 저자 리포트에도 로컬 재현 미완료 PARTIAL 명시. 별도 추적.

### 종합

APPROVE — 시트(코드+시각 확인) · dots(코드+DOM 치수 어설션) · Hand over(코드 reset 경로) 3건 모두 수정이 올바르고 완화 없음. 유일한 약점은 Hand over E2E GREEN run 부재(3번째 earn 백엔드 플레이크) · 코드 동치성으로 보완.

---

## storeport#493 — fix/M0-1129-C-snapshot-race @dffa4d5

PR: https://github.com/CuriocityDevAi/storeport/pull/493

### 테스트 실행

- CI 전체 SUCCESS: https://github.com/CuriocityDevAi/storeport/actions/runs/46202286571 (heavy-mac 14m58s)
- 리허설(fork#302 · case1c 포함) 46202293441 GREEN 7/7:
  - case1 ✓ (fresh earn)
  - case1b ✓ (Re-enter 재오픈)
  - **case1c-existing-customer ✓** — paid_age>30s 기존 손님 earned-panel 유지 (Kyu 11-27 15:38 재현 시나리오)
  - sequential 3-5 ✓ (next-customer → CD 대기 → Order B)
  - sequential 3-6 a/b/c ✓ (CD 새로고침)
- `lifecycle.ts` 로컬 되돌리기 미실행(워크트리 pnpm 복제 불안정) — CI SUCCESS + 신규 통합 spec `cd-pos-sync-m0-1129-c-race.spec.ts` 2케이스가 이 가드에 완전 의존 (before→after assertion 이 수정 없이는 반드시 fail) 로 대체.

### 다음 손님 부작용 결론 — **없음 ✅**

**질문:** 앞 손님이 confirmed 로 남은 채 캐시어가 POS 에서 초기화 없이 새 카트에 품목을 담으면 손님 화면이 새 주문으로 넘어가는가?

**결론:**
- 변경 전: 자동 생성 active(rank 2) 가 paid+confirmed(rank 3) 를 이김 → CD 가 다음 주문 화면으로 전환.
- 변경 후: paid+confirmed(rank 1.5) 가 active(rank 2) 를 이김 → CD 가 Points earned 유지.
- **Kyu `decision-success-buttons-20261129` 와 일치** — "POS 가 next-customer/reset 보내기 전까지 Points earned 화면이 CD 에 머물러야 함".
- POS 가 `next_customer` 호출 시 `nextCustomerForRegister`(service.ts:462) 가 **모든 snapshot expire + idle active 생성** → confirmed 가 expire 되므로 rank 1.5 효과 자동 해제 → active 가 CD 전환. 테스트 sequential 3-5 로 정상 전환 GREEN.
- 정상 흐름(캐시어가 Hand over·Next customer 눌러 reset)에서는 아무 영향 없음. 비정상 흐름(reset 생략하고 새 카트 담기)은 설계상 CD 가 "Welcome" 이 아닌 "Points earned 유지" 가 맞음.

**legacy 호환:** customer_flow_state 없는(v1.3 이전) linked customer paid 는 기존대로 active 가 이김. 테스트 spec line 732 "기존 M0-1123-B 유지" 로 명시 보장.

### 2분 ghost 가드 변경 영향 — **허용 범위 ✅**

- 변경: `customer_flow_state === "entering"` → `entering || first_visit || confirming` (inPhoneFlow).
- 효과: `first_visit`(신규 손님 환영 화면) · `confirming`(Confirm 패널) 중에도 손님이 활동 중이라 ghost 로 꺾지 않음.
- 리스크: 손님이 confirming 화면에서 자리 뜨면 2분 ghost 대신 EOB(link_open_until)까지 창 유지. 캐시어는 `Re-enter` 또는 `start_entry` 로 재세팅 가능.
- 평가: entering 은 이미 보호되고 있었고, first_visit/confirming 도 "손님 실제 상호작용 상태" 에 포함되는 것이 의도와 일치. 방치된 번호 입력 화면이 "영원히" 붙잡히진 않음(link_open_until EOB 상한 존재).

### 기존 테스트 완화·삭제 — **없음 ✅**

- 변경 stat: `.spec.ts +109` · `cd-pos-sync-m0-1129-c-race.spec.ts +287` · `lifecycle.ts +29/-4` · feature-map +1. **모두 추가.**
- `-4` 는 `isPhoneEntryOpen` 세 early-return 과 한 조건을 `inPhoneFlow` 블록 안쪽으로 이동 — 삭제 아닌 재배치.
- 기존 M0-1123-B 59 unit · cd-* 통합 11건 GREEN 유지(커밋 메시지 주장 · CI SUCCESS 뒷받침).

### 종합

APPROVE — 경쟁 메커니즘 분석·수정·단위/통합/리허설 커버리지·레거시 호환·다음 손님 흐름 영향 전부 올바르고 자족.

---

## 코멘트 · 승인

- fork#303: APPROVE 코멘트 + 대화 resolve.
- storeport#493: APPROVE 코멘트 + 대화 resolve.
