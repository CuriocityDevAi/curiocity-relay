PR #200 · 수정요청 · 차단 ✓ · 러너 자기 push 무영향 ✓ · 기본 포트 ✗ · 교체 절차 ✗

## 테스트
단위 테스트 17/17 pass (node --test scripts/__tests__/hub-runner-guards.test.mjs).

## REQ별 판정

### REQ 1 — 차단 래퍼 ✓ / 부분 수정요청
- `git push origin main` / `HEAD:main` 차단 ✓
- `gh pr merge` 차단 ✓
- 러너 execFileSync 직접 호출 → guard PATH 무관 · 러너 자신 push 무영향 ✓
- **수정요청**: `--force` 옵션을 목적지 무관하게 전면 차단. REQ spec "main 대상 force push 거절 / 브랜치 push·PR 생성은 통과" 위반. `git push --force origin feat/my-branch` 도 exit 1. → `--force AND main` 조합일 때만 차단하도록 수정 필요. 테스트(line 112)도 expect 변경 필요.

### REQ 2 — max-turns ✓
- 기본 150 · 왕복: 우선 · 상한 200 · pick 로그 표시 모두 정상.

### REQ 3 — M0 기본 sonnet ✓
- loadConfig 기본 'sonnet' · parseModelLine · pick 로그 model 표시 정상.

### REQ 3/4 — 포트 ✗

**sim-try.sh 기본값 오류 (수정 필요)**
- docs/ports.md: Kyu 슬롯 `SIM_SP_PORT=8094`
- sim-try.sh:34: `STOREPORT_PORT="${SIM_SP_PORT:-8093}"` → 8093 은 M0 슬롯
- Kyu 직접 실행 시 M0 storeport 포트 충돌. `:-8094` 로 수정 필요.
- SIM_PORT fallback 8095 는 맞음.

**sim-boot-storeport.sh 허용 목록 vs PORT_MAP 충돌 (PR #198)**
- PORT_MAP: m1=8090, m2=8091, m3=8092, r0=8089
- sim-boot-storeport.sh 허용: `8093|8094|8096|8097` (8095 명시적 거부)
- m1·m2·m3·r0 storeport 기동 불가 (exit 2)
- PR #198 이 sim-boot-storeport.sh 허용 목록 확장 작업 중 → 이 PR 단독 머지 시 해당 허브 전부 깨짐
- 충돌 지점: PR #200 PORT_MAP 추가 vs PR #198 허용 목록 확장. 선후 관계 정리 또는 이 PR 에 허용 목록 동시 확장 필요.

### REQ 4 — 아침 교체 절차 ✗ (필수 수정)
- PR 본문: `kill <PID>` → KeepAlive=true 로 launchd 가 30s 내 자동 재시작 → 소용없음
- PR 본문: `nohup node … &` 옵션 → launchd 외 별도 프로세스 생성 → 두 프로세스가 동일 큐 처리 충돌
- 올바른 절차: `git pull origin main` 후 `bash hub-runner-install.sh` 만으로 충분 (install.sh 안에서 launchctl bootout → bootstrap 처리)
- PR 본문 `kill <PID>` · `nohup` 경로 삭제 + launchd 기준 절차로 교체 필요

## GitHub 리뷰
PR #200 에 COMMENT 리뷰 + 인라인 코멘트 3건 작성 완료.
- sim-try.sh:34 — 포트 fallback 8093→8094
- hub-runner.mjs:120-126 — --force 전면 차단 수정 방법
- hub-runner.mjs:58-64 — PORT_MAP vs sim-boot-storeport.sh 충돌 선후 관계 명시
