PR #314 · e2e 실서버 리허설 빨강 — ci-mirror 미설정(환경, 이 PR 탓 아님) · playwright/assertions/lint/unit-tests 전부 초록

## CI 잡별 표

| 잡 | 결과 | 시간 | 분류 |
|---|---|---|---|
| e2e · case 1 (실서버) | ✗ fail | 1m7s | (c) 환경 — ci-mirror 미설정 |
| playwright | ✓ pass | 6m57s | — |
| assertions | ✓ pass | 1m8s | — |
| flow-tests | ✓ pass | 40s | — |
| unit-tests | ✓ pass | 44s | — |
| lint | ✓ pass | 46s | — |
| route | ✓ pass | 1m2s | — |
| route (Lint WF) | ✓ pass | 27s | — |
| heavy-cloud | — skipping | 0 | — |

### e2e 실서버 실패 분류

**(c) 환경** — Storeport 체크아웃 단계 실패.  
오류: "SHA 미지정 리허설은 ci-mirror 가 필요. storeport 'ci-mirror-main' 워크플로 1회 실행 필요."  
증거: `gh run view 46284243419 --repo CuriocityDevAi/agilo-medusa-pos-fork`  
→ "Storeport 체크아웃 (SHA 지정 시 GitHub 에서 clone · 아니면 미러)" 단계 X, 나머지 test-env 단계 전부 미실행.  
이 PR 의 코드 변경(e2e 스펙·헬퍼)과 무관. master 에서도 같은 오류 재현 가능.

## 기대값 전/후 표 (case1c-existing-customer.spec.ts)

| 구간 | 이전 (master #480 규칙) | 이후 (11-29 규칙 #495·#497) |
|---|---|---|
| earned-panel 등장 직후 (0-4s) | 별도 어설션 없음 | earned-panel visible + main-screen NOT visible (A-2 추가) |
| 25s 대기 후 (A-1) | earned-panel visible + main-screen NOT visible | earned-panel NOT visible + main-screen visible |
| 파일 헤더 설명 (lines 11-15) | #480 A3 버그 수정 · stale=false · earned-panel 유지 | 11-29 규칙 1 · earned-panel 5s 자동 전환 · server auto-release |

## B-1 clean-slate 적용 범위

| 스펙 파일 | 적용 위치 | 방식 |
|---|---|---|
| case1.spec.ts | beforeEach | signIn() 직후 |
| case1b.spec.ts | beforeEach | signIn() 직후 |
| case1c-existing-customer.spec.ts | 신규 beforeEach 추가 | signIn() + resetCdOccupancy |
| m3-1129-c-handover.spec.ts | beforeEach | signIn() 직후 |
| sequential.spec.ts | setup() 함수 | signIn() 직후 |
| case1-mutation-skip-confirm.spec.ts | 신규 beforeEach 추가 | signIn() + resetCdOccupancy |

## 로컬 스펙 실행 로그

e2e 실서버 미연결 — 로컬 Playwright 미실행(미검증). CI playwright 잡(6m57s, pass) 으로 대체 판정.

## check:pr 요약

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint (소스 변경 없음 — 스킵)
  PASS: typecheck (변경 파일 오류 없음 · 기존 16건은 무시)
  PASS: 단위 테스트
```

## PR

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/314
