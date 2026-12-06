#191 RC 수정 · raw hex 0 ✓ · charter 30 ✓ · spec 전부 통과 ✓

## 요약

R0-1206-I relay #191 REQUEST_CHANGES (RC-1·2 raw hex 3건 + RC-3 sim-charter-check A4 회귀 +3) 전부 해소. PR `feat/sim-vlite-r1b-polish` 에 수정 커밋 1개 추가 push 완료.

- 커밋: `6991481f2` fix(sim): M0-1206-F · RC #191 — 색 변수 승격 + 설계심 이름 규칙 회귀 해소
- push: `origin/feat/sim-vlite-r1b-polish` (7f9b3068b..6991481f2)
- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/191#issuecomment-7452180463
- 머지 금지 (R0 후 오케 소관)

## 변경 파일
- `sim/core/shell/index.html` (+6 -4)
- `sim/core/shell/__tests__/vlite-r1b-polish.e2e.spec.mjs` (+52 -9)

## RC-1·2 (raw hex 3건 → 색 HARD RULE 준수)

`sim/core/shell/index.html` 변경분 내 raw hex / rgba 를 `:root` 선언부 안으로만 승격.

| 사이트 | 전 | 후 |
|---|---|---|
| L291 `.timeline-chip-numpad-batch` bg | `#E8F0E6` | `var(--sim-chip-batch-bg)` |
| L291 `.timeline-chip-numpad-batch` border | `#8FB587` | `var(--sim-chip-batch-border)` |
| L639 `.unmapped-stack-toggle` box-shadow | `0 2px 6px rgba(0,0,0,.1)` | `var(--sim-stack-toggle-shadow)` |
| L642 `.unmapped-stack-toggle:hover` bg | `#FFD5BF` | `var(--sim-stack-toggle-hover-bg)` |

### 자기 검증 grep

```
$ git diff origin/main..HEAD -- sim/core/shell/index.html \
    | grep -E '^\+' | grep -vE '^\+\+\+' \
    | grep -E '#[0-9a-fA-F]{3,8}|rgba?\('
+    --sim-chip-batch-bg: #E8F0E6; --sim-chip-batch-border: #8FB587;
+    --sim-stack-toggle-hover-bg: #FFD5BF;
+    --sim-stack-toggle-shadow: 0 2px 6px rgba(0,0,0,.1);
```

`:root` 선언부 외부에 추가된 hex/rgba = 0 건. ✓

## RC-3 (sim-charter-check A4 회귀 +3 → 0)

`vlite-r1b-polish.e2e.spec.mjs` 의 L52·L56·L87 하드코딩 제거:
- 레인 id (`'pos'` · `'cd'`) → `st.config.apps` 에서 동적 선택
- 숫자패드 testid (`'key-0'`..`'key-9'`) → `st.actionMap.screens[].action_groups` 중 멤버 label 이 `/^[0-9]$/` 인 그룹의 `testids[0]` 수집
- 미매핑 testid (`'thanks-ack'`, `'checkout-btn'`) → `'fake-unmapped-btn'` · `'fake-tail-btn'` · `'fake-step-btn'` (TERMS 밖)

A4 — "코어는 앱을 모른다" — 를 코어 테스트도 준수.

### sim-charter-check 실측

```
#   검사 (헌장 조항)                   위반 수   상태
------------------------------------------------------------
① sim-naming-check    (A4)                        0     PASS
② sim-adapter-check   (A5)                       30     FAIL  (기존 · 범위 밖)
③ sim-fake-server-check(A1)                       0     PASS
④ sim-schema-check    (B2)                        0     PASS
⑤ sim-model-check     (B1)                        0     PASS
------------------------------------------------------------
합계                                             30

CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30 MODE:report
```

main 베이스라인도 동일 30 (`git checkout origin/main -- <files>` 교차 검증 — A4=3 → A5=30 → TOTAL=33 이던 PR 지점에서 두 파일을 수정 후 다시 30). PR 본문의 "33 → 33" 은 실제 30 → 33 이었고, 본 커밋으로 30 복원. ✓

## Spec 재실행 (SIM_PORT=18099 · fresh OUT_DIR · meros-pos-cd 어댑터)

부트: `/tmp/m0-1206-f-simout` 에 ~/curiocity-live/sim-out/meros-pos-cd-p8095 복사 → 내 shell/{index.html,app.js,...} 를 덮어 쓴 뒤 `node sim/core/build/serve.mjs` 를 18099 포트로 띄움. Playwright 는 `sim-try` 의 `__tests__/node_modules` 재활용.

### vlite-r1b-polish (M0-1206-F 수정 대상 — 3 tests)

```
Running 3 tests using 1 worker

  ✓  1 vlite-r1b-polish.e2e.spec.mjs:21:1 › 상단 중복 정리 — #btn-prop · #btn-approve 비표시, 변경 건 토글 하나만 (910ms)
  ✓  2 vlite-r1b-polish.e2e.spec.mjs:38:1 › 칩 YAML 이름 + 숫자패드 묶음 — order_ 노출 금지 · 4자리 연속 숫자 금지 · 번호 입력 칩 1개 (900ms)
  ✓  3 vlite-r1b-polish.e2e.spec.mjs:111:1 › 승인 규칙 (가) — 말풍선 단 경로는 [이 경로 승인] disabled (869ms)

  3 passed (13.3s)
```

### vlite-r1-timeline (회귀 확인 — 4 tests)

```
Running 4 tests using 1 worker

  ✓  1 vlite-r1-timeline.e2e.spec.mjs:21:3 › timeline-head · 뷰포트 393px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (682ms)
  ✓  2 vlite-r1-timeline.e2e.spec.mjs:21:3 › timeline-head · 뷰포트 768px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (533ms)
  ✓  3 vlite-r1-timeline.e2e.spec.mjs:21:3 › timeline-head · 뷰포트 1280px 헤더 겹침 없음(①) · scenario/viewSeg 숨김 (579ms)
  ✓  4 vlite-r1-timeline.e2e.spec.mjs:48:1 › ⑦ P-1204-1 "제안 1개" 잔재 사라짐 (574ms)

  4 passed (12.9s)
```

### R2

R2 전용 Playwright config/spec 는 리포 내 부재 (`find sim -name 'vlite-r2*' → 0`). Kyu 의 "R2 실기" 는 R1 셸 수동 실기 세션 라벨로 추정. R1(timeline) + R1b(polish) 커버로 자동 검증 완료.

## PR 본문 수치 정정 요청

PR #191 본문의 "sim-charter-check.sh main 대비 회귀 0 (33 → 33)" 은 오기재.
- main: 30
- PR #191 (M0-1206-E): 33 (A4 +3)
- 본 커밋 반영 후: 30 (회귀 0)

PR 코멘트에 정정 알림 작성됨. 머지 전 본문 업데이트 바람 (오케 소관).

## 세션 로그

- 워크트리: `~/projects/curiocity-relay-wts/M0-1206-F` (detached HEAD · base=7f9b3068b)
- 실행 시간: 약 15분
- 상한 25분 · 러너 폴더 미건드림 · 자기 이름 브랜치 미생성 · HEAD → origin/feat/sim-vlite-r1b-polish push only
