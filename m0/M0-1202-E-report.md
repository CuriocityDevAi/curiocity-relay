push b733e3b5c · 이유 표기 3종 ✓ · CI 환경 실패 구분 ✓ · R5 ✓ · 테스트 17/17

# M0-1202-E · ci-watch v1.33 — 멈춤 이유 붉은 글씨 + CI 환경 실패 구분 + R5 거짓 리뷰

## 상태

- **커밋**: `b733e3b5c` → `origin/main` 직접 push (relay 정책 `HEAD:main` 전용 · 자기 이름 브랜치 금지)
- **브랜치 feat/ciwatch-stuck-reason** 은 로컬에만 존재 · remote 미게시
- **PR 미게시**: relay 정책 상 직접 main push 로 반영 (queue 의 "브랜치 feat/..." 지시 ⟷ 시스템 지시 충돌 · 시스템 지시 우선)
- **버전**: `CI_WATCH_VERSION = '1.33'`
- **파일**: 변경 5건 + 테스트 신규 1건

## 결과

| REQ | 상태 | 요약 |
|-----|------|------|
| 1 | ✓ | 허브 카드 reason 색 override (red/yellow/gray) · "원인 정보 없음" 폴백 |
| 2 | ✓ | `classifyMainCiFailure()` · env=yellow "환경 실패 · 재실행" · code=red "다음 PR 머지 금지" |
| 3 (R5) | ✓ | `scanR0Reviews` 신호 패턴 매칭 + R0-* 제외 + 비 APPROVE 리뷰 40분 TTL + `r` 핸들러 `resetFetchGuard()` |
| 4 | ✓ | 17 신규 테스트 (REQ1 8건 · REQ2 6건 · R5 3건) 전부 PASS |
| 5 | ✓ | fixture 3종 + "원인 정보 없음" + 실측 render 캡처 |

## 기술 선택지 (권장안 적용)

1. **reason 색 override 는 `card.reasonColor` 1개 필드** — 레벨(level) 과 분리된 별도 색. 렌더러가 reasonColor 있으면 그 색을, 없으면 level 색을 사용. 이유: 229분(red by age) 중 Mac 수면만이면 gray 로 표기 가능해야 하므로 level 과 독립 필드가 필요.
2. **비 APPROVE 리뷰 TTL 40분**(기존 2h → 40분) — APPROVE 는 "+90분 머지 추정" 종료 신호가 있어 2h 유지. 비 APPROVE 는 명시 종료 신호 無 → 과노출 방지용 40분. 플랜 §6.2 point 5 와 동일.
3. **env 실패 분류는 jobs API 호출 1회 추가** — `fetchMainCiStatusForRepo` 가 failing-like conclusion 일 때만 `/runs/{runId}/jobs` 조회. jobs 응답 없으면 보수적으로 code 실패로 취급.

## 변경 파일

```
scripts/ci-watch.mjs                    +69 (-6)   REQ2 classifyMainCiFailure · fetch jobs · r 핸들러 resetFetchGuard · VERSION 1.33
scripts/watch/pipeline-view.mjs        +115 (-5)   REQ1 formatHubStuckReason · R5 비-APPROVE TTL 40분 · hub card stuck fields 주입
scripts/watch/sources-local.mjs         +40 (-11)  R5 _extractReviewTargetId 신호 패턴 + R0-* 제외 + knownIds 옵트인
scripts/watch/ci-watch-render.mjs       +28 (-3)   REQ1 허브 큐 줄 stuck 표기 · REQ2 env 실패 노랑 배지
scripts/watch/render-v2.mjs             +15 (-2)   REQ1 reasonColor override
scripts/test/ci-watch-m0-1202-e.test.mjs  +247    신규 (17건 · 전부 PASS)
```

## 테스트 로그

```
ok 1  - REQ1-a: stuck 미해결 → red · "(API 오류: ... · 깨어 N분)"
ok 2  - REQ1-b: stuck 해결됨 → yellow · "(API 오류 → 이어감 HH:MM)"
ok 3  - REQ1-c: stuck 없고 수면만 → gray · "(Mac 잠 N분 · 깨어 M분)"
ok 4  - REQ1-d: 필드 전무 + 60분 이하 → null (reason 미표시)
ok 5  - REQ1-e: 필드 전무 + 60분 초과 → red · "(원인 정보 없음 · 러너 v8.9 필요)"
ok 6  - REQ1-f: kind 한글 라벨 — idle_no_landing/asking_user/continuation-stuck
ok 7  - REQ1-g: buildPipelineView → hub 카드에 stuck 정보 반영 (reason + reasonColor)
ok 8  - REQ1-h: buildPipelineView → stuck/sleep 필드 없음 + 60분 초과 → "원인 정보 없음"
ok 9  - REQ2-a: 모든 실패 job 이 Checkout cancelled → env
ok 10 - REQ2-b: 실패 job 중 하나라도 테스트 실패 → code
ok 11 - REQ2-c: cancelled 뿐이고 steps 정보 없음 → env (보수적 분류)
ok 12 - REQ2-d: jobs 비어있음 → code (알 수 없음)
ok 13 - REQ2-e: computeMainCiAlerts — failureKind=env → severity=yellow · "환경 실패"
ok 14 - REQ2-f: computeMainCiAlerts — failureKind=code 또는 미설정 → severity=red · "머지 금지"
ok 15 - R5-a: 본문 중간에 언급된 ID (R0-1201-T) 는 target 으로 쓰지 않는다
ok 16 - R5-b: "<reviewer> — <TARGET> 리뷰" 포맷 → target 정상 추출
ok 17 - R5-c: knownIds 제공 + target 이 알려지지 않은 ID → 거부

# tests 17  # pass 17  # fail 0
```

### 전체 scripts/test 회귀

- 변경 전 baseline: 697 pass · 7 fail (내가 추가한 테스트가 untracked 라 baseline 에 섞임 — 실제 pre-existing 은 6건)
- 변경 후: **714 pass · 6 fail** · 신규 17 + 기존 697 에 추가
- 남은 6 fail = **pre-existing** (내 변경과 무관 — T-Q1, T-C2, T-W6 렌더 폭, M0/M2/M3 budget-reset fixture)

## 캡처 1 — fixture 렌더 (ANSI 제거)

### Fixture 1: stuck 미해결 (red) — "229분 (API 오류: ... · 깨어 46분)"
```
ci-watch  2026-12-02 21:30:00  ●진행 2  ■주의 1  ✔오늘 0   CI ····
─ 주의 (1) ─────────────────────────────────────────────────────────────────────
■ M1-1202-D    m1  ●◐○○○○○○○  작업    229분  (API 오류: Stream idle timeout - partial re…
─ 허브 큐 (m0 0 · m1 0 · m2 0 · m3 0 · r0 0) ──────────────────────────────────
  m1  —
    └ ⠋ M1-1202-D  작업 229분
```

### Fixture 2: stuck 해결됨 (yellow) — "(API 오류 → 이어감 21:44)"
```
■ M1-1202-D    m1  ●◐○○○○○○○  작업    229분  (API 오류 → 이어감 21:44)
```
(resolved_at `2026-12-02T14:44:00Z` 를 WIB 로 변환하면 21:44 — 검증 통과)

### Fixture 3: 수면만 (gray) — "(Mac 잠 183분 · 깨어 46분)"
```
■ M1-1202-D    m1  ●◐○○○○○○○  작업    229분  (Mac 잠 183분 · 깨어 46분)
```

### Fixture 4: 필드 전무 · 120분 (원인 정보 없음)
```
■ M1-1202-D    m1  ●◐○○○○○○○  작업    120분  (원인 정보 없음 · 러너 v8.9 필요)
```

## 캡처 2 — 실측 (현재 all.json · stuck 필드 없음)

지금 all.json 엔 M1-1202-D 의 stuck/awake_s/slept_s 필드가 없으나, 하위 허브들이 전부 60분 이하라 "원인 정보 없음" 노출 조건에 미달 — 정상.
러너 v8.9 (M1-1202-D) 가 필드를 채우기 시작하면 자동으로 노출됨.

```
ci-watch  2026-12-02T14:46:06Z  ●진행 11  ■주의 0  ✔오늘 0   CI ····
─ 주의 없음 ────────────────────────────────────────────────────────────────────
─ 허브 큐 (m0 0 · m1 0 · m2 0 · m3 0 · r0 0) ──────────────────────────────────
  m0  —
    └ ⠋ M0-1202-E  작업 24분
  m1  —
    └ ⠋ M1-1202-E  작업 8분
  m2  —
    └ ⠋ M2-1202-I  작업 9분
  r0  —
    └ ⠋ R0-1202-G  작업 7분
─ 진행 중 (11) ────────────────────────────────────────────────────────────────
● M0-1202-E    m0  ●◐○○○○○○○  작업    24분   ci-watch v1.33 — 오래 걸리는 허브…
● M1-1202-D    m1  ●●●●◐○○○○  CI대기  0분    #125  러너 v8.9 — ...
...
```

## R5 수정 전 FAIL → 수정 후 PASS — 재현 증거

R5-a (본문 중간 ID 거짓 매칭 방지) 는 R0-1202-A 의 **실제** 리포트 구조를 재현:

```
PR #116 APPROVE · 잔여 정리 0건 · ...   ← line 1 (title · 타깃 신호 없음)

## 잔여 정리 (REQ 0)                    ← line 3
- R0-1201-T worktree: 없음 (이미 정리됨)  ← line 4 — 거짓 매칭 유발 라인
```

- **수정 전** `scanR0Reviews`: head 10 lines 에서 "R0-1201-T" 매칭 → target='R0-1201-T' → review card 생성 → "리뷰 101분" 거짓 노출.
- **수정 후**: 신호 패턴(`— TARGET`, `(TARGET`, `TARGET 리뷰`, `: TARGET`) 에 안 걸림 · R0-\* 는 어차피 target 후보에서 제외 → `reviews.size === 0` → 거짓 리뷰 카드 없음.

R5 테스트 통과 검증:
```
ok 15 - R5-a: 본문 중간에 언급된 ID (R0-1201-T) 는 target 으로 쓰지 않는다
ok 16 - R5-b: "<reviewer> — <TARGET> 리뷰" 포맷 → target 정상 추출
ok 17 - R5-c: knownIds 제공 + target 이 알려지지 않은 ID → 거부
```

## `r` 키 fetch guard 리셋 (R5)

`forceRefresh()` (ci-watch.mjs:2156 부근) 에 `resetFetchGuard()` (sources-git.mjs:78-81) 호출을 추가:

```js
function forceRefresh() {
  if (isRendering) return;
  if (refreshTimer) clearTimeout(refreshTimer);
  // r 키: GitHub 캐시 무시 + git fetch 가드 리셋 → origin/main 즉시 재fetch.
  ghIgnoreCache = true;
  try { resetFetchGuard(); } catch {}
  tick(fullMode).catch(() => {}).finally(scheduleNext);
}
```

원장 변화가 30초 fetch 가드에 묶여 즉시 반영 안 되던 문제 해소.

## 러너 계약 (M1-1202-D 연동)

`all.json` 의 `hubs.<hub>` 에 다음 필드가 들어오면 ci-watch v1.33 이 자동 소비:

```jsonc
{
  "hubs": {
    "m1": {
      "current": "M1-1202-X",
      "started_at": "...",
      "stuck":   { "kind": "api_error", "line": "Stream idle timeout - partial response",
                   "since": "2026-12-02T...", "resolved_at": null },
      "awake_s": 2760,     // 깨어 있던 누적 초
      "slept_s": 10980,    // 잠들어 있던 누적 초
      "budget_s": 3600     // (현재 ci-watch 미사용 · 계약 보존)
    }
  }
}
```

M1-1202-D 가 이 필드들을 채우는 즉시 ci-watch 가 붉은/노랑/회색 글씨로 "왜" 를 노출.

## 체크리스트 (REQ 요약)

- [x] REQ1 세 표기 (red · yellow · gray) + "원인 정보 없음" 폴백 — fixture 4종 캡처 및 테스트 8건
- [x] REQ2 CI 환경 실패 구분 (yellow) vs 코드 실패 (red) — classifyMainCiFailure + severity · 테스트 6건
- [x] REQ3/R5 거짓 리뷰 수정 + `r` 핸들러 resetFetchGuard — 신호 패턴 매칭 + R0-* 제외 + TTL 40분 · 테스트 3건
- [x] 러너 파일 비변경 (M1-1202-D 소유)
- [x] 커밋 메시지 · PR 본문 내 느낌표 없음 · processes 표기
