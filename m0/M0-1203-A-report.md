#138 커밋 15b7caa72 · fixtures 공통 제거 ✓ · GrowNest 출처 https://github.com/CuriocityDevAi/grownest · P-6 등록 차단 ✓

## 작업 요약

- **브랜치**: `docs/sim-platform-v1` (PR #138)
- **커밋**: `15b7caa72`
- **파일**: `plans/sim-platform-v1-20261203.md` 1개 (51 추가 / 55 삭제)

## 변경 항목

| REQ | 내용 | 결과 |
|---|---|---|
| 1 | §2.2 `fixtures` 공통 스키마 제거 → `app_fixtures` 앱 전용 블록으로 (커머스 개념 누수 차단 · 코어 비해석) | ✓ |
| 2 | §2.3 GrowNest 모의 정정: React 18+Vite 4+Express(server.cjs)+Postgres · 부모/아이 화면 · 미션·활동 기록 · 통화/지역/매장 없음 (출처: CuriocityDevAi/grownest README·package.json 직접 확인) | ✓ |
| 3 | §3.2 P-6 재정의: `sim-schema-check` 등록 단계 차단 — 앱 id·이름표 키·경로 겹침 시 실패 · 코어 앱 이름 0 · 차단 전 meros/sample-toy 겹침 1회 정리 선행 | ✓ |
| 4 | §7 질문 3개 → Kyu 결정(12-03) 표로 교체 · 계획 전체 다른 앱 예시 사실 점검 | ✓ |
| 5 | 헤더에 재발방지 1줄("다른 앱을 예로 들 땐 그 앱 리포·원장을 먼저 확인하고 출처를 적는다.") 추가 | ✓ |

## 연쇄 정합 수정

- §2.4 `fixtures.store.*` → `app_fixtures.store.*`
- §1.2 행 9 `fixtures.region.currency` → `app_fixtures.region.value`
- §3.3 겹침 표 P-6·P-7 항목 갱신
- §8 체크리스트 "Kyu 질문 3개" → "Kyu 결정(12-03) 표 3개" 갱신
- P-7 `grownest-pp-tp-mock` → `grownest-parent-child-mock` (§2.3 정정 반영)
