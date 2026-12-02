PR #119 · 검사기 테스트 7/7 · 이관 41건(설계심 34 · 미발부 31 · 대기 이유 빈칸 0) · 검사기 main 통과 ✓

# M0-1202-B 리포트 — ci-watch 요구 구역 R1+R2

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/119
- 브랜치: `feat/ci-watch-reqs-r1r2` (base: `main`) · 머지 금지 (§11 T0 착지)
- 커밋: `79155eb54`

## 산출

| 분류 | 파일 | 라인 |
|---|---|---|
| 검사기 | `scripts/ledger/reqs-check.mjs` | 273 |
| 테스트 | `scripts/test/reqs-check.test.mjs` | 150 |
| 원장 | `ledger/reqs.jsonl` | 41 |
| 이벤트 | `ledger/reqs-events.jsonl` | 51 |
| feature-map | `docs/feature-map.yaml` (ci-watch.reqs) | 41 |

## 실측 증거

### 검사기 테스트 7/7

```
$ node --test scripts/test/reqs-check.test.mjs
ok 1 - T-OK: passing baseline fixture
ok 2 - T-REJ-1: reason 없는 priority 이벤트 → reject
ok 3 - T-REJ-2: 미발부 (queue 없음 + state null) + wait_reason 없음 → reject
ok 4 - T-REJ-3: text_versions current 2개 → reject
ok 5 - T-REJ-4: origin=설계심 인데 bubble_ids 빈 배열 → reject
ok 6 - T-REJ-5: append-only — baseline 의 기존 줄 변경 → reject
ok 7 - T-OK-APPEND: 이벤트 뒤에 append 는 통과
# tests 7 · pass 7 · fail 0
```

### 검사기 main 통과 (실 원장)

```
$ node scripts/ledger/reqs-check.mjs --repo-root .
✓ reqs-check: 2026-12-02T10:16:33.763Z ledger OK
```

### 기존 테스트 회귀 없음 (샘플)

```
$ node --test scripts/test/ci-watch-spec-guard.test.mjs
# tests 7 · pass 7 · fail 0
```

## 이관 41건 요약

| 그룹 | 건수 | 비고 |
|---|---|---|
| audit-sim §A A1~A16 | 16 | 🔴🔴 = R001·R002·R003·R013 |
| audit-sim §B B1~B6 | 6 | R017 보류 (v1 동결) |
| audit-sim §C C1~C4 | 4 | R025 보류 "아주 나중" · R026 실기 |
| decision-kyu-sim-test S1~S8 | 8 | R032 (S6) origin=설계심 · bubble_ids=["미도착:45단계"] |
| decision-req-tracking ①~④ | 4 | R035·R036·R038 실기 · R037 대기 |
| decision-cd-thankyou-20261202 | 1 | wait_reason Kyu "Skip A/B" |
| decision-ciwatch-sim-trace-20261202 | 1 | 실기 (이 라운드 포맷 편입) |
| 오늘 QRIS 취소 기록 (storeport #526) | 1 | 실기 (M2-1202-D 수정 중) |

**분포**: null=31 · 실기=6 · 완료=2 · 보류=2 · 대기 이유 공백 0 · origin kyu=40 · 설계심=1.

## 신규 규칙 (Kyu 16:49~16:54 승인) 반영

- `origin` ∈ {kyu, 설계심} · 설계심이면 `bubble_ids` ≥1 (검사기 거부) — "미도착:<단계>" 허용
- `wait_reason` {code: Kyu|결과|순서|보류, text} — 미발부(queue 없음 + state null)에서 필수 · 공백 거부
- `superseded_by` (R###) → state '대체됨'
- `text_versions` [{at, text, current}] — current 정확히 1개 · edit 이벤트 1개 = text_version +1
- 이벤트 type에 `supersede` · `wait` 추가 · 모든 이벤트 reason ≥10자 · 금칙어 거부

## 비의도

- ci-watch.mjs · watch/* 수정 없음 (R3 소관)
- 11-30 이전 decision 일괄 이관 없음 (R7 이후)
- pre-commit 훅 편입 없음 (docs-only 아닌 코드 포함 → 다음 라운드)
- 명세서 CW-REQS 요소표 추가 없음 (R3 머지 후)
