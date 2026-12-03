PR #153 · 스키마 칸 ✓ · 샘플 2 ✓ · 검사 report 3건 · exit 0 ✓

## 작업 내역

- **W-1**: `specs/sim/manifest.schema.json` v0.7 — `external_callbacks` required 편입 + 4개 $defs 신설
  (`external_callback_item` · `ext_callback_verification` · `ext_callback_sim_delivery` · `ext_callback_retry_policy`)
  · `sim_delivery.mode` enum: `worker_fanout | relay_shim | tunnel_direct | none` 계획서 §3.1 그대로
- **W-2**: `scripts/sim-schema-check.sh` — `check_ext_callbacks_mode` 함수 추가 (mode enum 검사) · report 모드 유지
- **CHANGELOG**: `specs/sim/CHANGELOG.md` v0.7 항목 신설
- **샘플 2개**: `external-callbacks-xendit.sample.json` (worker_fanout) · `external-callbacks-empty.sample.json` ([]) — 스키마 검증 PASS

## 검증 출력

```
# 샘플 ajv 통과
external-callbacks-xendit.sample.json → PASS
external-callbacks-empty.sample.json  → PASS

# sim-schema-check report 모드
[sim-schema-check] ④ B2 위반: 3 건
  grownest-parent-child-mock/manifest.yaml: missing required fields: external_callbacks
  meros-pos-cd/manifest.yaml: missing required fields: external_callbacks
  sample-toy/manifest.yaml: missing required fields: external_callbacks
exit: 0
```

## 메타

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/153
- 브랜치: `feat/sim-w1-w2-external-callbacks`
- 커밋: `cad9e1a5a`
- 기존 앱 기동 영향: 0
