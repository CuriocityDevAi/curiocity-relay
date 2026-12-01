PR #520 APPROVE · 테스트 ✓15(off:6 on:9) · env 꺼짐 동치 ✓ · advance → CD 경과 ✓ · 헌장 A3/D2 ✓

## 리뷰 결론

**APPROVE** (GitHub 자기 PR 승인 불가 → COMMENT 타입으로 게시, PR #520 에 기록됨)

## 테스트 실행

워크트리: `/Users/kyu.lee/curiocity-live/storeport-wts/M2-1201-B-sim-clock`

```
# env OFF (SIM_CLOCK_MODE 없음)
PASS src/clock/__tests__/sim-clock.unit.spec.ts
  ✓ isSimActive() === false
  ✓ getNow() 가 실제 시각과 거의 같다 (100ms 오차 허용)
  ✓ advance/reset 는 꺼진 상태에서 오프셋 변경 없음
  ✓ route 함수가 sim off 시 404 를 반환한다
  ✓ CD 폴링 라우트가 실제 시각을 서비스에 전달한다 (sim off)
  ✓ loyalty 폴링 라우트가 실제 시각을 서비스에 전달한다 (sim off)
  Tests: 1 skipped, 6 passed

# SIM_CLOCK_MODE=tick
  ✓ isSimActive() === true
  ✓ advance(30_000) 후 getOffsetMs() === 30_000
  ✓ advance 후 phone-entry 창이 경과한 것으로 판정된다
  ✓ reset() 후 오프셋 0 으로 복귀
  ✓ route GET 가 현재 오프셋을 반환한다
  ✓ route POST advance 가 오프셋을 증가시킨다
  ✓ route POST reset 가 오프셋을 초기화한다
  ✓ advance(30s) 후 CD 폴링 라우트가 미래 시각을 서비스에 전달한다
  ✓ advance(30s) 후 loyalty 폴링 라우트가 미래 시각을 서비스에 전달한다
  Tests: 1 skipped, 9 passed

# 전체 (기존 회귀)
  Test Suites: 81 passed — Tests: 956 passed, 1 skipped — 신규 fail 0
```

## env 꺼짐 동치 확인 ✓

- `getNow()` = `new Date()` : 100ms 허용 테스트 통과
- `advance()` / `reset()` no-op 확인 — `_offsetMs` 항상 0 유지
- `__sim/clock` route 핸들러 404 반환 확인

## advance → CD 경과 확인 ✓

`advance(30_000)` 후 CD 폴링 라우트 테스트:
- `capturedNow.getTime() >= wallBefore + 29_500` 조건 통과 (500ms 오차 허용)
- `phone-entry` 창(BASE+20s)이 advance(30s) 후 경과 판정 확인

## 헌장 A3 / D2

| 항목 | 충족 여부 | 근거 |
|------|-----------|------|
| A3: 운영 거동 동일 + 증명 테스트 | ✓ | env OFF 테스트 6개 · 기존 956 tests fail 0 |
| D2: advance/reset/현재값 인터페이스 | ✓ | advance/reset/getNow/getOffsetMs + HTTP API 구현 및 테스트 완비 |

(specs/sim-platform-charter.md 파일 미존재 — "초안" 상태. A3/D2 요구사항은 task 프롬프트 명세에서 직접 평가)

## 비블로킹 지적 (머지 블로킹 없음)

`route.ts` 주석 "운영에서 존재 자체 불보임" — Medusa admin 미들웨어 JWT 처리로 인해 미인증 요청은 404 가 아닌 401 반환. 기능 문제 없으나 주석 정확도 개선 여지 있음.

## CI

GitHub CI 전체 green (ci-summary 코멘트 확인) · typecheck clean
