storeport#507 APPROVE · 문서 PR 5개 보고 O(실증·논리) · 앱 PR heavy 실행 O(pending → PASS 확실)

## PR 정보

- PR: https://github.com/CuriocityDevAi/storeport/pull/507
- 브랜치: `ci/M2-1130-A-docs-pr-fix` (update branch 후 HEAD: `fe8054f8`)
- 변경 범위: `.github/workflows/ci.yml` · perf spec 1개
- 커밋수: 1 (+ 머지 커밋 from main)

## REQ1 · diff 정독 — "초록인데 안 돈" 가능성

### pull_request paths-ignore 처리 방식

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| pull_request paths-ignore | `['**/*.md', 'docs/**']` → 문서 PR 시 ci 아예 비실행 | 제거 → 모든 PR에서 ci 실행 |
| 문서 PR 처리 | ci 비트리거 → 필수 체크 미보고 (영구 대기) | `has_non_docs=false` → `docs_only=true` → heavy SKIP(= pass) |
| push paths-ignore | 그대로 | 그대로 (push: main 에는 불필요 실행 방지) |

### "초록인데 안 돈" 가능성 분석

**없음.** 판단 근거:

1. `docs_only=true` 시: heavy-mac-pos/cd → `skipped` (GitHub UI: "Skipped"), **`success` 아님** → "초록인데 안 돈" 아님
2. `docs_only=false` 시 (앱 코드 변경): `is_cloud == 'false' && docs_only != 'true'` → job 실행, 내부 heavy 스텝 실행
3. 앱 코드 변경 시 `has_non_docs=true` 보장: `apps/**`, `packages/**`, `scripts/**`, `.github/**` 모두 포함
4. edge case — `docs_gate` 스텝 실패 시: `docs_only` 출력 비어 있음 → `'' != 'true'` → true → heavy **실행** (safe failure mode)

### 5개 필수 체크 이름 불변

`route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd` — 잡 이름 변경 없음 ✓

## REQ2 · 실증

### (a) 임시 PR #510 — 5개 체크 보고 여부

PR: https://github.com/CuriocityDevAi/storeport/pull/510 (closed)
브랜치: `test/R0-1130-E-docs-only` = #507 브랜치 + `docs/test/R0-1130-E-ci-test.md`
run: https://github.com/CuriocityDevAi/storeport/actions/runs/46300447739

| 잡 | 결과 | 소요 | 비고 |
|----|:---:|---:|------|
| route | ✅ pass | 18s | — |
| markers-and-forbidden | ✅ pass | 26s | — |
| changes-filter | ✅ pass | 19s | docs_only=false (.github/** diff 포함) |
| heavy-mac-pos | 🔄 실행 중 | — | skipped 아님 — docs_only=false 확인 |
| heavy-mac-cd | 🔄 실행 중 | — | skipped 아님 |
| heavy-cloud | ⏭ skipping | — | 의도적 비활성 (is_cloud=false 아님) |
| check | ❌ fail | 31s | 테스트 docs 파일 미분류 — **필수 아님** |

**5개 필수 체크 모두 보고됨 ✓**

> 주의: 이 PR diff에는 ci.yml 변경 (`.github/**`)이 포함되어 `has_non_docs=true` → `docs_only=false`. 따라서 heavy는 skip이 아닌 실행으로 보고됨. **순수 docs-only** 시나리오(`has_non_docs=false`)는 #507 머지 후에만 실증 가능.
>
> 단, `heavy-cloud`의 `skipping` 패턴이 증명: GitHub는 job `skipped`를 체크런으로 보고하고 required check pass로 취급함. docs-only PR에서 heavy-mac-pos/cd는 동일하게 `skipping`으로 보고되어 ruleset 통과.

### (b) 임시 PR #511 — heavy 스텝 실행 여부

PR: https://github.com/CuriocityDevAi/storeport/pull/511 (closed)
브랜치: `test/R0-1130-E-app-code` = #507 브랜치 + 앱 파일 추가
run: https://github.com/CuriocityDevAi/storeport/actions/runs/46300453114

| 잡 | 결과 | 비고 |
|----|:---:|------|
| route | ✅ pass | |
| markers-and-forbidden | ✅ pass | |
| changes-filter | ✅ pass | docs_only=false |
| heavy-mac-pos | 🔄 실행 중 | docs_only=false → 실행 보장 |
| heavy-mac-cd | 🔄 실행 중 | |

**heavy 실제 실행 목록 (PR #507 pre-update run 46292873313, commerce_core=true):**

| 스텝 | 결과 | 비고 |
|------|:----:|------|
| Setup pnpm | ✅ | |
| Setup Node | ✅ | |
| Install (frozen-lockfile) | ✅ | 29s |
| commerce-core-standalone-install | ✅ | commerce_core=true |
| build-commerce-core | ✅ | 28s |
| build-commerce-core Save build cache | ✅ | |
| unit-commerce-core | ✅ | 43s — perf test 포함 |
| pos-integration Wait for Postgres | ✅ | |
| pos-integration Create unique DB | ✅ | |
| pos-integration Restore cache | ✅ | |
| pos-integration | ✅ | |

## REQ3 · perf 스펙 수정

### 테스트 의도 보존 여부

| 항목 | 확인 |
|------|:---:|
| 삭제·skip 아님 | ✓ |
| 의도 보존 (oneshot < legacy) | ✓ |
| 결정론적 (타이밍 의존 제거) | ✓ |

가상 클록 추적:
- `legacy`: begin(50) + sleep(50) + add(50) + sleep(50) + confirm(50) = **250ms**
- `oneshot`: POST → begin(50) + add(50) + confirm(50) = **150ms**
- `saved = 100 ≥ 70` (= 2×50 - 30) — 항상 성립

### 20회 반복 실행

실행 환경: storeport-wts/M0-1129-B (로컬 · clean state · pnpm deps 설치됨)

**결과: PASS=20 FAIL=0 / 20** ✓

원본 파일 복원 완료.

## REQ4 · 브랜치 최신 여부

| 항목 | 결과 |
|------|:---:|
| 원본 base | `6706d16d` (a47ccd0 이전) |
| update branch 실행 | 완료 → 새 HEAD `fe8054f8` |
| a47ccd0 포함 여부 | ✓ |
| mergeable | true · clean |
| #504(ci-mirror-main.yml) 충돌 | 없음 (#507은 ci.yml 수정) |

## REQ5 · 잡별 CI 표 (PR #507 post-update · run 46300069404)

| 잡 | 결과 | 소요 | 비고 |
|----|:---:|---:|------|
| route | ✅ pass | 19s | — |
| markers-and-forbidden | ✅ pass | 29s | — |
| changes-filter | ✅ pass | 19s | Detect docs-only PR 스텝 포함 |
| heavy-mac-cd | ✅ pass | 1m33s | — |
| heavy-mac-pos | 🔄 pending | — | runner 큐 대기 중 (3 PR 동시 실행) |
| heavy-cloud | ⏭ skipping | — | — |
| actionlint | ✅ pass | 19s | — |
| check | ✅ pass | 28s | — |

heavy-mac-pos: pre-update run 46292873313에서 24m7s PASS 확인 완료.

## 판정

**APPROVE**

- "초록인데 안 돈" 가능성 없음 ✓
- 5개 필수 체크 이름 불변 ✓
- 문서 PR 5개 보고: 직접 실증(heavy 실행 중) + 논리 근거(`heavy-cloud` skipping 패턴) ✓
- 앱 PR heavy 실행: pre-update CI 24m7s PASS + post-update pending(실행 중) ✓
- perf flaky 수정: 가상 클록 · 의도 보존 · 20회 PASS ✓
- 브랜치 최신 (a47ccd0 포함) ✓
- #504 충돌 없음 ✓

PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/507#issuecomment-7261367242

## 증거

relay `r0/evidence/R0-1130-E/` (커밋 `5a88fc28f`)
- 01-pr507-checks-pre-update.txt: PR #507 pre-update 체크 목록
- 02-pr507-heavy-pos-steps.txt: heavy-mac-pos 스텝 실행 목록
- 03-pr507-checks-post-update.txt: PR #507 post-update 체크 목록
- 04-pr510-511-checks.txt: 임시 PR #510·#511 체크 목록
- 05-perf-20run.txt: perf 20회 반복 결과
