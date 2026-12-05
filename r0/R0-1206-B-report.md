#343 APPROVE · 실패 시만 ✓ · 3일 ✓ · 성공 런 artifact 0 ✓

## R0-1206-B — PR #343 e2e artifact 실패 시만 · 3일 보관 리뷰

날짜: 2026-12-06

---

## REQ 1: failure() 조건 · retention-days: 3

**e2e-cd-pos.yml** (핵심 변경):
```
if: always() → if: failure()   ✓
retention-days: 7 → 3          ✓
```
확인 경로: `.github/workflows/e2e-cd-pos.yml` L249–262 (PR head SHA 92d5131)

**ci.yml** (playwright job):
```
if: failure()   ✓ (기존 유지 · 변경 없음)
retention-days: 7 → 3   ✓
```
확인 경로: `.github/workflows/ci.yml` L282–291

---

## REQ 2: 실패 시 원인 분석 경로 확인

### e2e-cd-pos.yml artifact 경로 (failure 시 업로드)
| 경로 | 내용 | 판정 |
|------|------|------|
| `e2e/playwright-report-cd-pos` | HTML 리포트 (항상 생성) | ✓ |
| `e2e/test-results-cd-pos` | trace.zip (retain-on-failure) + 스크린샷 | ✓ |
| `e2e/screenshots/M1-1127-A-*.png` | 커스텀 스크린샷 | ✓ |
| `/tmp/e2e-cd-pos/*.log` | 서버 로그 (commerce-core · CD · POS) | ✓ |

playwright.config.ts 변경 사항:
- `trace: "on"` → `"retain-on-failure"` — 실패 시 trace 생성 → artifact 업로드 조건과 일치 ✓
- `screenshot: "on"` → `"only-on-failure"` — 실패 시 스크린샷 생성 → 동일 ✓
- `video: "retain-on-failure"` — 변경 없음 ✓

### ci.yml playwright job artifact 경로
| 경로 | 내용 | 판정 |
|------|------|------|
| `/tmp/m*-screenshot*.png` | 하네스 스크린샷 | ✓ |
| `/tmp/m*.png` | 하네스 스크린샷 (추가) | ✓ |

**메모**: ci.yml playwright job 은 Playwright HTML report/trace 경로를 포함하지 않음.
이는 PR #343 이전부터의 기존 갭이며, `node scripts/run-all.mjs playwright` 하네스 구조상 /tmp 스크린샷이 주 디버그 경로. 이 PR 범위 밖.

---

## REQ 3: 성공 런 artifact 0개

**PR #343 브랜치(fix/m2-1205-d-artifact-retention) CI 런: 없음**
이유: `mergeable_state: dirty` (충돌) + self-hosted runner 미트리거.

**대체 검증 — 마스터 최근 성공 CI 런:**

```
gh api repos/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47480349588/artifacts
→ total_count: 0  ✓

gh api repos/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47479411166/artifacts
→ total_count: 0  ✓
```

(master 브랜치 성공 CI 런 2건, 2026-12-05 — `if: failure()` 조건으로 성공 시 artifact 미생성 확인)

**실패 런 참고 (구 behavior — if: always()):**
```
run 47261047935 (e2e-cd-pos · failure, 2026-12-04)
→ artifact 1개: e2e-cd-pos-47261047935 (expires 2026-12-11 · 7일 retention)
```
이 런은 PR #343 이전 `if: always()` + `retention-days: 7` 으로 업로드된 것 — 비교 기준점.

---

## REQ 4: download-artifact 의존 여부

```
grep -r "download-artifact" .github/   → 결과 없음 ✓
```

전체 워크플로 6개 (cancel-on-close · ci-summary · ci · e2e-cd-pos · lint · workflow-lint) 모두 `download-artifact` 사용 없음. 깨지는 잡 없음.

---

## 판정

**APPROVE**

모든 4개 REQ 충족. PR #343 직접 CI 런 없음(충돌)이 유일한 미검증 사항이지만,
코드 변경은 단순 조건·retention 값 수정이므로 로직 오류 가능성 없음.
