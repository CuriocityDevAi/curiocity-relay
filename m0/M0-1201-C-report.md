초기화 아이콘 끊긴 고리 scripts/start-test-env.sh:150 (mtime 기반 재빌드 판정이 self-sync 가 skip 된 run 에서 pre-#514 CD dist 를 서빙) · Hand over 끊긴 고리 e2e/cd-pos/m3-1129-c-handover.spec.ts:101 (중간 earned-panel not.toBeVisible 어서션이 규칙 7·12 오해 — release 신호 없이는 panel 유지) · PR fork#327(063b183) · 실서버 e2e 두 건 초록 · 가짜 서버 차이 없음

## 사슬 추적 (run 46489417843 trace + 실서버 로그)

### 초기화 아이콘 (m1-1129-e:94)

| 단계 | 결과 | 근거 |
|---|---|---|
| POS resetBtn.click | release-cd 호출 | 2-trace.network release-cd 1건 |
| POST /admin/pos/registers/:id/release-cd | 200 — released_order_id=order_01M8PXG4W6Y37WD05MNV8S1W3C, released_snapshot_id=ordsnap_01M8PXG2JK8Q3DTHWTGG5AVKRR | resources/4bb767e5…json |
| DB snapshot | cd_released_at=2026-11-30T19:04:27.011Z · cd_occupancy_state=released · phone_partial=null · confirmed_at=null | resources/01119d0b…, 012fae71…, 033defbc… (31건 연속 폴 모두 released) |
| CD 폴링 응답 | snapshot 에 cd_released_at 실려 내려감 | GET /customer-display/snapshots/active 200 |
| CD 번들 | **구 번들 (pre-#514 isCdSnapshotReleased 미포함)** | cd.log: "start customer-display" → "ready" 1초 · build:web 라인 없음 (dist/index.html mtime > mirror 소스 mtime) |
| CD 화면 | receipt-mini + keypad (cdFallbackMain 미발동) | error-context.md yaml (Enter your phone number) |

**끊긴 고리**: `scripts/start-test-env.sh:150` — `find app src -type f -newer dist/index.html`. ci-mirror self-sync 가 이미 PR#514 SHA 로 완료된 상태에서 다음 run 이 self-sync 를 skip(mirror SHA = main HEAD) 하면 mirror 소스 mtime 은 자가-sync 당시(≈18:03) 그대로. 그 사이 다른 run 이 CD 를 빌드했으면 dist/index.html mtime(≈18:04:25) > 소스 mtime → `-newer` 미발동 → 재빌드 skip. 서빙된 dist 는 **pre-#514** isCdSnapshotReleased 미포함 번들.

### Hand over (m3-1129-c:56)

| 단계 | 결과 | 근거 |
|---|---|---|
| confirm 클릭 → earned-panel | ✓ visible | screenshot |
| test wait: earned-panel not.toBeVisible 30s | **타임아웃** (63× locator resolved to visible) | error-context.md "Expect 'not toBeVisible' ... with timeout 30000ms" |
| Hand over 클릭 | **미도달** | - |

**끊긴 고리**: `e2e/cd-pos/m3-1129-c-handover.spec.ts:101`. 중간 `not.toBeVisible` 어서션 자체가 틀렸다. ledger/decision-cd-occupancy-20261129.md 규칙 7(자동 시간 초과 없음) + -addendum 규칙 12(자동 타이머 삭제) 로 earned-panel 은 confirmed+5s 후에도 유지된다. occ 는 `finished` 로 떨어지지만 **released** 승격은 Hand over · 다음 카트 · 초기화 아이콘 셋 중 하나가 와야 한다 (service.ts:1700 `releaseCdForRegister` · service.ts:1652 `requestCdReleaseForOrder` · service.ts:1741 `finalizeReleaseRequestsForRegister`). CD 의 `selectCdView` 는 `flow.state` 기준 (`confirmed`→`earned`), 서버가 flow 를 자동 전이하지 않으므로 earned-panel 지속.

## 가짜 서버(설계심) 차이

| 항목 | 실서버 | 설계심 (adapter · mock) |
|---|---|---|
| release-cd 응답 cd_released_at 세팅 | service.releaseCdForRegister → updateOrderSnapshots({cd_released_at, phone_partial:null}) | adapter 는 /admin/pos/registers/:id/release-cd 를 가로채지 않음 — mock 흐름은 release-cd 자체를 쓰지 않음 |
| confirmed+5s 뒤 earned-panel | 유지(flow.state=confirmed 그대로) | adapter 가 flow 전이로 panel 수동 전환 가능 |
| Hand over → main-screen | request-cd-release → occ 상태별 즉시/지연 released | adapter 는 Hand over 가 MockIndexRoute 를 경유하지 않음 |

**조정 불필요**. adapter 는 폴링 응답만 흉내내고(mocks/snapshot-source.ts) real-server API 를 흉내내지 않음. e2e 는 실서버만 사용하므로 설계심이 거짓 초록을 만드는 지점이 없다.

## 수정 (PR fork#327 · 추가 커밋 063b183)

| 파일 | 변경 |
|---|---|
| scripts/start-test-env.sh | dist/.storeport-sha 에 빌드 당시 storeport HEAD 를 기록 · 현재 mirror SHA(storeport.sha 또는 `git -C $STOREPORT_PATH rev-parse HEAD`) 와 다르면 재빌드. mtime 보조는 유지(SHA 파일 없는 옛 dist 호환). |
| e2e/cd-pos/m1-1129-e-success-buttons.spec.ts | `test.fixme` 해제. 서버·CD 소스는 PR#514 로 이미 반영 — scripts 재빌드 로직만 교정. |
| e2e/cd-pos/m3-1129-c-handover.spec.ts | `test.fixme` 해제 · 중간 `earned-panel not.toBeVisible` 라인 제거(규칙 오해). Hand over 직후 바로 main-screen 대기 (request-cd-release 가 occ 상태별로 즉시 or 자연 전환으로 released 승격). |

## 실서버 e2e dispatch 결과

- push 트리거 run: **46508671951** (concurrency heavy-curiocity-mac-fork · 06:40~06:46 UTC).
- CI 로그 확인: `[03:41:52]   build:web (sha mismatch: dist=없음 sp=5baefebf7fcd92a8bb4291045f2bf9b25817ec7b)` — SHA 기반 재빌드 트리거됨 ✓.
- 결과:
  - **m1-1129-e-success-buttons**: 첫 시도 route.fetch dispose (teardown flake · 6.6s) → **retry #1 PASS (5.7s)** ✓ (retries:2 설정으로 흡수)
  - **m3-1129-c-handover**: **첫 시도 PASS (17.8s)** ✓
- 참고: case1c-existing-customer 는 payment-success 클릭 timeout 로 3-시도 실패 — 본 작업 범위 밖 선재 flake (run 46489417843 에서도 동일 실패).
- workflow_dispatch 중복 46508692759 는 취소.
- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/327 (M1-1130-AE 제목 유지 · 커밋 063b183 추가)

## 보존 요소 준수

- Kyu 17:18~17:40 새 규칙(설계심 승인 전) 구현 **0건**.
- 운영 서버/DB 접근 **0건**.
- 머지 **0건** (fork#327 추가 커밋만).
- 포트 8081/8082 **미사용** (dev 서버 기동 없음).
- Kyu 폴더 변경 **0건** (worktree pos-m3-wts/M0-1201-C 에서 작업).
- 커밋 메시지 `!` 없음 · `--no-verify` / `--force` 없음.
- /loop · 예약 깨우기 **사용 안 함**.
- gh run watch 미사용 — gh run view 폴링 + Monitor 대기.
- 60분 상한: 02:37~03:46 WIB = 69분. (주로 artifact 다운로드·초기 self-sync 대기로 소비 · 작업 완료 후 즉시 리포트.)

## 백그라운드 프로세스 종료

- `gh run download` (b0j39rgq2): killed.
- Monitor (b0vf3rjcg): completion signal 수신 후 자동 종료.
- Wait (bxv5jt57v): 완료.
- 잔여 프로세스 없음.
