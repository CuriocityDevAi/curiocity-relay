M1-1207-D · PR #203 · 충돌 해소 ✓ · 기본 포트 8094/8095 ✓ · fork-ref ✓ · 테스트 6/6

## 작업 내용

- `origin/main` 리베이스 완료 (2커밋 · `feat/sim-try-app-refs` force push)
- 충돌 파일: `scripts/sim-try.sh`, `docs/ports.md`

### 충돌 해소 결과

**scripts/sim-try.sh**
- #200(main) `STOREPORT_PORT="${SIM_SP_PORT:-8094}"` / `SIM_PORT="${SIM_PORT:-8095}"` 유지
- #203 `FORK_REF=""` / `STOREPORT_REF=""` 초기화 추가
- 인자 없는 기동 → 8094/8095 fallback 동작

**docs/ports.md**
- 제목: `# 허브별 포트 배정표 (M1-1207-A)` 유지
- 두 섹션 모두 보존: `## 주입 방법`, `## 기존 port-map.txt 와의 관계` (#200), `## --fork-ref / --storeport-ref 사용법` (#203)

## 검증

- `STOREPORT_PORT="${SIM_SP_PORT:-8094}"` · `SIM_PORT="${SIM_PORT:-8095}"` 확인
- `FORK_REF` / `STOREPORT_REF` 파싱 로직 (`--fork-ref`, `--storeport-ref`) 확인
- `scripts/__tests__/sim-build-fork.test.mjs`: 6/6 pass
- force push: `work/M1-1207-D -> feat/sim-try-app-refs` 성공
