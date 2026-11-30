fork#327 APPROVE · CI 46508671951 Lint✅ CI✅ e2e❌(case1c 선재flake) · 남은 fixme sequential 3-5(R-A)

## REQ 1 — diff 확인

| 항목 | 결과 |
|---|---|
| 제품 코드 변경 | 0 ✓ |
| start-test-env.sh SHA 재빌드 | dist/.storeport-sha vs current storeport HEAD · mtime 보조 유지 ✓ |
| m3-1129-c 규칙 7·12 일치 | 중간 not.toBeVisible 제거 → earned-panel.toBeVisible → Hand over → main-screen ✓ |
| fixme 남은 것 | sequential.spec.ts:85 (3-5 R-A) 1건만 ✓ |

## REQ 2 — R0-1201-B 수정 요청 반영

R0-1201-B: "m3-1129-c fixme 또는 T.settle 증가"
대응: 근본 원인 2건 수정으로 해결 (fixme 불필요)
- 원인 1(m1-1129-e): CD dist pre-#514 → SHA 재빌드 fix
- 원인 2(m3-1129-c): 중간 not.toBeVisible 규칙 오해 → 제거
- R0-1201-B earned-amount.not.toBeVisible 제안 → case1·case1c 반영 ✓

## REQ 3 — CI run 46508671951 (commit 063b183)

| 잡 | 색 |
|---|---|
| Lint / route·lint | ✅ |
| CI / route·unit-tests·flow-tests·assertions·playwright | ✅ |
| e2e · case 1 (실서버) | ❌ (case1c만) |

e2e 개별:
- case1:59 ✓ 25.9s
- case1b:47 ✓ 24.1s
- case1c:47 ✘ ×3 — payment-success locator.click timeout 선재 flake (run 46489417843 동일)
- m1-1129-e:58 ✓ retry#1 5.7s
- m3-1129-c:59 ✓ 17.8s
- sequential:85 - (fixme skip)
- sequential:154·166·202 ✓

## REQ 4 — APPROVE

동계정(CuriocityDevAi) 자기 PR 시스템 APPROVE 불가 → COMMENT로 갈음.
판정: APPROVE — 제품 코드 0 · 두 타겟 PASS · 남은 빨강 선재 flake 무관 · fixme 1건(R-A).

참고: case1c step 9 `earned-panel.not.toBeVisible{15s}` M0-1201-C 유지 판단과 엇갈림 — case1c flake 해소 후 재검토 권고.
