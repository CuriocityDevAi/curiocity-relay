storeport#500 APPROVE · 스텝 누락 없음

## PR 정보

- PR: https://github.com/CuriocityDevAi/storeport/pull/500
- 브랜치: `feat/M2-1129-M-ci-red-cleanup`
- 커밋: `51d4b3e`
- 변경 범위: `.github/**` 전용 (apps 미변경)

## REQ1 · 잡별 CI 표 (run 46282388714)

| 잡 | 결과 | 소요 | 비고 |
|----|:----:|-----:|------|
| markers-and-forbidden | ✅ | 24s | — |
| changes-filter | ✅ | 18s | — |
| route | ✅ | 16s | — |
| heavy-mac-pos | ✅ | 3m8s | scope=pos · MBP-M1 |
| heavy-mac-cd | ✅ | 1m38s | scope=display · IMAC-M1 |
| heavy-cloud | ⏭ skip | — | is_cloud=false 의도적 비활성 |
| actionlint | ✅ | 19s | — |
| check (feature-map-check) | ✅ | 25s | — |

### heavy-mac-pos (scope=pos, 3m8s) — 실행/건너뜀

| 스텝 | 결과 | 건너뜀 이유 |
|------|:----:|------------|
| Setup pnpm/Node/Install | ✅ | — |
| cc-standalone | ⏭ | commerce_core=false (.github/**만 변경) |
| build-commerce-core | ✅ | scope!=display → 무조건 실행 |
| unit-commerce-core | ✅ | scope!=display → 무조건 실행 |
| pos-integration 계열 | ⏭ | commerce_core=false |
| spec-guard-cd / cd 계열 | ⏭ | scope=pos |
| Check step results | ✅ | — |

### heavy-mac-cd (scope=display, 1m38s) — 실행/건너뜀

| 스텝 | 결과 | 건너뜀 이유 |
|------|:----:|------------|
| Setup pnpm/Node/Install | ✅ | — |
| pos 스텝 전체 | ⏭ | scope=display |
| CD 스텝 전체 | ⏭ | customer_display=false (.github/**만 변경) |
| Check step results | ✅ | — |

### 스텝 커버리지 대조 (pos ∪ cd vs 옛 heavy-mac, run 46282731509 · 15m28s)

| 스텝 | 옛 heavy-mac | pos | cd | 커버 |
|------|:---:|:---:|:---:|:----:|
| cc-standalone | ✅ | ✅ | ✗ | ✓ |
| build-cc | ✅ | ✅ | ✗ | ✓ |
| unit-cc | ✅ | ✅ | ✗ | ✓ |
| pos-integration | ✅ | ✅ | ✗ | ✓ |
| spec-guard-cd | ✅ | ✗ | ✅ | ✓ |
| cd-typecheck | ✅ | ✗ | ✅ | ✓ |
| cd-unit | ✅ | ✗ | ✅ | ✓ |
| cd-build | ✅ | ✗ | ✅ | ✓ |
| cd-e2e | ✅ | ✗ | ✅ | ✓ |
| e2e-loyalty | ✗ (loyalty=false) | ✗ | ✅ (동일 조건) | ✓ |
| wrangler-check | ✗ (care=false) | ✗ | ✅ (동일 조건) | ✓ |

**pos ∪ cd = 옛 heavy-mac 100% 커버. 누락 스텝 0.**

## REQ2 · draft PR #502 CI (PR #500 브랜치 기반 앱변경)

- PR: https://github.com/CuriocityDevAi/storeport/pull/502 (closed)
- 브랜치: `draft/R0-1129-AB-app-test`
- 변경: `apps/customer-display/src/lib/api-base.ts` +1줄, `apps/commerce-core/src/api/middlewares.ts` +1줄
- changes-filter: commerce_core=true, customer_display=true
- run: 46286049216

| 잡 | 1차 | 재실행 |
|----|:---:|:------:|
| heavy-mac-pos | ❌ flaky | ✅ 3m24s |
| heavy-mac-cd | ✅ 1m40s | — |

**flaky 분류 · 증명**
- 실패 테스트: `src/api/admin/pos/draft-orders/[id]/items/__tests__/route.perf.unit.spec.ts:155`
- 실패 내용: `expect(1).toBeGreaterThanOrEqual(70)` — 타이밍 측정값 1ms (기대치 70ms)
- PR #500 무관: `.github/**` 만 변경, 앱 코드 미수정
- 선행 통과: main run 46274057033 PASS, run 46282731509 PASS
- 재실행 job 141421036791 → **PASS 3m24s** ← 초록 증명

**draft 주의**: is_draft=true → pos-integration·CD e2e 설계상 스킵. 비 draft 전스텝 실행은 main run 46282731509(15m28s)로 선행 검증.

`fork e2e-cd-pos 트리거` PR #502에서 **PASS 14s** → rehearsal-dispatch `--fail-with-body` 수정 (REQ1 rehearsal-dispatch 검증) 완료.

PR #501(main 기반)은 old heavy-mac으로 돌았고 2m51s PASS. 목적 달성 후 닫음.

## REQ3 · 포트/DB/작업 폴더 충돌 없음

- **포트**: `.github/workflows/ci.yml` heavy-mac-pos=`5173+(RUN_ID%1000)`, heavy-mac-cd=`5174+(RUN_ID%1000)` → 베이스 1 차이, 충돌 없음
- **DB**: `storeport_ci_<run_id>` 는 `scope != 'display'` 조건(heavy-mac-pos 에서만). heavy-mac-cd 는 DB 단계 전체 스킵
- **빌드 캐시** `/tmp/cc-dist-<run_id>`: heavy-mac-pos 쓰고 `if: always() && scope != 'display'` 로 정리. heavy-mac-cd 는 scope=display 로 캐시 단계 스킵
- **작업 폴더**: PR #500 CI에서 pos=MBP-M1(workspace `~kyu.lee/actions-runner/_work/storeport/storeport`), cd=IMAC-M1(workspace `~KyuLee/actions-runner-ci-box-sp-heavy/_work/...`) 별도 머신. 단일 머신 시 runner 잡별 독립 workspace 경로 할당

**충돌 없음 ✓**

## REQ4 · `check` 잡 실행 조건

`feature-map-check.yml` → 잡명 `check`.  
`pull_request` event (opened/synchronize/reopened/ready_for_review) · main target · `.md`/`docs/**` 외 변경 시만 실행.  
push to main · docs-only PR 에선 미실행 → **항상 도는 잡이 아님**.  
ruleset 등록 시 docs-only PR 머지 블록 가능 → Kyu 가 "not applicable 허용" 옵션 확인 필요.

## 판정

**APPROVE · 이 PR 이 건드린 영역(`.github/**`)의 실패 0건. flaky 1건 재실행 초록 증명. 스텝 커버리지 100%.**

PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/500 (COMMENT 제출, 같은 계정 approve API 불가)

## 증거

relay `r0/evidence/R0-1129-AB/` 커밋 `a4299bb31` (branch `r0/evidence/R0-1129-AB`)
- 01-pr500-checks.txt: PR #500 gh pr checks 출력
- 02-pr500-heavy-mac-pos-steps.txt: heavy-mac-pos 스텝 결과
- 03-pr500-heavy-mac-cd-steps.txt: heavy-mac-cd 스텝 결과
- 04-main-heavy-mac-steps.txt: main heavy-mac 비교 기준
- 05-pr502-draft-checks.txt: draft PR #502 CI + flaky 증명
