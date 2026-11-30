미러 잡 취소 2 (46444624903·46444624903) · #517 되돌림 PR storeport#518 · 아이맥 잡 내 동기화 PR fork#331 · e2e 건1 초록 건2 CI-WAIT 건3 초록

## 수행 내역

### 건 1 — queued 런 취소 + storeport#517 되돌림 PR

- queued/pending 런 2건 취소: `46444624903` (main push) · `46439972114` (pull_request)
- storeport PR **#518** `ci/M2-1130-AB-revert-mirror-matrix` 생성
  - `ci-mirror-main.yml` matrix `[curiocity-mac, curiocity-mac-fork]` → `curiocity-mac` 단일
  - job runs-on 에서 matrix 참조 제거 · 주석 갱신
  - [DO NOT MERGE] 오케 머지 대기

### 건 2 — 아이맥 잡 내 self-sync (fork#331)

- fork PR **#331** `ci/M2-1130-AB-mirror-self-sync` 생성 (base: master `7421782`)
- `e2e-cd-pos.yml` 변경:
  - **pnpm fix**: `corepack enable pnpm || ... || true` → `npm i -g pnpm@9.15.0` (fork#330 동일 · MODULE_NOT_FOUND 차단)
  - **SHA 미지정 경로**: 미러 발견 시 `git ls-remote` 로 main HEAD 조회 → SHA 불일치 시 clone+rsync+sha 갱신 (self-sync). 없으면 bootstrap.
  - 성공 시 로그: `미러 SHA = main HEAD <sha> (self-sync 완료)` 또는 `미러 SHA = main HEAD <sha>`
  - sync 자체 실패 시에만 fail-fast
- 수동 dispatch 실행 → run 46454183877 (queued · 러너 픽업 대기)

**CI-WAIT**: run 46454183877 — 러너 큐 대기 중. 로그에 "미러 SHA = main HEAD" 확인 필요.

### 건 3 — fork#330 충돌 없게 정리

- fork#330(`ci/M2-1130-AA-pnpm-fix`)과 같은 파일 (`e2e-cd-pos.yml`) 수정
- **fork#331 에 동일 pnpm fix 포함** → #331 머지 후 #330 는 충돌 발생 (또는 같은 내용 중복)
- 오케가 #331 먼저 머지 → #330 close or rebase 로 정리 가능
- #329(`ci/M2-1130-Z-mirror-sha-guard`, fail-fast 방식) 는 아키텍처 반전으로 대체 (#331 로 supersede)

## 주요 파일 변경

| 리포 | 파일 | PR |
|---|---|---|
| storeport | `.github/workflows/ci-mirror-main.yml` | #518 |
| fork | `.github/workflows/e2e-cd-pos.yml` | #331 |
