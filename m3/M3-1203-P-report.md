# M3-1203-P Report

PR #164 · CD 자동 최신화 ✓ · 배지 ✓ · CD 영수증 번호 POS 와 일치 미검증 · 재빌드 생략 미검증

## 작업 내용

### 변경 파일 (commit b70ab85a3)
| 파일 | 변경 내용 |
|------|-----------|
| `sim/apps/meros-pos-cd/manifest.yaml` | `build_sources.cd` 레인 추가 (storeport origin/main · build_cwd=apps/customer-display · badge_label=storeport) |
| `sim/apps/meros-pos-cd/sim.config.json` | 동일 내용 JSON 형태로 추가 |
| `scripts/sim-build-fork.mjs` | `build_cwd` 옵션 지원 — 서브디렉토리 install/build · 서브 node_modules 심볼릭 |
| `sim/core/shell/app.js` | 배지 블록: `badge_label` 읽어 `fork@`/`storeport@` 결정 (하드코드 제거 A4) |
| `sim/apps/meros-pos-cd/__tests__/shell/shell.m3-1203-p.e2e.spec.mjs` | 어설션 3건 (CD 배지 형식·POS 배지 회귀·build_sources.cd 선언) |

### 설계 결정
- `build_cwd` 필드: 모노레포(storeport) 에서 `apps/customer-display` 처럼 서브디렉토리에서 빌드해야 하는 경우를 위한 범용 옵션. 없으면 기존 동작(루트) 그대로.
- `badge_label` 필드: 코어가 "fork"/"storeport" 를 판단하지 않고 매니페스트 선언만 읽음 (A4 준수).
- 미러 node_modules 심볼릭: `${local_mirror}/${build_cwd}/node_modules` → `${wt}/${build_cwd}/node_modules`. storeport customer-display 는 자체 `.pnpm` 가상 스토어를 가지므로 올바르게 해결.

## REQ 체크리스트
- [x] REQ 1: build_sources cd 레인 추가 (storeport origin/main · sha7 캐시 · 실패 시 빨간 배지)
- [x] REQ 2: 코어 스크립트 MEROS·레인 이름 하드코드 0 — badge_label·build_cwd 모두 매니페스트에서 읽음
- [x] REQ 3: 셸 머리 배지 `CD storeport@<sha7>` (POS 배지 옆)
- [ ] REQ 4: 실측(현금 1건 → CD 영수증 번호 POS 와 일치 · 재빌드 생략) — **미검증** (storeport 풀 기동 필요)

## 미검증 사유
실측(REQ 4)은 storeport 백엔드 완전 기동 + DB + 현금 거래 흐름이 필요하다. 로컬 단독 실행 환경이 아니므로 어설션 스펙(`shell.m3-1203-p.e2e.spec.mjs`) 동봉으로 대체한다.

## Node 구문 검사
```
scripts/sim-build-fork.mjs: OK
sim/core/shell/app.js: OK
```

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/164
