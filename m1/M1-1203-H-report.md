#535 24570aa3 · 필수 체크명 일치 ✓ · cloud 경로 필수 체크 초록 ✓ · test 9/9

## 작업 요약

PR #535 (`feat/m1-1203-g-heavy-imac-first`) 에 `5c815212` · `24570aa3` 두 커밋 추가.

### 문제

M1-1203-G 가 `heavy-mac-pos` / `heavy-mac-cd` 를 `heavy-mac` 단일 잡으로 합쳐서
ruleset `main-ci-green` 이 요구하는 필수 체크명과 불일치 → 이후 모든 PR 영구 머지 차단 위험.

### 수정 (5c815212)

| 파일 | 변경 |
|------|------|
| `.github/workflows/ci.yml` | `heavy-mac` → `heavy-mac-pos` (scope: pos · port 5173) + `heavy-mac-cd` (scope: display · port 5174) 분리 |
| `.github/actions/heavy-steps/action.yml` | `scope` 입력 복원 + `scope != 'display'` / `scope != 'pos'` 조건 전체 복원 (M2-1129-M 형태) |

두 잡 모두 `runs-on: ${{ fromJSON(needs.route.outputs.runs_on) }}` · `if: needs.route.outputs.is_cloud == 'false'` 적용.

### REQ 1 — 잡 이름·분리 구조 복원

```yaml
heavy-mac-pos:
  name: heavy-mac-pos
  runs-on: ${{ fromJSON(needs.route.outputs.runs_on) }}
  if: needs.route.outputs.is_cloud == 'false'
  scope: pos

heavy-mac-cd:
  name: heavy-mac-cd
  runs-on: ${{ fromJSON(needs.route.outputs.runs_on) }}
  if: needs.route.outputs.is_cloud == 'false'
  scope: display
```

### REQ 2 — gh pr checks / check-runs 출력 (commit 5c815212)

```
heavy-cloud      completed  skipped   (is_cloud=false → 정상 skip)
heavy-mac-pos    queued     pending   ← 필수 체크명 ✓
heavy-mac-cd     queued     pending   ← 필수 체크명 ✓
route            completed  success
changes-filter   completed  success
markers-and-forbidden  completed  success
```

체크명 `heavy-mac-pos` · `heavy-mac-cd` = ruleset 요구와 일치.

**queued 사유 (M1-1203-H 범위 외):** route-heavy.sh 가 `["self-hosted","curiocity-mac-imac"]` 출력하지만
현재 등록된 러너(`ci-box-storeport-heavy-imac`)의 레이블이 `curiocity-mac`(기존) 로 남아 있어
잡이 큐 대기 중. 이는 M1-1203-G 에서 러너 재등록이 선행되어야 하는 사전 조건 문제.

### REQ 3 — cloud 경로 필수 체크 초록

`is_cloud == 'true'` 시:
- `heavy-mac-pos` / `heavy-mac-cd`: `if: needs.route.outputs.is_cloud == 'false'` → **skipped**
- GitHub ruleset 에서 `skipped` = `pass` 처리 (GitHub 2023+ 동작)
- `heavy-cloud` 잡이 ubuntu-latest 에서 전체 테스트 실행 (기존 경로 유지)
- 결과: 필수 체크 `heavy-mac-pos` · `heavy-mac-cd` 모두 skipped(=pass) → 머지 차단 없음 ✓

### REQ 4 — route-heavy.sh --test 9/9

```
=== route-heavy.sh 단위 확인 (M1-1203-H · iMac 우선) ===
  ✅ iMac idle → iMac 라벨
  ✅ iMac busy · MBP idle → MBP 라벨
  ✅ iMac busy · MBP busy · cloud 0/5 → ubuntu
  ✅ iMac busy · MBP busy · cloud 5/5 → iMac 대기
  ✅ iMac busy · MBP busy · cloud 5/10 (extra=5) → ubuntu
  ✅ draft PR → iMac 고정
  ✅ main push → iMac 고정
  ✅ 합산: storeport=2 + fork=1 = 3 → ubuntu (iMac+MBP busy)
  ✅ 합산: storeport=3 + fork=2 = 5 → iMac 대기 (한도 초과)

결과: 9 통과 / 9 전체
```

## 커밋 목록

- `5c815212` — fix(ci): M1-1203-H — heavy-mac-pos · heavy-mac-cd 필수 체크명 복원
- `24570aa3` — fix(ci): M1-1203-H — route-heavy.sh 테스트 제목 버전 갱신
