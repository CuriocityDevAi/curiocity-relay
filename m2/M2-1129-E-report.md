# M2-1129-E — PASS · fork#305 (unit-tests Sync storeport 조건부 clone/fetch)

**PASS · PR 305 · CI 7/7 초록**

## PR

- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/305
- 브랜치: `ci/M2-1129-E-sync-storeport` (base: `master`, 커밋 `fcb225e`)
- 수정 범위: `.github/workflows/ci.yml` 의 `unit-tests → Sync storeport` 1단계 (24+/1-)

## 변경 요지

이전:

```bash
SP="$(dirname "$GITHUB_WORKSPACE")/storeport"
if [ -d "$SP/.git" ]; then git -C "$SP" pull --ff-only origin main || true; fi
```

이후: `[ -d "$SP/.git" ]` 아니면 `git clone --depth=1 --branch main`, 맞으면 `git fetch --depth=1 origin main`, 공통으로 `git checkout --detach origin/main`. 끝에 `remote set-url` 로 평문 URL 복원 (토큰 리크 방지). `set -eu` + `|| true` 제거 → 조용한 skip 금지.

인증: `secrets.FORK_DISPATCH_TOKEN` 있으면 `x-access-token:...` HTTPS, 없으면 평문 HTTPS (러너 credential helper 가 처리). **새 시크릿 없음**.

## CI 검증 (run 46203551143)

7개 체크 전부 초록:

| job | 결과 | 시간 |
|---|---|---|
| actionlint | pass | 28s |
| route | pass | 19s |
| lint | pass | 46s |
| unit-tests | **pass** | 37s |
| flow-tests | pass | — |
| assertions | pass | — |
| playwright | pass | — |

### unit-tests 잡 로그 핵심 (job 141161165921)

```
Sync storeport (cross-repo unit tests)
  env: FORK_DISPATCH_TOKEN: ***        ← 시크릿 마스킹
  Cloning into '/Users/KyuLee/actions-runner-ci-box-fork-light/_work/agilo-medusa-pos-fork/storeport'...
  HEAD is now at 74324d2 fix(commerce-core): 결제 완료 주문 Ask again "Order not paid yet" 수정 (M0-1129-B) (#492)
  storeport HEAD: 74324d2 fix(commerce-core): 결제 완료 주문 Ask again "Order not paid yet" 수정 (M0-1129-B) (#492)

Run vitest (all — __tests__/ · tests/)
  Test Files  97 passed (97)
       Tests  1248 passed | 6 expected fail | 3 todo (1257)
```

- **clone 성공** · `storeport HEAD:` 라인이 **74324d2** (현재 storeport main) 로 출력됨 → Sync 단계가 실제로 돌았음을 증명.
- 러너 라벨 `curiocity-mac-fork-light` 로 돌음 (M2-1126-S zero-cloud 정책 유지).
- `FORK_DISPATCH_TOKEN` 이 실제로 설정돼 있어 토큰 경로로 실행됨 (`***` 마스킹 표시).

### master 에 sync 테스트 없음 (예상 동작)

이 PR 은 `master` 기준이라 `__tests__/m1-1127-m-receipt-lines-sync.test.ts` 가 **없음** (해당 테스트는 fork#292 의 receipt-r2 브랜치에만 존재). 따라서 이 PR 의 unit-tests 는 sync 테스트를 실행하지 않고 1248 테스트가 전부 초록. Sync 단계의 **동작 검증**은 위 clone/HEAD 로그로 충분.

### 머지 후 다음 단계 (fork#292)

1. 이 PR(#305) 머지 → `master` 에 Sync 패치 안착.
2. **fork#292 브랜치에 master 를 반영** (rebase or merge) → 새 Sync 단계가 #292 CI 에 포함.
3. #292 재실행 → `m1-1127-m-receipt-lines-sync.test.ts` 가 로컬 storeport 와 실제 sha256 비교를 수행.
   - R0-1129-G 바이트 5/5 일치 측정 결과대로면 **PASS**.
   - 어떤 이유로 내용이 틀어졌다면 **정확히 내용 불일치로 빨강** (= Sync 가 조용한 skip 이 아니라 **진짜 비교를 돌렸다는 증거**).

## 범위 외 (리포트만)

### Node 부수 오류 — `Map.groupBy is not a function`

R0-1129-G 이 #292 fail 로그에서 포착한 `TypeError: Map.groupBy is not a function` 은 **vitest 가 실패 요약을 렌더할 때** 발생. 이 PR 의 러너에서도 node 버전 동일 (`node: v20.20.2` · 로그 확인):

```
npm warn EBADENGINE   current: { node: 'v20.20.2', npm: '10.8.2' }
```

`Map.groupBy` 는 Node 21.0+ 부터 가용 (TC39 2024 proposal). 러너가 **Node 20** 이라 fail 경로에서만 reporter 가 터짐 — 이 PR 은 전부 pass 라 미노출. **본질은 Node 업그레이드 또는 vitest reporter 다운그레이드**이나 R0-1129-G 의 테스트 실패 원인 **아님** · 이 티켓 **범위 밖** (수정 안 함).

### 부수 메시지

- `failed to store: -25308` (macOS Keychain 에 토큰 저장 실패 — unprivileged runner context). **무해** · fetch 는 성공.

## 보존 요소 (queue 요구)

- 다른 잡 (route · lint · heavy-cloud · assertions · flow-tests · playwright): 변경 없음, 전부 pass.
- 러너 라벨 (`curiocity-mac-fork-light`): 변경 없음.
- 맥북 러너 기존 동작: fetch 분기가 기존 pull 동작을 사실상 포함 (+ detach + 토큰 리크 방지).
- 시크릿 값 노출: `set -x` 미사용 · GitHub secrets 자동 마스킹 (`FORK_DISPATCH_TOKEN: ***`) · 토큰 포함 URL 은 fetch 직후 평문으로 복원.

## 안내

- **머지 금지** (queue 상시 조항 ⓒ).
- 이 PR(#305) 머지 → **fork#292 는 master 를 브랜치에 반영 후 재실행** 필요.
- 커밋 메시지 · PR body 에 `processes: [ci.unit-tests]` 포함.
