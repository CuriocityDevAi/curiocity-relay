fork#328 APPROVE · storeport#517 APPROVE · fork#329 APPROVE · 겹침 없음 · e2e 건2 빨강(pre-existing · fork#328·#329 머지 후 해소 예상)

# R0-1130-AD 리뷰 보고서

## 대상 PR

| PR | 변경 파일 | 판정 |
|---|---|---|
| fork#328 (M0-1130-AC) | `scripts/start-test-env.sh` | APPROVE |
| storeport#517 (M2-1130-Z) | `.github/workflows/ci-mirror-main.yml` | APPROVE |
| fork#329 (M2-1130-Z) | `.github/workflows/e2e-cd-pos.yml` | APPROVE |

## fork#328 · CD dist 재빌드 (scripts/start-test-env.sh)

- `start_cd()` 함수에서 `cd "$cd_dir"` (= `$STOREPORT_PATH/apps/customer-display`) 뒤에 `find app src`·`dist/index.html` 참조 → 경로 정확
- staleness 조건 = `find … -newer dist/index.html -print -quit` (mtime 기반 정밀 체크) → 소스 미변경 시 재빌드 없음(전체 재빌드 아님)
- 세 케이스(no dist / CD_REBUILD=1 / stale) 로그 출력으로 디버깅 용이
- 의도 외 변경 없음
- **CI**: e2e case 1 fail = PR path filter 미매칭 + curiocity-mac-fork(KyuLee) pnpm corepack pre-existing 이슈, 본 PR 변경과 무관. assertions/flow-tests/playwright/unit-tests/lint 모두 pass ✅
- **코멘트**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/328#issuecomment-7281977317

## storeport#517 · ci-mirror-main matrix (.github/workflows/ci-mirror-main.yml)

- `matrix.runner: [curiocity-mac, curiocity-mac-fork]` → 양쪽 러너 각자 `$HOME/ci-mirror/storeport` 독립 갱신
- `fail-fast: false` → 한 러너 실패가 다른 러너 잡 취소 안 함
- concurrency `ci-mirror-main` / `cancel-in-progress: false` → 별도 workflow run 직렬화(같은 run 내 matrix 잡 간 충돌 없음)
- 의도 외 변경 없음
- **CI (run 46439972114)**: curiocity-mac mirror pass ✅ / curiocity-mac-fork mirror queued ⏳ (iMac 러너 다른 잡 처리 중, 완료 후 pass 예상), 나머지 모두 pass ✅
- 소견: fork#329 본문이 "storeport#516" 참조 → 실제 번호는 #517 (코드 무영향, 문서 수정 권장)
- **코멘트**: https://github.com/CuriocityDevAi/storeport/pull/517#issuecomment-7281982633

## fork#329 · 미러 SHA 가드 (.github/workflows/e2e-cd-pos.yml)

- SHA guard: `git ls-remote`로 storeport main HEAD 확인, mirror SHA 파일과 비교, 불일치 시 `::error::` + exit 1
- run 46439412222 (kyu.lee/MBP 러너) 로그 확인:
  ```
  미러 SHA = main HEAD 0677c4beeaacefa8ac66167893e0304c15cbbaa7
  storeport 미러 사용: /Users/kyu.lee/ci-mirror/storeport
  ```
  → SHA 가드 정상 실행, 미러 최신 ✅
- `git ls-remote` 실패 시 main_sha 빈 문자열 → 가드 비활성(fail-safe, 기존 동작 유지) — 허용 가능
- **CI**: e2e 5건 fail (pre-existing CD bundle staleness — `isCdSnapshotReleased` 구 번들 미반영, storeport#514 패치가 dist 에 미반영) → fork#328 머지 후 해소 예정
- iMac(curiocity-mac-fork/KyuLee) 러너에서의 "미러 SHA = main HEAD" 출력: storeport#517 `curiocity-mac-fork` 잡 완료 후 iMac 미러 갱신된 뒤 다음 e2e trigger 에서 확인 가능
- 본문 오기: "storeport#516" → 실제 #517 (코드 무영향)
- **코멘트**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/329#issuecomment-7281992125

## 겹침 분석

| | fork#328 | storeport#517 | fork#329 |
|---|---|---|---|
| 레포 | agilo-medusa-pos-fork | storeport | agilo-medusa-pos-fork |
| 파일 | scripts/start-test-env.sh | .github/workflows/ci-mirror-main.yml | .github/workflows/e2e-cd-pos.yml |

→ **겹침 없음**. 세 PR 모두 다른 파일 변경, 순서 충돌 없음.

## 권장 머지 순서

1. storeport#517 (curiocity-mac-fork 잡 완료 후) → iMac 미러 갱신
2. fork#328 → 다음 e2e 에서 stale dist 감지 → CD 재빌드
3. fork#329 → iMac SHA 가드 활성화

## e2e 현황

- fork#328 CI: e2e 미트리거(path filter) · pre-existing pnpm 이슈
- fork#329 CI: 5건 fail (pre-existing, CD bundle staleness) · SHA 가드 MBP 러너에서 pass ✅
- iMac(curiocity-mac-fork) 에서 "미러 SHA = main HEAD" 라인: storeport#517 큐 완료 후 확인 필요 → **대기**
