# R0-1129-J — APPROVE (fork#305 @ fcb225e · 토큰 노출 없음)

CI unit-tests 의 Sync storeport 단계가 러너에 체크아웃이 없을 때 조용히 skip 하던 문제를 "없으면 shallow clone · 있으면 fetch + detach origin/main · 끝에 remote 평문 복원" 으로 올바르게 교정. run 46203551143 로그를 직접 확인한 결과 **x-access-token 노출 없음**(GHA 자동 마스킹 작동 · set -x 미사용 · osxkeychain 저장 실패 `-25308`).

## [REQ] 확인

### (1) 변경 범위 · actionlint
- 머지 베이스 `5d7f33b` → `fcb225e` diff: `.github/workflows/ci.yml` 1파일 · 1헝크 · `+24/-1` (Sync storeport 단계만). PR 바디의 "ci.yml 의 unit-tests → Sync storeport 1단계" 선언과 일치.
- `actionlint .github/workflows/ci.yml` 경고 2건(`curiocity-mac-fork-light` 라벨 미등록)은 **master 와 동일** · 이 PR 신규 아님.

### (2) 토큰 안전 — **노출 없음**
확인 경로:
- **set -x 미사용** → 확장된 명령줄 로그 없음.
- 로그 에코는 **스크립트 소스 그대로** — `${FORK_DISPATCH_TOKEN}` 가 리터럴로 찍힘(값 미치환). GHA 표준 `##[group]Run` 동작.
- env 블록: `FORK_DISPATCH_TOKEN: ***` → GHA 시크릿 마스킹 작동.
- `Cloning into '…/storeport'...` 라인에 URL(토큰 포함) 미출력. 실패시 git 에러에 URL 이 섞일 가능성은 있으나 마스킹으로 가려짐.
- `failed to store: -25308` → macOS osxkeychain 저장 **실패**(errSecInteractionNotAllowed). 즉 **토큰이 Keychain 에 영구 저장되지 않음** — 오히려 좋은 신호.
- `storeport HEAD: 74324d2 ...` → 체크아웃 가시화.

### (3) 디스크 `.git/config` 잔존 — 성공 경로는 깨끗, 실패 경로에 작은 창
- 성공 경로: 스크립트 끝의 `git -C "$SP" remote set-url origin "$REPO_URL"` 가 평문 URL 로 복원 → OK.
- 실패 경로: `set -eu` 라서 `fetch` 또는 `checkout --detach` 가 실패하면 **마지막 복원 라인이 실행되지 않음** → `.git/config` 에 `https://x-access-token:<TOKEN>@github.com/CuriocityDevAi/storeport.git` 잔존. 러너의 다음 성공 런이 덮어쓸 때까지 디스크에 남음.
- **follow-up 권장**(블로커 아님): trap 으로 실패 경로까지 복원 보장.
  ```bash
  trap 'git -C "$SP" remote set-url origin "$REPO_URL" 2>/dev/null || true' EXIT
  ```
  더 나은 대안: actions/checkout 방식인 `git -c http.extraheader=...` 로 토큰을 remote URL 에 아예 안 박기.
- 셀프호스트 iMac 단독 테넌트 (Kyu 개인 장비) 전제라 실질 위험은 LOW. 따라서 이번 머지는 그대로 OK.

### (4) 동시 fetch/checkout 경합
- `$SP = $(dirname $GITHUB_WORKSPACE)/storeport` → `_work/<repo>/storeport` (러너 프로세스 단위 공용). 셀프호스트 러너 한 프로세스는 잡을 **직렬 실행** → 같은 러너 내 동시성 없음.
- 러너 이름 `ci-box-fork-light-imac` · 머신 `IMAC-M1` 단일 러너 전제 유지시 안전. 같은 박스에 러너 프로세스를 추가해도 각 러너가 독립 `_work/` 를 써 경로 충돌 없음.
- `checkout --detach origin/main` 은 dirty 상태 강제 교체 → 이전 런 잔여물 영향 없음.

### (5) sync 테스트 실제 비교 여부
- `m1-1127-m-receipt-lines-sync.test.ts` 는 이 PR 브랜치에 **없음**(fork#292 receipt-r2 소속). 따라서 run 46203551143 에서 skip 이 아니라 **대상 미존재**.
- 이 런의 vitest: 97 파일 · **1248 passed · 0 failed · 6 expected-fail · 3 todo**. 비정상 skip 없음.
- `storeport HEAD` 가 정상 출력됨 → fork#292 를 머지 후 재실행(또는 리베이스)하면 sync 테스트가 로컬 storeport 비교를 **실제로** 실행할 환경이 준비됨.

## 액션

- PR 코멘트 APPROVE 투하: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/305#issuecomment-7248039639 (자기 PR 라 공식 Approve 리뷰 불가 → 코멘트 APPROVE 대체).
- resolve 대상 대화 없음(기존 리뷰 0건 · 인라인 코멘트 0건 · ci-summary 봇 코멘트만).
- 변경 없음(리뷰만). 커밋/push 없음.

## 결론

**APPROVE**. 토큰 노출 흔적 없음. 머지 후 fork#292 를 master 위로 리베이스하면 sync 테스트가 로컬 비교로 돌 준비 완료. `trap` 기반 실패-경로 복원은 선택적 하드닝(follow-up).
