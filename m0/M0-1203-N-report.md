# M0-1203-N — #162 리뷰 리포트

#162 APPROVE · 실패 배지 ✓ · 정상 회귀 없음 ✓ · stale ✓

## PR 정보
- URL: https://github.com/CuriocityDevAi/curiocity-relay/pull/162
- 브랜치: fix/sim-pos-build-fail-visible
- 제목: fix(sim): 빌드 실패를 숨기지 않고 빨간 배지로 표시 (M3-1203-O)

## 리뷰 코멘트 링크
https://github.com/CuriocityDevAi/curiocity-relay/pull/162#pullrequestreview-PRR_kwDOTvdbA88AAAABb6SMnQ

(같은 계정이라 Approve 버튼 비활성 → COMMENT 이벤트로 제출)

## 실행 근거

단위 테스트 6/6 통과:
```
node --test scripts/__tests__/sim-build-fork.test.mjs
# pass 6 / fail 0 / duration_ms 99.9
```

변경 파일: scripts/__tests__/sim-build-fork.test.mjs · scripts/sim-boot.sh · scripts/sim-build-fork.mjs · sim/core/build/serve.mjs · sim/core/shell/app.js · sim/core/shell/index.html

## REQ 판정

| REQ | 항목 | 판정 |
|-----|------|------|
| 1 | 빌드 실패 → 빨간 배지 + 기동 계속 | ✓ |
| 2 | 정상 경로 초록 배지 회귀 없음 | ✓ |
| 3 | stale 계산 (dist sha ≠ origin/master → stale:true) | ✓ |
| 4 | 사이드카 없음 → 회색 "POS 빌드 정보 없음" | ✓ |
| 5 | app.js 변경 배지 블록 한정 | ✓ |

## 세부 근거

**REQ 1**: sim-build-fork.mjs per-lane try-catch — 실패 시 `{stale:true, error:errMsg}` 사이드카 작성 후 exit 1. sim-boot.sh `|| true` 제거 → `BUILD_EXIT` 캡처 후 경고만 출력하고 계속. serve.mjs `error` 필드 `/sim-config.json` 전달. app.js `isError=!!info.error` → `data-stale="true"` → 빨간 CSS.

**REQ 2**: 비-error 분기(`laneLabelText + ' fork@' + info.sha7`)는 기존 텍스트 그대로. `data-stale="false"` → 초록 유지.

**REQ 3**: 성공 경로 `distSha7 = originSha7` (캐시는 origin sha 로 키잉) → `stale: distSha7 !== originSha7 = false`. 실패 catch 블록 `stale: true` 하드코딩. 단위 테스트 #5(실패 레인 stale:true), #6(성공 경로 stale:false) 커버.

**REQ 4**: `buildBadges.length === 0 && buildSourceIds.length > 0` 조건 → `data-stale="unknown"` 회색 배지. index.html에 `.build-badge[data-stale="unknown"]` CSS 추가.

**REQ 5**: app.js diff 단일 헝크, ll.740–773 배지 블록에만 한정. 다른 함수·핸들러 무변경.

## 주의 사항

- 실 브라우저 스크린샷 미확인 (headless 환경 한계, PR 본문 명시됨)
- REQ 1 배지 텍스트 형식: 명세 `옛 빌드(<sha7>) 사용 중` vs 실제 `fork@{sha7} ✗ 빌드 실패 — 옛 빌드 사용 중` — sha7 위치 차이이나 정보 동일, 기능 충족
