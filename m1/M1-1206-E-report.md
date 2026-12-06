M1-1206-E · PR #195 · 오늘 완료 = claims done 기준 ✓ · 12-06 실측 값 19

## 원인 분석

`collect-view.mjs`의 `doneTodayFromClaims` 계산이 `status/claims/*.json` 전체(M0/M1/M2 프롬프트 + R0 리뷰어 허브)를 합산.
- R0(리뷰어) 클레임 13개가 M* 프롬프트 19개에 더해져 32로 부풀었음
- 핵심 코드: `for (const claimData of claimsSource)` 루프에서 허브 구분 없이 `doneTodayFromClaims++`

## 12-06 실측 증거

```
M0-1206-B~H (done): 7개
M1-1206-A~D (done): 4개
M2-1206-A~H (done): 8개
  → 프롬프트 합계: 19 ✓

R0-1206-B~N (done): 13개
  → CI 잡 합계: 13
```

```
# 수정 후 tower --once 출력 (종료 코드 0)
tower  12/06/2026 23:34:12  ●진행 1  ■주의 0  ✔오늘 19+CI잡13  runner v8.8.3
오늘 완료 19 · CI 잡 13 (Enter 펼치기)
```

## 단위 테스트

```
$ node --test scripts/test/tower-m1-1206-e.test.mjs
# tests 7 / pass 7 / fail 0
```

테스트 커버 항목:
- REQ1: m* 허브 done → doneToday, r0 → ciJobsDoneToday 분리
- REQ2: started/blocked 제외
- REQ3: 어제(WIB) done 제외
- REQ4: 중복 ID 1회 집계
- REQ5: 렌더 헤더·섹션 표시 검증

기존 ci-watch-v2.test.mjs: 80/83 pass (T-Q1·T-W6 기존 실패 · T-K1 기댓값 갱신)

## 변경 파일

- `scripts/watch/collect-view.mjs`: `isPromptHub()` 추가 · sync/async 양쪽 분리 집계 · `ciJobsDoneToday` 반환
- `scripts/watch/render-v2.mjs`: 머리줄 `+CI잡M` · 섹션 `· CI 잡 M`
- `scripts/test/tower-m1-1206-e.test.mjs`: 신규 (7건)
- `scripts/test/ci-watch-v2.test.mjs`: T-K1 기댓값 갱신
- `specs/screens/tower.md`: CW-DONE 정의 갱신 + 이력 항목 추가

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/195 (MERGED 2026-12-06T16:36:28Z)
