M0-1207-E · PR #202 · charter 원인: 테스트 path ID P-01/P-02/P-03-fail 이 meros-pos-cd sim.config.json paths 항목과 충돌 (A4 위반 17건) · CI 초록 ✓

## 원인
`sim/core/store/__tests__/channel-path.test.mjs` 에서 테스트용 path ID 로 `P-01`, `P-02`, `P-03-fail` 을 사용했는데, 이 값들이 `sim/apps/meros-pos-cd/sim.config.json` 의 `paths[].id` (`P-01`~`P-06`) 와 정확히 일치해 sim-naming-check (A4) 가 17건 위반으로 집계됨.

main 대비 violation 증가: 30 → 47 (+17 A4).

## 수정
`sim/core/store/__tests__/channel-path.test.mjs` 의 테스트 path ID 를 어댑터 용어 목록에 없는 값으로 교체:
- `P-01` → `P-ck1`
- `P-02` → `P-ck2`
- `P-03-fail` → `P-ck-fail`
- `pathJson.name: 'Sell → 현금 결제 완료'` → `'channel-store save test'`

규칙 파일 수정·예외 추가 없음.

## 결과
로컬 `bash scripts/sim-charter-check.sh`: TOTAL 30 (A4=0, A5=30) = main 과 동일.
CI run 47700735054: `charter` pass · `dup-gate` pass.

## 커밋
`79bc4aa66c` fix(sim): M0-1207-E — charter A4 위반 수정 · 테스트 path ID 를 어댑터 용어 목록 외로 변경
