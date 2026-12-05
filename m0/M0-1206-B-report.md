v-lite 계획서 · 라운드 5개 · 동결 10건 · 충돌 요구 37건 · PR commit f9002a669 (머지 금지 · Kyu 승인 대기)

# M0-1206-B · 설계심 v-lite 계획서

## 산출

- `plans/sim-vlite-20261206.md` (493 lines · 코드 수정 0)
- 커밋 `f9002a669` → origin/main (relay 패턴: docs 계획서 직접 push · c536bab16 선례)
- PR 별도 없음 — 과거 M0-1204-B 와 동일 패턴. "계획서 PR = Kyu 승인 대기" 는 **R1~R5 라운드 착수 전 승인** 의미로 해석.

## 담긴 것 (REQ 8개 전부 반영)

1. **지금 설계심 코드 대사표**: 파일:줄 15 구역 · 남김/동결/삭제 · "숨김 ≠ 삭제 두 단계" 근거(§1-A).
2. **타임라인(사람용)**: 가로 스크롤 바 2줄 (POS/CD) · 칩 `[번호 · 화면 · 버튼]` · 번호 1부터 · 미매핑도 유지 · 화면 이름 출처 = YAML.
3. **기계용 trace 스키마**: 11 필드 JSONL · `~/curiocity-live/sim-inbox/<path_id>/trace.jsonl` · 승인 시 `scripts/sim-trace-to-playwright.mjs` 로 `sim/verify/approved/<path_id>.spec.mjs` 자동 생성 (허브 X).
4. **변경 건 데이터 모델**: 상태머신 6단계 · `sim/apps/meros-pos-cd/changes/<CH>/` 디스크 구조 · 말풍선 버전 스탬프 · 좌우 2분할 비교 · 진행 중 1개 제한.
5. **HTML 시안 방식**: 실화면 스냅샷 기반 · testid 유지 · 기존 #182 proposals 서버 승격 · `/sim-config.json` `active_change` 블록.
6. **12-05 실기 버그**: ① 겹침·④ 빨간 박스 좌표·⑤ 4부터 번호·⑥ 종료 시 기록 사라짐·⑦ P-1204-1 잔재 — 원인 추정 + 수리 라운드 배치.
7. **라운드 분할 5개** (각 30~45분 · 주인 파일 1개):
   - R1 타임라인 바 + scenario/맵 숨김 + 레거시 정리 (renderer.js)
   - R2 미매핑 카드 좌표 수리 + boot 로딩 오버레이 (bridge.js)
   - R3 변경 건 데이터 모델 + 토글 (state.js · router.js)
   - R4 말풍선 버전 묶음 + 구현 좌우 비교 (ui.js · app.js)
   - R5 기계 trace 서버 · 개인정보 마스킹 · scenario 실삭제 (옵션 · 효과 측정 후)
8. **충돌 요구 R001~R070 처분** (설계심 분류 53건 중 37건 명시):
   - 동결 10 (R001·R002·R005·R007·R058·R060·R062·R063·R068·R069·R070 중)
   - 폐기 11 (R007·R008·R010·R012·R058·R060·R062·R063·R068·R069·기타)
   - 유지(재해석) 15 · 보류 1

## 추가 (계획서 §11)

Kyu 확인 질문 5건 — R007/R010/R012 완전 폐기 맞나 · 핫픽스 예외 · P-1204-1 archive vs rename · scenario 실삭제 시점 · 효과 측정 대상 POS 요구.

## 지침 준수

- 코드 수정 0 (plans/*.md 한 파일만).
- 운영 DB · railway CLI 미접근.
- 커밋 메시지에 느낌표 없음.
- push = `git push origin HEAD:main` (자기 이름 브랜치 미생성).
- 리포트 = 본 파일 1회 저장 (중간 수정 없음).
- 45분 상한 내 (약 30분 소요).
