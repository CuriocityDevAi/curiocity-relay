M2-1207-E · PR #209 · 연결 근거 원장 대사만 ✓ · R074 오연결 0 ✓ · 단계 1~9 ✓ · 리뷰 스피너 ✓ · 테스트 30/30

## 커밋

`e79860716` — `fix(tower): M2-1207-E 연결 근거 원장 대사 줄만 · 스피너 모든 진행 단계 · 재언급 N! · 단계 1~9`
PR #209 (`feat/tower-reqs-format`) 에 push 완료.

## 수정 내용

### 1. 연결 오류 수정 (`_extractReqRefs` / `extractReqRefsFromText`)

**문제**: 프롬프트 본문 전체에서 R번호를 추출 → 예시 표·본문 R번호까지 연결로 셈.
**수정**: 첫 10줄 중 `원장 대사:` 줄의 R번호만 추출.

검증 결과:
- R074: 연결 0건 ✓ (M2-1207-D가 R074 본문 예시에서 R074를 참조했으나 이제 무시됨)
- M2-1207-D reqRefs: `['R080', 'R081']` ✓ (원장 대사 `R080 · R081` 과 일치)
- R001: 연결 2건 (M0-1206-A, M0-1206-B) ✓ — 두 프롬프트 원장 대사 줄에 `R001` 명시

### 2. 스피너 모든 진행 단계 (`SPINNER_WAIT_STEPS` + `_spinnerActive`)

**문제**: 모든 `claimState=started` 에 스피너 → 큐 대기(step 1)·CI 대기(step 5) 도 회전.
**수정**: `SPINNER_WAIT_STEPS = new Set([1, 5])` 상수 도입. 대기 단계는 멈춤, 나머지 started 는 회전.

판정 표:
| stepNum | 상태 | 스피너 |
|---------|------|--------|
| 1 (큐) | started | 멈춤 |
| 2 (작업) | started | 회전 |
| 5 (CI대기) | started | 멈춤 |
| 6 (CI실행) | any | 무조건 회전 |
| 8 (리뷰) | started | 회전 |
| 9 (머지) | started | 회전 |

### 3. 단계 번호 1~9 범위 수정 (`_fmtStepStr`)

**문제**: isDone → `10(Done Xm)` 하드코딩 (범위 밖). stepNum null + started → `?(진행중)`.
**수정**:
- isDone: `stepNum`이 1~9 이면 그대로, 미상이면 `✓` → `9(Done 14m)` 형식
- null + started: `시작중`

### 4. 머리줄 재언급 N! (`renderHeader`)

**수정**: `🔴 ${redot}` → `재언급 ${redot}!`

## tower --once 캡처 (요구 구역)

```
─ 요구 (81건 · 미완 66 · 미발부 3 · 보류 4 · 재언급 12!)  [f] 분류: 전체 (1/9) · 원장 deea0b0 · 31분 전 ⚠ 원장 지연
  REQ(요청일)     PX  MT  PRMPT          CTGR       STEP                PR#      DESC
  마지막 발부 31분 전  대기: Kyu 1 · 결과 1 · 순서 1
  R001(12-01)  P0  2!  —              설계심     —                   —        자유 테스트 / 시나리오 테스트 두 모드
  R067(12-04)  P0      —              설계심     —                   —        경로 종료 버튼 · 종료 후 승인 · 화면만 …
  ...
  R074(12-07)  P0      —              설계심     —                   —        타임라인 = 화면 단위 박스(화면 바뀌면 →,…
  R078(12-07)  P0      —              설계심     —                   —        정답 값 확인 — 승인 때 화면 값을 정답지(…
  이관 범위: 2026-11-30 이후 · 이전 미이관 122
```

- R074 행: PRMPT = `—` ✓ (M2-1207-D 오연결 제거됨)
- R001 행: PRMPT = `—` (M0-1206-A/B 는 blocked/done 상태, 현재 진행 없음 → 대표 없음이 맞음)
- 머리줄: `재언급 12!` ✓ (🔴 이모지 없음)

R080/R081 은 P1·기타 분류로 상위 8줄에 미노출. 직접 연결 검증:
- `promptsByReqId.get('R080')` → `['M2-1207-D']` ✓
- `promptsByReqId.get('R074')` → `[]` ✓

## 테스트 결과

```
# tests 30
# pass 30
# fail 0
# duration_ms ~138ms
```

신규 테스트 케이스 (M2-1207-E, +12):
1. `extractReqRefsFromText — 원장 대사 줄만 연결` (3케이스)
2. `SPINNER_WAIT_STEPS — 대기 단계 목록` (2케이스)
3. `renderUnifiedReqRow — 스피너 모든 진행 단계` (4케이스: 리뷰·머지 회전, 큐·CI대기 멈춤)
4. `renderUnifiedReqRow — 단계 번호 1~9 범위` (3케이스: done→10 없음, stepNum null→✓, 시작중)
5. `renderReqsSection — 머리줄 재언급 N!` (1케이스)
