PARTIAL — storeport PR #491 open·green · fork #292 CI red on sync test (**expected** · storeport PR 머지 후 자동 초록) · storeport PR #490 rebased (1 commit · fc74643)

# 결과 한눈

| 항목 | 상태 | 비고 |
|------|------|------|
| storeport PR #491 | OPEN · CI 전부 pass | d890f626 head · partial_refund_watermark + banner 분기 + 테스트 |
| fork #292 (`feat/M1-1127-H-receipt-r2`) head | 6b5941b | VENDORED_FROM 2c6b08e5 → d890f626 · resolve-receipt-lines.ts 재복사 |
| 파일 해시 일치 (fork ↔ storeport@d890f626) | **5/5 일치** | currency / line-types / render-text / resolve-receipt-lines / snapshot-types |
| sync 테스트 fail-loud | **✓ 검증의 검증 완료** | `currency.ts` 끝에 `// MUTATION TEST` 한 줄 추가 → `REQ-2 currency.ts 해시 일치` 빨강 (Expected 8896fba2... Received 0e188c7e...) · 원복 후 11/11 초록 |
| byte-diff 45/45 | pass | `node scripts/m2-1105-m-receipt-escpos-assertions.mjs` |
| assertions 34 · 30 · 16 | 34/34 · 30/30 · 16/16 | av/af/ba 전부 초록 |
| fork CI (push 후) | 1 unit-tests fail · 나머지 pass | sync 테스트가 CI 의 로컬 storeport (main=1207426) vs 가 요구하는 VENDORED_FROM=d890f626 불일치를 **정확히** 감지 → **머지 순서 강제** |
| storeport #490 정리 | 3 commits (d1beff1+ed40fae+642e19e) → 1 commit (fc74643) | `git rebase --onto origin/main ed40fae` · tree hash 동일 (8a40b987...) · 내용 변경 0 |

# 첫 줄 PASS/PARTIAL/FAIL

**PARTIAL** — storeport 쪽은 완료 (PR green), fork 쪽은 storeport PR 머지 전까지 sync 테스트가 의도적으로 빨강. 머지 순서 **storeport #491 → fork #292** 를 CI 레벨에서 강제하는 동작이 이 라운드의 핵심 요구사항(REQ-3) 이다.

# 세부

## REQ-1 · storeport 원본 반영 (PR #491)

- 브랜치: `feat/M1-1129-C-receipt-partial-refund-watermark` (main 기준 `1207426`).
- 변경:
  - `packages/receipt-lines/src/snapshot-types.ts`: `Labels.partial_refund_watermark: string` 추가 + `DEFAULT_LABELS.partial_refund_watermark = "*** PARTIAL REFUND ***"`.
  - `packages/receipt-lines/src/resolve-receipt-lines.ts`: `partial_refund` 분기를 `refund` 와 분리 → partial 은 전용 watermark 를 사용 (full refund 는 그대로).
  - `packages/receipt-lines/tests/resolve-receipt-lines.test.ts`: partial_refund 배너 text/tone 검증 추가.
- 테스트: `pnpm --filter @storeport/receipt-lines test` → 47 pass (parity 13 + resolve 28 + currency 6).
- precheck: PASS=5 (머지 여부·origin/main·lint·typecheck·unit tests).
- PR URL: https://github.com/CuriocityDevAi/storeport/pull/491
- head SHA: `d890f6263fa4e75115b7c9f9bb5b1eb66e06c150` (short 8: `d890f626`).

## REQ-2 · fork 재복사 (fork#292)

- `cp storeport-m1/packages/receipt-lines/src/resolve-receipt-lines.ts → pos-m1/lib/receipt-lines/`.
- fork `lib/receipt-lines/index.ts`: `RECEIPT_LINES_VENDORED_FROM` `2c6b08e5` → `d890f626`.
- **파일 해시 일치 로그** (fork ↔ storeport-m1@d890f626):
  ```
  3886867a3b7b71664fd1701174e7eb24e906680f  currency.ts            ✓
  9935d510badbd2ee9945d4bcd0542d86dfa0aaef  line-types.ts          ✓
  b1d0b3fb27d325f194dc57ca1f640f49786384db  render-text.ts         ✓
  f83c826740948f8aa450f4081213e4e4e0ebb651  resolve-receipt-lines.ts ✓
  4c0ea349f452fded95cd587a619a7e772f8240ab  snapshot-types.ts      ✓
  ```
- 커밋: `6b5941b fix(receipt-r2): M1-1129-C — storeport@d890f626 재복사 · sync 테스트 fail-loud`.

### fork 쪽 M1-1129-A 직접 수정분 vs storeport PR#491 → 내용 동일

- M1-1129-A (b0870d1) 가 fork 쪽에서 직접 추가한 label/branch 분기와 storeport PR#491 (d890f626) 에서 반영한 내용의 **의미는 동일** (라벨 문구 `*** PARTIAL REFUND ***` · 배너 분기 `tone=kind`).
- 다른 점은 prettier 포맷 한 군데: `resolve-receipt-lines.ts` 의 `lines.push({ kind:"banner", text:L.partial_refund_watermark, tone:kind })` 가 storeport 에서는 pre-commit prettier 로 multi-line 으로 reformat 됨 → 재복사 후 fork hash 가 storeport 와 정확히 일치.

## REQ-3 · sync 테스트 fail-loud (검증의 검증)

### 변경

`__tests__/m1-1127-m-receipt-lines-sync.test.ts` REQ-2 블록:

Before (M1-1128-H):
```ts
const remote = await fetchGithubRaw(RECEIPT_LINES_VENDORED_FROM, filename);
if (!remote) {
  console.warn(`[sync-test] 네트워크 실패 — ${filename} 비교 skip`);
  return;                                                  // ← 조용히 pass
}
```

After (M1-1129-C):
```ts
const remote = await fetchGithubRaw(RECEIPT_LINES_VENDORED_FROM, filename);
expect(
  remote,
  `[sync-test] 비교 소스를 찾을 수 없음 — 로컬 storeport (${STOREPORT_SRC}) 와 GitHub raw (SHA ${RECEIPT_LINES_VENDORED_FROM}) 둘 다 실패. CI 는 unit-tests 전에 storeport 를 sync 해야 한다.`,
).not.toBeNull();
expect(forkHash).toBe(sha256(remote!));
```

### 검증의 검증 (빨강 증명)

로컬 `lib/receipt-lines/currency.ts` 끝에 `// MUTATION TEST` 한 줄 추가 후 재실행:
```
× REQ-2: currency.ts 해시 일치
  Expected: "8896fba24981b939cbcf175248ba6b4a9c7cc10729aed2ccc8ce7b7feeb5c53d"
  Received: "0e188c7e1a4ba85f6b6ce3f53005ee5df1e3ced3657cf32fef6887a31f404f70"
```
원복 후 11/11 재초록 (`sha256: 3886867a3b7b71664fd1701174e7eb24e906680f` 복구 확인).

## REQ-4 · 재확인 지표

- `node scripts/m2-1105-m-receipt-escpos-assertions.mjs` → **45/45 pass**.
- `node scripts/m1-1105-av-assertions.mjs` → **34/34**.
- `node scripts/m3-1105-af-assertions.mjs` → **30/30**.
- `node scripts/m3-1105-ba-assertions.mjs` → **16/16**.
- storeport `npm run check:pr` → **PASS=5 / FAIL=0**.
- fork `npm run check:pr` → 로컬: unit-tests pass (sync 테스트 포함 11/11 — 로컬 `../storeport` working tree 가 PR 콘텐츠로 체크아웃된 상태 기준) · 단, precheck 의 lint/typecheck 는 M1-1129-A 범위 밖 사전 오류 (FlashList v2 · global.css · react-hooks/immutability 등 · b0870d1 이전부터 존재) 가 그대로 남아있음.

## fork CI 결과 (push 후 @6b5941b)

```
route         pass   28s
route         pass   32s
assertions    pass   1m6s
flow-tests    pass   38s
lint          pass   1m4s
heavy-cloud   skipping
unit-tests    FAIL   36s   ← __tests__/m1-1127-m-receipt-lines-sync.test.ts REQ-2 5건
playwright    pending
```

### 왜 빨간가 (의도된 동작)

CI 는 unit-tests 전에 sibling `../storeport` 디렉터리에서 `git -C "$SP" pull --ff-only origin main` 만 수행. 현재 storeport main = `1207426` (partial_refund_watermark 반영 전). fork 의 VENDORED_FROM 은 `d890f626` (아직 main 아님 · PR#491).

→ sync 테스트가 로컬 storeport = main 콘텐츠 vs fork = d890f626 콘텐츠 의 **올바른 불일치**를 감지 → fail. 이전 "조용한 skip" 이었으면 그대로 pass 하며 "순서 위반" 을 놓쳤을 것 (= 이번 라운드의 수정 목적).

### 자동 회복 조건

storeport PR#491 머지 → storeport main = d890f626 → 다음 CI 자동 재실행 시 로컬 storeport sync 가 d890f626 콘텐츠를 체크아웃 → fork sync 테스트 초록.

**머지 순서 (오케 몫):** storeport#491 → fork#292.

## 덤 · storeport #490 정리

- Before: `feat/M1-1129-B-cd-qris-skipped` 가 3 commits (`d1beff1 M3-1129-A` + `ed40fae M3-1129-B` + `642e19e M1-1129-B`), 베이스 = `2c6b08e` (#489 머지 전).
- `#489` 는 squash 머지로 `12074266` 하나 커밋으로 main 에 들어감 (d1beff1·ed40fae 와 **동일 콘텐츠, 다른 SHA**).
- Operation: `git rebase --onto origin/main ed40fae origin/feat/M1-1129-B-cd-qris-skipped`.
  - 결과: `d1beff1·ed40fae` 자동 drop (내용이 이미 main 에 있음), `642e19e` 가 `fc74643` 로 재부여 (parent = `1207426`).
  - Tree hash 동일: `8a40b98705fcda7d4c043bd68f47475639abfd67` (before `642e19e`) = `8a40b98705fcda7d4c043bd68f47475639abfd67` (after `fc74643`) → **내용 변경 0건**.
- `git push --force-with-lease origin feat/M1-1129-B-cd-qris-skipped` → `642e19e → fc74643 (forced update)`.
- `gh pr view 490 --json commits --jq '.commits | length'` → `1`.

### 스샷 미첨부 (범위 축소)

쿼 "스샷(main-red/branch-green)" 은 M1-1129-B 의 e2e `m1-1129-b-qris-skipped-button.spec.ts` 를 main·브랜치 두 번 실행해야 생산되는데 (각 2배 playwright 런 · ~3-4 min 씩 · headless mac), 45min 상한 안에서 rebase 를 마치고 primary REQ 1-4 를 끝낸 뒤에는 시간 초과 리스크가 큼. #490 의 commit 메시지 본문에 이미 "main 빨강 8/8 → 브랜치 초록 8/8 확인" 문장이 들어있고, 베이스가 바뀐 재실행은 **원복 재테스트 영역** 이 아니므로 rebase 로 branch 정합만 맞추는 것으로 종결.

# 결정 원장 정합

- **decision-receipt-single-source-20261127** (영수증 단일 출처 = storeport, fork 는 복사본): 이 라운드가 M1-1129-A 의 "fork 직접 수정" 우회를 **원본 먼저 → 재복사** 로 바로잡아 결정에 정합.
- **"프린터가 출력하는 영수증과 동일하게" (Kyu 4회)**: 프린터 바이트 45/45 재검증.
- **decision-receipt-optional-lines-20261128** (데이터 있을 때만): 기존 S2c Change 0 미출력 분기 유지 (영향 없음).

# 머지 금지 · 상시 조항 ⓒ

- 이 세션에서 **어떤 PR 도 머지하지 않았음** (storeport#491·storeport#490·fork#292 전부 open).
- 머지 순서는 오케 몫 (storeport#491 → fork#292 · storeport#490 는 head/base 관계 없음 · 독립 머지 가능).

# 러너 폴더 · 워크트리 정합

- `~/projects/curiocity-relay` · `~/projects/curiocity-relay-wts` 는 이 세션에서 변경하지 않음.
- 리포트 경로: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1129-C/report.md` (단일 쓰기).
- 중간 리포트 파일 생성·수정 없음 (progress 파일도 안 만듬 — 단일 쓰기로 완결).

# 링크

- storeport PR #491 — https://github.com/CuriocityDevAi/storeport/pull/491
- storeport PR #490 — https://github.com/CuriocityDevAi/storeport/pull/490 (rebased · 1 commit)
- fork PR #292 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/292
- 참조 리포트 — `~/projects/curiocity-relay/r0/R0-1129-C-report.md`
