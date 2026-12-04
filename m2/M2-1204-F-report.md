# M2-1204-F 리포트

PR #180 · 사전 겹침 0건 정리 · 차단 ✓ · CI 빨강/초록 검증 ✓

## 작업 내용

### REQ 1 — 사전 겹침 점검
기존 등록 앱 3개(meros-pos-cd · sample-toy · grownest-parent-child-mock) 간 id · lanes[].label · boot.cmd 경로 겹침 **0건** — 정리 불필요.

### REQ 2 — sim-schema-check 차단 로직
`scripts/sim-schema-check.sh` 에 `check_app_uniqueness` 함수 추가:
- `id` 겹침 → exit 1 + "id `<val>` 겹침: `<file>` ← `<file>` [id]"
- `lanes[].label` 겹침 → exit 1 + "[lanes.label]"
- `boot.cmd` 경로 겹침 → exit 1 + "[boot.cmd]"
- 코어 모듈 이름(bridge/build/export/loop/model/observer/server/shell/store) → "코어 모듈 이름 금지 [id]"
- 앱 간 직접 참조 → "직접 참조 [cross-ref]"
- `--apps-dir` 플래그 추가(테스트 격리)
- 중복 위반은 `--mode` 에 무관하게 항상 exit 1

### REQ 3 — CI 게이트
`.github/workflows/sim-charter.yml` 에 `dup-gate` 잡 추가:
- `bash scripts/sim-schema-check.sh --mode enforce` → 항상 enforce · 회귀 비교 없음
- `node --test scripts/__tests__/test-sim-schema-dup.mjs` → 빨강/초록 자동 검증

테스트 픽스처: `scripts/__tests__/fixtures/dup-conflict-app/manifest.yaml` (id·label·boot.cmd 모두 meros-pos-cd 와 겹치게 설계)

## 실행 로그

### 현 상태 초록
```
[sim-schema-check] ④ B2 위반: 0 건 (스키마 검증 실패)
[sim-schema-check] P-6 중복 없음 (OK)
```

### 테스트 (빨강/초록 검증)
```
[P-6 빨강 확인] 중복 감지 메시지:
  id "meros-pos-cd" 겹침: sim/apps/meros-pos-cd/manifest.yaml ← sim/apps/conflict-app/manifest.yaml [id]
  lanes[].label "POS (계산대)" 겹침: sim/apps/meros-pos-cd/manifest.yaml ← sim/apps/conflict-app/manifest.yaml [lanes.label]
  boot.cmd 경로 "scripts/sim-boot-storeport.sh" 겹침: sim/apps/meros-pos-cd/manifest.yaml ← sim/apps/conflict-app/manifest.yaml [boot.cmd]

ok 1 - 현 상태 초록 — 실제 sim/apps 에 중복 없음
ok 2 - 가짜 겹침 빨강 — id 충돌 → exit 1
ok 3 - 코어 이름 금지 — id=shell → exit 1
# pass 3  # fail 0
```

## 커밋
- `21a7a3fd5` feat(sim-platform): P-6 — 앱 등록 중복 차단 + CI 게이트

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/180
