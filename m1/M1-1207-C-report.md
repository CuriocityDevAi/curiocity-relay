# M1-1207-C 리포트 — sim-try --fork-ref / --storeport-ref 지원

**날짜**: 2026-12-07  
**담당**: M1 허브 (KyuuuLee)  
**브랜치**: `feat/sim-try-app-refs`  
**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/203

---

## 작업 요약

`sim-try.sh` 와 `sim-build-fork.mjs` 에 `--fork-ref <branch|sha>` / `--storeport-ref <branch|sha>` 인자를 추가해, M1·M2·M3 허브가 자신의 PR 브랜치를 설계심에서 직접 테스트할 수 있도록 함.

---

## REQ별 완료 현황

### REQ 1 — `sim-try.sh` 인자 추가 ✅

```bash
bash scripts/sim-try.sh main \
  --fork-ref fix/split-zero-and-qris-pending-msg \
  --sp-port 8090 --sim-port 8194
```

- `--fork-ref` / `--storeport-ref` 파싱 추가 (while loop case 문)
- `sim-build-fork.mjs` 에 그대로 전달
- storeport 기동 시 `--ref "origin/${_SP_REF_NORM}"` 오버라이드
- `origin/` 중복 방지 처리 포함

### REQ 2 — 캐시 키 = 실제 SHA · 로그 추가 ✅

`sim-build-fork.mjs`:
- `effectiveRef` → `git rev-parse` 로 실제 SHA 획득 (브랜치명 아님)
- `▶ 캐시 키: sha=<sha7> · 브랜치=<branch>` 로그
- `▶ 캐시 미스 — 빌드 시작 (branch@sha7)` / `▶ 빌드 완료 (N초)` 로그
- stdout `→ fd2` 리다이렉트 (expo 빌드 출력 eval 오염 버그 수정)

### REQ 3 — 기동 헤더 출력 ✅

```
  POS fork@913e80e (fix/split-zero-and-qris-pending-msg)
  server storeport@7f8564e (main)
```

`SIM_POS_BRANCH` / `SIM_CD_BRANCH` export 를 `sim-build-fork.mjs` 에서 출력, `sim-try.sh` 에서 소비.

### REQ 4 — 실측 스크린샷 ✅

**기동 커맨드**:
```bash
bash scripts/sim-try.sh main \
  --fork-ref fix/split-zero-and-qris-pending-msg \
  --sp-port 8090 --sim-port 8194
```

**결과**:
- storeport: `http://127.0.0.1:8090` (storeport@7f8564e)
- POS: `http://127.0.0.1:8194/pos/` (fork@913e80e = `fix/split-zero-and-qris-pending-msg`)
- sidecar: `~/.hub-runner/sim-build/p8194-fork.json` → `sha7: "913e80e"`

**Playwright 실측**:
- `cash-process disabled (amount=0): true`
- 스크린샷: `e2e/screenshots/M1-1207-C-split-zero-disabled.png`
- 버튼 클로즈업: `e2e/screenshots/M1-1207-C-split-zero-btn.png`

**JS 번들 확인** (fork-dist `913e80e`):
- CashTenderPanel: `disabled:R||e<=0` (= `disabled={insufficient || total <= 0}`)
- CardTenderPanel: `disabled:!S||e<=0` (= `disabled={!allValid || total <= 0}`)

### REQ 5 — `docs/ports.md` 사용법 3줄 ✅

`curiocity-relay/docs/ports.md` 신규 파일:
- 허브별 포트 배정표 (M1=8090/8194, M2=8091/8195, M3=8092/8196 등)
- `--fork-ref / --storeport-ref 사용법` 섹션 3줄

---

## 커밋 목록

| SHA | 메시지 |
|-----|--------|
| `de0c5ce` | feat(sim-try): M1-1207-C — --fork-ref / --storeport-ref 로 PR 브랜치 설계심 기동 |
| `e47be62` | fix(sim-build-fork): build/install stdout → fd2 로 리다이렉트 (eval 오염 버그 수정) |

---

## 발견된 버그 (수정 완료)

**eval 오염 버그**: `BUILD_EXPORTS="$(node sim-build-fork.mjs ...)"` 호출 시 expo 빌드의 stdout(progress 메시지)가 변수에 혼입 → `eval` 에서 "Web Bundled 2193ms" 를 셸 커맨드로 실행해 에러 발생.

수정: `sh(build_cmd, { stdio: ['ignore', 2, 2] })` — stdout 을 stderr fd(2)로 리다이렉트.

---

## 비고

- PR #200 이 소유한 `STOREPORT_PORT=8093` / `SIM_PORT=8095` 기본값 라인 미수정 (지시 준수)
- 스크린샷 스크립트: `scripts/m1-1207-c-split-zero-screenshot.mjs` (pos-m1 레포)
