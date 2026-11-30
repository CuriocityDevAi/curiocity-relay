끊긴 고리 (6) CD 번들=구 커밋 · PR fork#328 · e2e 건2 미확인
CI-WAIT: ci-box-fork-heavy baseline(POS checkout-pay-cash 미가시) 복구 필요 · actions-runner-fork 가 2회 run 모두 미픽업

## 끊긴 고리 확정

storeport#514 (M0-1130-Y) 의 `isCdSnapshotReleased` 는 소스에 정상 들어가 있으며 서버 release-cd → cd_released_at → CD polling → useMemo isCdSnapshotReleased 체크 사슬도 설계대로다. 빨간 이유는 **(6) CD 번들이 신 커밋이 아니었다**.

fork `scripts/start-test-env.sh:143` 은 `[ ! -f dist/index.html ]` 만 체크해 dist 가 존재하면 재빌드를 생략한다. storeport `.github/workflows/ci-mirror-main.yml` 의 rsync 는 `--exclude 'dist'` 로 dist 를 보존한다. 두 조건이 겹쳐 ci-mirror 의 `~/ci-mirror/storeport/apps/customer-display/dist/` 는 source 가 갱신돼도 이전 커밋 번들 그대로 남는다.

실측 (아이맥 kyu.lee):
- `dist/index.html` mtime = Nov 30 00:17:51 2026
- `apps/customer-display/app/index.tsx` mtime = Nov 30 18:41:31 2026 (storeport#514 수정 포함)
- `~/ci-mirror/storeport.sha` = `0677c4beeaacefa8ac66167893e0304c15cbbaa7` (origin/main · PR#514 포함)

fork run 46419130627 error-context.md (CD 상태):
```
"Thank you Enter your phone number 08"
button "1".."9" "OK" "Skip"
```
신 번들이면 MainScreen (storeport#515 testID="main-screen") 으로 돌아가야 하는데 receipt+keypad 표시 중 → 구 번들이 isCdSnapshotReleased 를 실행하지 못한 것.

## 고리 표

| # | 단계 | 기대 | 실제 | 근거 |
|---|---|---|---|---|
| 1 | POS reset 클릭 → `useReleaseCd` | `POST /admin/pos/registers/:id/release-cd` | 호출 OK (POS 번들은 매 run 재빌드) | `agilo-medusa-pos-fork/api/hooks/customer-flow.ts:112-128` |
| 2 | 서버 `releaseCdForRegister` | snapshot.cd_released_at=now · phone_partial=null | OK | `storeport/apps/commerce-core/src/modules/register_session/service.ts:1700-1731` |
| 3 | 폴링 응답 contract | cd_released_at · cd_occupancy_state='released' top-level | OK | `.../modules/register_session/lifecycle.ts:750-756` |
| 4 | CD polling 수신 | OrderSnapshot 에 두 필드 포함 | OK | `storeport/apps/customer-display/src/mocks/snapshot-source.ts:80-96` |
| 5 | CD useMemo isCdSnapshotReleased | true → cdFallbackMain=true → MainScreen | **구 번들에 함수 없음** | `storeport/apps/customer-display/app/index.tsx:328-337` |
| 6 | CD 번들 = PR#514 포함 커밋 | 신 번들 서빙 | **빨강 — 소스 Nov 30 18:41, dist Nov 30 00:17** | ci-mirror-main.yml rsync `--exclude 'dist'` + start-test-env.sh `[ ! -f dist/index.html ]` 만 체크 |

## PR

- **fork#328** <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/328>
- 브랜치: `fix/M0-1130-AC-dist-rebuild` (origin/master b792ff8 분기)
- 커밋: `b3a1b67` — fix(e2e): M0-1130-AC — CD dist 재빌드 조건 강화
- 변경 파일 1개 (+16/-2): `scripts/start-test-env.sh`

### 수정 요지

```bash
cd_stale=""
if [ -f dist/index.html ]; then
  cd_stale=$(find app src -type f \( -name '*.ts' -o -name '*.tsx' \) -newer dist/index.html -print -quit 2>/dev/null || true)
fi
if [ ! -f dist/index.html ] || [ "${CD_REBUILD:-0}" = "1" ] || [ -n "$cd_stale" ]; then
  log "  build:web $reason"   # reason = (no dist) | (CD_REBUILD=1) | (stale: <file> newer than dist/index.html)
  pnpm build:web ...
fi
```

POS dist 는 fork workspace 가 actions/checkout@v4 clean 기본값으로 매 run 초기화 → 변경 없음.
e2e spec (`m1-1129-e-success-buttons.spec.ts`) 미수정 — M1 PR #327 소유.

## 검증

- 로컬 `bash -n scripts/start-test-env.sh` → OK.
- 로컬 `cd ~/ci-mirror/storeport/apps/customer-display && find app src -type f \( -name '*.ts' -o -name '*.tsx' \) -newer dist/index.html -print -quit` → `app/index.tsx` 반환 (staleness 정확 감지 · 재빌드 조건 참).
- fork CI run 46434801651 (storeport_sha 미지정 → ci-mirror 사용) build:web 로그: `[21:04:28]   build:web (stale: app/index.tsx newer than dist/index.html)` → **staleness 감지·재빌드 트리거 정상 작동 확인**.

## e2e 건 2 결과

**미확인** — fork run 46434801651 (PR 자동 트리거) · 46436323858 (수동 dispatch) 두 run 모두 **ci-box-fork-heavy 러너로만 배정**. 이 러너는 M1-1130-AE 리포트 기록대로 결제 플로우 baseline 실패 (POS `checkout-pay-cash` 10s 미가시 → cash-process 도달 불가) 로 case1·case1b 포함 전 케이스가 결제 단계에서 멈춤.

- 46434801651 (fix 적용 상태): case1(10.8s)·case1b(10.9s)·case1c(11.0s)·m1-1129-e×3·m3-1129-c×3·sequential 3-5(24.6s) · 모두 결제 단계 실패. 건 2 자체 판정 불가.
- 46436323858 (동일 fix · 2회 dispatch): 동일 패턴.

원 러너 actions-runner-fork (run 46419130627 가 돌았던 러너 · /Users/kyu.lee/ 경로) 가 두 번 모두 pickup 안 됨 — 양쪽 다 `[self-hosted, curiocity-mac-fork]` 라벨에 heavy-curiocity-mac-fork concurrency 공유. 수동으로 지정할 수 없다. actions-runner-fork 가 복구 or 자발적 pickup 하기 전 downstream 검증 불가.

## 보존 요소

- storeport#514 `isCdSnapshotReleased` 그대로.
- Kyu 2026-11-30 17:18 · 17:30 · 17:40 새 규칙 (30 초 자동 Ask / Ask Phone / 초기화 버튼 확대) — 설계심 승인 대기 · 손 안 댐.
- 운영 서버/DB 미접근.
- 머지 금지 (이 PR 은 열기만 · 머지 is R0 소관).
- Kyu 폴더(`~/projects/pos-m1`) 미변경 — `~/projects/pos-m1-wts/M0-1130-AC` worktree 로 작업.
- 포트 8081/8082 미기동.

## 다음 허브가 알아야 할 것

1. **fork#328 머지 보류 · R0 리뷰 뒤 OK**. 머지 후 ci-mirror 가 다시 변경될 때마다 자동으로 CD 재빌드 — 이번과 같은 stale-bundle 재발 방지.
2. **ci-box-fork-heavy baseline 복구** (M1-1130-AE scope) 가 필요하다 — POS `checkout-pay-cash` 10s 미가시 원인 (POS dist 빌드 실패? 미디어/시드 문제?) 확인 전까지는 이 러너로는 어떤 CD 흐름도 검증 불가.
3. **건 2 재확인**: actions-runner-fork 가 pickup 하는 다음 e2e-cd-pos run 이 fork#328 머지 후 trigger 되면 (ci-mirror main 갱신 → 자동 트리거 or storeport_sha 수동 dispatch) 자동으로 신 번들 재빌드 + 건 2 초록 기대. 러너 간섭 없는 환경에서 재확인 필요.
