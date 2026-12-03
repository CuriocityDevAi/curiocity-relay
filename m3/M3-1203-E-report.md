#148 e7bdc9e · 어댑터 앱 이름 0 ✓ · sim-try READY ✓ · 상품 10/10 ✓

## 변경 내역

- `scripts/sim-boot-storeport.sh:146` `meros-pos-cd` → `${SIM_APP_ID}` (어댑터 하드코드 0)
- `scripts/sim-try.sh` storeport 기동 직전 `export SIM_APP_ID="${SIM_APP_ID:-meros-pos-cd}"` 추가 (직접 호출 경로 기본값 1곳)

## grep 결과 (기존 허용 줄 외 0)

```
5:# 데이터 출처 결정·fallback·region 선택 규약은 sim/apps/meros-pos-cd/manifest.yaml
396:  SEED_SRC="${SEED_SRC_OVERRIDE:-${SCRIPT_DIR}/../sim/apps/meros-pos-cd/seed/idr-seed.ts}"
```

line 5 주석, line 396 SEED_SRC(OVERRIDE 가능) — 기존 허용 줄. line 146 앱 이름 제거 완료.

## sim-try.sh 실행 결과

- data source mode: devdb_copy (DB 복사 배지 ✓)
- 복원 단언: 상품 10/10 · 지역 2/2 ✓
- READY 8093 fe5f828 ✓
- 설계심 서버 기동 포트 8095 ✓
