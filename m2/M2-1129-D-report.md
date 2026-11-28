PASS · relay#84 · 사고 ①·② 모두 재발 방지

## PR
- **relay#84**: https://github.com/CuriocityDevAi/curiocity-relay/pull/84
- base=main · head=m2/M2-1129-D · runner-v8.3.7 → v8.3.8
- 머지 금지 (R0 → 오케가 Kyu 와 재시작 시점 조율 후 머지)

## 픽스처 3종 빨강 → 초록 로그

실제 사고 로그에서 추출한 pane 화면·리포트 파일 그대로.

**실행**: `node scripts/test/selftest-m2-1129-d-redgreen.mjs`

```
── 픽스처 ① 로그인 풀림 화면 (M1-1128-I) ────────────────────────────
  빨강(수정 전): detectLoginExpiryInScreen = null  → 러너가 60분 대기 (사고 ①)
  초록(수정 후): detectLoginExpiryInScreen = {"reason":"please-run-login","matched":"Please run /login"}   → 즉시 blocked + runner-pause.json

── 픽스처 ② Monitor 대기 화면 (M3-1129-C) ────────────────────────────
  빨강(수정 전): isPaneIdle = true  (true=idle) → /exit 조기 종료 (사고 ②)
  초록(수정 후): isPaneIdle = false (false=busy) → 세션 보존 · needs-proxy-land 보류

── 픽스처 ③ 중간 보고 리포트 (M2-1129-A) ──────────────────────────────
  빨강(수정 전): isReportFinal = true  → claim done (사고: 중간 파일을 착지로 오인)
  초록(수정 후): isReportFinal = false → 폴 계속 · 세션이 최종 리포트 쓸 때까지 대기
```

### 사용된 픽스처 파일 (실 사고 로그에서 추출)
- `scripts/test/fixtures/panes/m1-1128-i-login-expired.txt` — `~/.hub-runner/m1/M1-1128-I.log` 의 pane 캡처
- `scripts/test/fixtures/panes/m3-1129-c-monitor-wait.txt` — `~/.hub-runner/m3/M3-1129-C.log` 의 pane 캡처
- `scripts/test/fixtures/reports/m2-1129-a-intermediate.md` — `m2/M2-1129-A-report.md` 당시 파일

### 오탐 방지 음성 픽스처
- `panes/false-positive-401-hash.txt`: 커밋 해시 `f9c0ba5→4013435` 포함 화면 → login-expiry 미감지 (올바름)
- `panes/idle-done.txt`: 정상 idle 화면 → busy 로 오탐 안 함 (올바름)
- `reports/final-pass.md`: 정상 PASS 리포트 → final 판정 유지 (올바름)

## 단위 테스트 전체 결과

- `scripts/test/hub-runner-login-expiry.test.mjs` — 16/16 pass
- `scripts/test/hub-runner-landing-v2.test.mjs` — 9/9 pass (+2 신규)
- 전체 `scripts/test/hub-runner-*.test.mjs` 포함 209 케이스 pass · 신규 regression 0

사전에 확인한 3개 ci-watch-v2 테스트 실패는 base main 에서도 동일하게 발생하는 기존 이슈 (이 PR 과 무관).

## 요건 체크리스트

- [x] **REQ 1 · 로그인 풀림 즉시 감지**: `Please run /login` 또는 `authentication_error`+`401` 또는 `OAuth access token has been revoked` → 즉시 claim blocked + `status/runner-pause.json` 에 `reason=login-required` 기록. resets_at 없음 → 자동 해제 안 됨 → 모든 허브 큐 투입 중지 유지 (해제 = pause 파일 삭제).
- [x] **REQ 1 · 오탐 방지**: 커밋 해시 등에 우연히 들어간 단독 `401` 숫자로는 발동 X. `authentication_error` 토큰 AND `401` 조합 필요.
- [x] **REQ 2(a) · busy 판정 확장**: `to interrupt` 외 `thinking` · `N shells, N monitor` · `◼`/`◻` 도 busy.
- [x] **REQ 2(b) · 중간 보고 리포트 필터**: 첫 줄/상단 10줄 헤더에 `중간 보고`/`진행 중`/`in progress` → non-final. 본문 서술은 영향 없음.
- [x] **REQ 2(c) · `<ID>-progress.md` 제외 확인**: `hasReportAnyPath` 는 `<ID>-report.md` 파일명만 보므로 `<ID>-progress.md` 는 원래부터 제외됨 (변경 불필요).
- [x] **REQ 2(d) · needs-proxy-land pane busy 가드**: `await-remote` 상한 5m 넘어도 pane busy 면 proxy-land 보류 · 전체 60m timeout 까지 대기. M3-1129-C 픽스처로 busy 판정 확인.
- [x] **REQ 3 · selftest 빨강→초록**: `scripts/test/selftest-m2-1129-d-redgreen.mjs` + `hub-runner-login-expiry.test.mjs` (수정 전 로직 스텁 vs 수정 후 모듈 비교).
- [x] **REQ 4 · 버전 v8.3.8 · PR 본문에 적용 방법 + 안전 시점**: PR#84 본문에 수동 재시작 명령 + 안전 시점 판정 커맨드 포함.

## 적용 명령 (오케 시점 조율 후)

**자동 (머지 ≤ 10분 뒤 self-update)**:
- origin/main 변경 감지 → 모든 허브 idle 창 포착 → preflight 7종 통과 → symlink 교체 → `process.exit(0)` → launchd 가 v8.3.8 재기동.

**수동 (즉시)**:
```sh
# 모든 허브가 idle 인 시점에
launchctl kickstart -k gui/501/com.curiocity.hub-runner
```

**재시작 안전 시점 판정**:
```sh
ls ~/projects/curiocity-relay/status/claims/*.json 2>/dev/null \
  | xargs -I{} sh -c 'grep -l "\"state\": \"started\"" "{}"' \
  && echo "⚠️  started claim 있음 — 재시작 보류" \
  || echo "✓ 재시작 안전"
```

## 보존 요소 (regression 없음)

- 한도 감지 (v8.3.6 `detectUsageLimitInScreen`) — `onPoll` 에서 login-expiry 뒤에 그대로 실행
- "Add funds" 절대 선택 금지 — 기존 로직 변경 없음
- 60분 상한 · sleep gap 보정 (land-detect-v2) — `timeoutMs` · `sleepGapMultiplier` 유지
- 격리 리포트 수거 — 최종 리포트만 수거, 중간 리포트는 보류
- 모델 줄 파싱 (`parseModelLine`) — 변경 없음
- 정상 착지 감지 속도 — idle 화면은 기존과 동일 (추가 busy 토큰 미매치 시 idle)

## 변경 파일 목록

신규:
- `scripts/lib/login-expiry.mjs` (57 줄)
- `scripts/lib/pane-busy.mjs` (49 줄)
- `scripts/lib/report-final.mjs` (65 줄)
- `scripts/test/hub-runner-login-expiry.test.mjs` (189 줄 · 16 케이스)
- `scripts/test/selftest-m2-1129-d-redgreen.mjs` (53 줄)
- `scripts/test/fixtures/panes/{m1-1128-i-login-expired, m3-1129-c-monitor-wait, idle-done, false-positive-401-hash}.txt`
- `scripts/test/fixtures/reports/{m2-1129-a-intermediate, final-pass}.md`

수정:
- `scripts/hub-runner-v8.3.mjs` — 158 줄 추가 (v8.3.7 → v8.3.8 · 신규 import 3 · writeLoginRequiredPauseFile · onPoll/post-capture 2 분기 · isCollectedReportFinal · collectIsolatedReport 중간 skip · 4개 selftest CLI flag + preflight)
- `scripts/lib/land-detect-v2.mjs` — needs-proxy-land busy 가드 1 분기 추가
- `scripts/test/hub-runner-landing-v2.test.mjs` — +2 regression 테스트
