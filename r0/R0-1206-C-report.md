test-portal #145 REQUEST_CHANGES · 1파일만 ✗ · 충돌 없음 ✓ · 실패 시만 ✓ · 3일 ✓

## REQ 1 — 변경 파일 범위 ✗ → REQUEST_CHANGES

```
gh pr view 145 --repo CuriocityDevAi/test-portal --json files
```

변경 파일 10개 (목표: 1개):
- `.github/workflows/production-playwright.yml` ✅ 목적 파일
- `docs/contract/index-json.md` ❌ K1-0918-G 무관
- `docs/spec/k0.md` ❌
- `docs/state/k0.md` ❌
- `docs/tracking/k0.md` ❌
- `e2e/portal-contract-k1-0918-g.spec.ts` ❌
- `e2e/portal-production-k0-0918-f.spec.ts` ❌
- `src/lib/ui/derived.ts` ❌ K0-0918-F 무관
- `src/lib/ui/flow-data.ts` ❌
- `src/routes/+page.svelte` ❌

9월 작업(K1-0918-G c929221, K0-0918-F 228116200) 커밋이 M2-1206-A(d10d12b)와 묶임.
mergeable: MERGEABLE (충돌 없음 ✓).

## REQ 2 — workflow 내용 ✓

```
gh api repos/CuriocityDevAi/test-portal/contents/.github/workflows/production-playwright.yml?ref=fix/m2-1206-a-artifact-retention
```

- `if: failure()` ✓ (변경 전: `if: always()`)
- `retention-days: 3` ✓ (신규 추가)
- 경로 유지: `e2e/screenshots/h-*.png` · `/tmp/playwright.log` · `test-results/` ✓

## REQ 3 — download-artifact 참조 ✓

```
gh api repos/.../contents/.github/workflows/<각 파일> | grep download-artifact
```

4개 workflow (feature-map-check.yml, k1-auto-selfcheck-merge.yml, kyu-gate-auto-merge.yml, regression.yml) 전부 `download-artifact` 없음 ✓.

## REQ 4 — CI 런 결론 · artifact 수

```
gh api repos/CuriocityDevAi/test-portal/actions/runs?head_sha=d10d12bac1b195d910cfdfb9acc84501af26b460
gh api repos/CuriocityDevAi/test-portal/actions/runs/47581298610/jobs
gh api repos/CuriocityDevAi/test-portal/actions/runs/47581298610/artifacts
```

- production-playwright run(47581298610): **failure** (3m59s)
- 실패 원인: "Post PR comment on completion" 단계 failure
- artifact 업로드 단계: **skipped** — playwright 단계 `continue-on-error: true` + bash pipe(`tee`) 로 종료코드 차단 → `failure()` 미충족
- 성공 런 artifact 수: 0 (해당 헤드 커밋 기준)

참고: `continue-on-error: true` + tee 파이프 조합으로 playwright 테스트 실패 시에도 `failure()` 미충족 → artifact 미업로드 가능. 이전부터의 설계이며 이 PR 범위 외.

## PR 코멘트

https://github.com/CuriocityDevAi/test-portal/pull/145#issuecomment-7447581583

자기 PR → REQUEST_CHANGES API 불가 → 코멘트 대체.
조치: CI 수정 커밋(d10d12b)만 담은 PR로 분리 후 재제출.
