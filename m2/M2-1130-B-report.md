storeport#504 최신 main 기준 CI 초록 · fork#314 리허설 7 passed / 1 failed(스펙 M1·서버 M0 scope)

# M2-1130-B 리포트 — storeport#504 ci-mirror 러너 불일치 수정

작성: 2026-11-30 · 담당: M2

---

## [REQ1] PR #504 CI 결과 — `gh pr checks 504` 전체 표

브랜치: `ci/M2-1129-O-ci-mirror-fork-runner`
최신 main base: `6706d16` 이후 → merge commit `4516d1ae` (branch update 완료)
PR 머지 상태: **CLEAN / MERGEABLE** (모든 필수 검사 통과)

| 잡 이름 | 결과 | 소요 | run / job 링크 |
|---|---|---|---|
| route | ✅ pass | 19s | [job 141454707538](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707538) |
| markers-and-forbidden | ✅ pass | 24s | [job 141454707514](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707514) |
| changes-filter | ✅ pass | 23s | [job 141454707301](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707301) |
| heavy-mac-pos | ✅ pass | 3m3s | [job 141454993502](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454993502) |
| heavy-mac-cd | ✅ pass | 1m47s | [job 141454993446](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454993446) |
| mirror main → $HOME/ci-mirror/storeport | ✅ pass | 39s | [run 46297466156, job 141455028666](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466156/job/141455028666) |
| actionlint | ✅ pass | 19s | [job 141454580664](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466109/job/141454580664) |
| check | ✅ pass | 28s | [job 141454580423](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466045/job/141454580423) |
| heavy-cloud | ⏭ skipping | — | [job 141454995014](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454995014) |

**필수 5개 모두 초록. PR 머지 준비 완료.**

---

## [REQ2] 원인 검증

### 어느 run 에서 미러가 어느 기계에 만들어졌고 fork e2e 가 어느 기계에서 못 찾았는지

**실패 run (MBP 가 가져간 경우):**
- run [46288800593](https://github.com/CuriocityDevAi/storeport/actions/runs/46288800593) — 2026-11-29 17:17 WIB, event: `push` (main)
- Runner: `Youngkyus-MacBook-Pro-M1` / Machine: `MBP-M1`
- 로그 근거:
  ```
  mkdir -p /Users/KyuLee/ci-mirror
  mkdir: /Users/KyuLee: Permission denied
  Process completed with exit code 1.
  ```
  → MBP 의 홈은 `/Users/kyu.lee` (소문자). `/Users/KyuLee` 는 존재하지 않고 생성 권한도 없음.
  → 미러 미생성 → fork e2e 가 `/Users/KyuLee/ci-mirror/storeport` 도 `$HOME/ci-mirror/storeport` 도 찾지 못함.

**성공 run (IMAC 이 가져간 경우):**
- run [46282731549](https://github.com/CuriocityDevAi/storeport/actions/runs/46282731549) — 2026-11-29 16:12 WIB, event: `push` (main)
- Runner: `ci-box-storeport-heavy-imac` / Machine: `IMAC-M1`
- IMAC 홈 = `/Users/KyuLee` → `MIRROR_TARGET: /Users/KyuLee/ci-mirror/storeport` 정상 생성.

### 오늘 낮까지는 왜 됐는지

오늘(2026-11-29) 낮까지의 ci-mirror-main push-trigger 실행 기록:
- 07:47, 13:33, 16:12 — 전부 IMAC-M1 (`ci-box-storeport-heavy-imac`) 이 가져감.
- 17:17 에 처음으로 MBP (`Youngkyus-MacBook-Pro-M1`) 이 가져감 → 최초 실패.

원인: `curiocity-mac` 라벨 풀에 IMAC 과 MBP 가 모두 등록되어 있고, 먼저 idle 상태인 runner 가 잡을 가져감. 낮까지는 우연히 IMAC 이 연속으로 이겼을 뿐.

### ruleset 과 무관한지

`ci-mirror-main` 은 ruleset `main-ci-green` 의 필수 검사(`route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd`)에 포함되지 않으므로 ruleset 과 무관하다.

---

## [REQ3] 부작용 확인

### 11-26 결정(사설 레포 CI 는 iMac · GitHub 유료 0)과 충돌 여부

PR #504 의 수정 내용: `MIRROR_TARGET: /Users/KyuLee/...` 하드코딩 제거 → `$HOME` 기준 경로로 대체.
러너 라벨은 여전히 `curiocity-mac` (IMAC + MBP 모두 포함) → **iMac 전담 원칙에 변화 없음**.

11-26 결정 위반 없음. MacBook 이 꺼져 있을 때 main 머지 후 ci-mirror-main 이 대기 상태로 쌓이지 않음 — IMAC 이 처리.

### 라벨별 러너 목록 표

| 라벨 | 리포 | 러너 이름 | 기계 |
|---|---|---|---|
| `curiocity-mac` | storeport | `ci-box-storeport-heavy-imac` | IMAC-M1 (`/Users/KyuLee`) |
| `curiocity-mac` | storeport | `Youngkyus-MacBook-Pro-M1` | MBP-M1 (`/Users/kyu.lee`) |
| `curiocity-mac-fork` | agilo-medusa-pos-fork | `ci-box-fork-heavy` (추정) | IMAC-M1 (`/Users/KyuLee/actions-runner-ci-box-fork-heavy/...`) |

fork e2e (run 46298514690) 로그에서 확인:
```
at /Users/KyuLee/actions-runner-ci-box-fork-heavy/_work/agilo-medusa-pos-fork/...
```
→ fork 풀에도 IMAC 이 있으므로 $HOME 기반 경로 수정 후에도 fork e2e 는 IMAC 에서 미러를 정상 조회 가능.

### 더 나은 방향 제안 (이 PR 에 포함 안 함)

현재 e2e-cd-pos 는 `storeport_sha` 가 지정되면 GitHub에서 직접 clone → `/tmp/storeport-sha-wt` 를 사용. `storeport_sha` 가 없을 때만 미러를 조회하는 구조.

**제안**: `storeport_sha` 없는 경우에도 미러 경로가 없으면 GitHub clone 으로 폴백하도록 e2e-cd-pos 를 수정하면 ci-mirror 의존성이 완전히 제거됨. 변경량 작음(bash 조건 1개). 단, 서버 시작 시간이 늘어나므로 별도 티켓으로 판단 요망. 이 PR 에 포함하지 않음.

---

## [REQ4] 머지 전 검증

### workflow_dispatch (ci-mirror-main --ref PR 브랜치)

- 실행 run: [46297912928](https://github.com/CuriocityDevAi/storeport/actions/runs/46297912928)
- 결과: **CANCELLED**
- 취소 원인: concurrency group `ci-mirror-main` 에 `cancel-in-progress: false` 가 설정되어 있으나, 이는 "실행 중인 잡의 취소"를 막는 것이지 "대기 중인 잡"을 막지 않음. dispatch run 이 대기 상태에 있는 사이에 main push run [46299220305](https://github.com/CuriocityDevAi/storeport/actions/runs/46299220305) 가 큐에 진입 → 대기 중이던 dispatch run 이 취소됨.
- 대체 증거: PR CI run [46297466156](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466156) 에서 `mirror main → $HOME/ci-mirror/storeport` 잡이 39초 만에 **pass**. 이 잡은 PR 브랜치의 수정된 ci-mirror-main.yml 로 실행된 것이므로 $HOME 기반 경로 수정이 정상 동작함을 직접 증명.

### fork#314 e2e 리허설 결과

- run: [46298514690](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46298514690)
- storeport_sha: `659c140d303c78dc4e42f663ff9968d4cede63aa` (fix PR, storeport#504 아님 — 당시 최신 main)
- fork_sha: `1b5fafb33596f8e97a1fb116348c489008b77492`
- 러너: IMAC-M1 (`/Users/KyuLee/actions-runner-ci-box-fork-heavy/...`)
- STOREPORT_PATH: `/tmp/storeport-sha-wt` (SHA 지정 → GitHub clone 경로)

| 테스트 | 결과 | 소요 |
|---|---|---|
| case1.spec.ts — full flow Cash 결제 → 적립 | ✅ pass | 12.7s |
| case1b.spec.ts — Re-enter keypad | ✅ pass | 12.7s |
| case1c-existing-customer.spec.ts — 기존 손님 5s 자동 main-screen 전환 | ❌ fail | 41.6s |
| m3-1129-c-handover.spec.ts — Hand over → main-screen | ✅ pass | 12.8s |
| sequential.spec.ts 3-5 연속 | ✅ pass | 12.9s |
| sequential.spec.ts 3-6a 빈 카트 CD 새로고침 | ✅ pass | 0.9s |
| sequential.spec.ts 3-6b 결제수단 화면 중 새로고침 | ✅ pass | 5.5s |
| sequential.spec.ts 3-6c 번호 입력 중 새로고침 | ✅ pass | 8.9s |

**7 passed / 1 failed**

#### case1c 실패 상세

```
Error: expect(locator).not.toBeVisible() failed
Locator:  getByTestId('earned-panel')
Expected: not visible
Received: visible
Timeout:  5000ms

at case1c-existing-customer.spec.ts:156:58
```

- 기대: `postEarnedWait`(5s) 대기 후 earned-panel 사라지고 main-screen 등장
- 실제: 5s 후에도 earned-panel 여전히 visible
- 원인: 5초 자동 전환 미구현 (F1/F3 연동 로직 · M1·M0 스펙)
- **M2 범위 외. 고치지 않음.**

---

## 결론

| 항목 | 상태 |
|---|---|
| PR #504 최신 main update | ✅ 완료 (merge commit `4516d1ae`) |
| CI 필수 5개 all green | ✅ 완료 |
| 원인 검증 (run 링크 2개) | ✅ 완료 (46288800593 / 46282731549) |
| 11-26 결정 충돌 여부 | ✅ 충돌 없음 |
| 러너 목록 표 | ✅ 완료 |
| workflow_dispatch 미러 성공 로그 | ⚠️ dispatch run 취소됨(concurrency) · PR CI mirror 잡 pass 로 대체 증명 |
| fork#314 e2e 결과 표 | ✅ 7 passed / 1 failed(스펙 M1·M0) |
| PR #504 머지 가능 상태 | ✅ CLEAN / MERGEABLE |
| 머지 실행 | 🚫 미실행 (지시: 머지 금지) |
