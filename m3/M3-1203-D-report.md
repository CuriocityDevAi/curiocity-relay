# M3-1203-D — CI heavy iMac 우선 라우팅 리뷰

**#535 REQUEST_CHANGES · fork#336 APPROVE · 클라우드 누출 0 ✓ · 필수 체크명 유지 ✗**

## 작업 내용

storeport #535 · agilo-medusa-pos-fork #336 (M1-1203-G heavy iMac 우선 라우팅) PR 리뷰.
GitHub `pull_request_review_write` API 가 자기 PR 리뷰를 금지(`Can not approve/request_changes on your own pull request`)하여 PR 코멘트로 대체 투고.

- storeport #535 코멘트: https://github.com/CuriocityDevAi/storeport/pull/535#issuecomment-7368198983
- fork #336 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/336#issuecomment-7368200486

## 리뷰 결과

### storeport #535 — REQUEST_CHANGES

**🔴 Critical: `main-ci-green` 필수 체크명 불일치**

- ruleset 요구: `heavy-mac-pos` · `heavy-mac-cd`
- PR 생성 체크: `heavy-mac` · `heavy-cloud`
- 원인: M2-1129-M 에서 분리된 `heavy-mac-pos` / `heavy-mac-cd` 두 job 을 단일 `heavy-mac` 으로 재통합. 머지 시 ruleset 체크 영구 소멸 → 이후 모든 PR 머지 차단.
- 수정 필요: job 이름 유지(`heavy-mac-pos`/`heavy-mac-cd`) + `runs-on: fromJSON(...)` 적용, 또는 ruleset 선행 수정.

**나머지 항목 전부 ✅**

| 항목 | 결과 |
|------|------|
| `route-heavy.sh --test` | 9/9 통과 |
| API 실패 → iMac 대기 (클라우드 미사용) | ✅ |
| cloud 5/5 한도 → iMac 대기 | ✅ |
| PARTNER_REPO 합산 | ✅ |
| `fromJSON(runs_on)` 항상 valid JSON | ✅ |
| `heavy-cloud` is_cloud==true 일 때만 실행 | ✅ |
| 권한 최소 (actions:read · pull-requests:write) | ✅ |
| `heavy-steps` Linux/Mac 양대응 | ✅ |

### fork #336 — APPROVE

| 항목 | 결과 |
|------|------|
| `route-fork.sh --test` | 5/5 통과 |
| API 실패 → iMac fork 대기 | ✅ |
| cloud 5/5 한도 → iMac fork 대기 | ✅ |
| PARTNER_REPO 합산 | ✅ |
| `fromJSON(runs_on / runs_on_light)` valid JSON | ✅ |
| `heavy-cloud` is_cloud==true 일 때만 실행 | ✅ |
| 권한 최소 | ✅ |
| `master-protection` 필수 체크명 영향 없음 | ✅ |
| 클라우드 누출 | ✅ 0 |

Non-blocking: `heavy-cloud needs: [route]` 에 `markers-and-forbidden` 누락 → 금지 패턴 PR 에서 quota 낭비 가능. 다음 라운드 권장.

## 클라우드 누출 판정

두 스크립트 모두 API 실패·quota 초과 시 iMac 대기로 안전 폴백. TOCTOU 로 1~2건 초과 가능성은 `ci-cloud-quota-exceeded` 라벨+Kyu 문의 메커니즘으로 처리 (기존 설계). **누출 0 ✓**

## 필수 체크명 유지 판정

- storeport: ✗ 변경됨 (`heavy-mac-pos`/`heavy-mac-cd` → `heavy-mac`) — 머지 막힘 위험
- fork: ✓ 유지 (`master-protection` 은 heavy jobs 미포함)
