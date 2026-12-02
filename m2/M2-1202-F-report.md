PR #120 · 원인 = `medusa db:migrate` 가 `apps/commerce-core/src/migration-scripts/initial-data-seed.ts` 자동 실행 → EUR 리전 삽입 → `ensureBaseSeed` 는 regions[0](EUR) 재사용 → bootstrap `/admin/regions?limit=1` 이 EUR region_id 를 POS 에 주입 · 실제 설정과 같은 길 ✓ · 삭제 우회 0 ✓ · 살린 커밋 1 / 버린 4 · Points +Rp 25,000 · verify 36/36

## 지시 재확인
- R029·R031(S1·S4 · reqs.jsonl) · Kyu 17:23 "설정 화면에서 그냥 IDR 선택하면 되는데 왜 60분을 도는지"
- M3-1202-B timeout 60m(`feat/sim-s4-idr-seed` 5커밋) · 헌장 A1(진짜 앱과 같게) · 실측 증거 관문

## 진단 (한 줄)
`medusa db:migrate` → `migration-scripts/initial-data-seed.ts` 자동 실행 → EUR 리전·EUR/USD 기본 상품 삽입 → `ensureBaseSeed()` 는 기존 `regions[0]`=EUR 를 반환(IDR 신규 X) → `sim-boot-storeport.sh` 의 `/admin/regions?limit=1` 이 EUR region_id 를 POS bootstrap 에 주입 → POS 가 EUR 기준으로 시작. M3 는 EUR 리전·기본 상품을 **하드 삭제** 하는 우회로 60분 삽질 (운영 DB 와 괴리 · 헌장 A1 위배).

## 고침 (최소 수정 · 삭제 우회 0)

### 살린 커밋 (1/5)
- `a9c79ce3b` **feat(sim): IDR 매장형 상품 4종 seed 추가 (R-S4-1)**
  - `sim/apps/meros-pos-cd/seed/idr-seed.ts` (신규)
  - Americano Rp 25,000 · Croissant Rp 32,000 · Club Sandwich Rp 45,000 · Air Mineral Rp 15,000
  - `scripts/sim-boot-storeport.sh` `--seed-src` 인자 추가, 기본 seed → idr-seed.ts
  - `sim/apps/meros-pos-cd/manifest.yaml` seed 주석 교체

### 신규 커밋 (M2-1202-F 추가)
- **fix(sim): medusa db:migrate --skip-scripts — EUR 리전 자동 seed 차단 (M2-1202-F)**
  - `scripts/sim-boot-storeport.sh` 의 `medusa db:migrate` → `medusa db:migrate --skip-scripts`
  - 운영 DB 와 같은 "깨끗한 DB" 상태로 시작 (헌장 A1) · initial-data-seed.ts 미실행 · `ensureBaseSeed` 가 IDR 리전 신규 생성

### 버린 커밋 (4/5)
| SHA | 메시지 | 버린 이유 |
|-----|--------|-----------|
| `ab6197b20` | 기본 상품 draft 전환 추가 | --skip-scripts 로 기본 상품 자체가 안 심어지므로 불필요 |
| `751950bb8` | updateProducts 셀렉터 형식 수정 | 위 draft 전환 패치 — 원 커밋 버리면 불필요 |
| `5fa93d385` | 기본 상품 hard-delete | **운영 DB 와 괴리 · 헌장 A1 위배** |
| `7ac6fecc1` | EUR 리전 삭제 → IDR 리전 생성 | **운영 DB 와 괴리 · 헌장 A1 위배** · --skip-scripts 로 EUR 가 애초에 안 심어짐 |

## 실측 (sim-try.sh feat/sim-s4-idr-v2 · 1회)
- 환경: ports 8093/8095 free (M3 V-0 LISTEN 없음 — 대기 불요) · ref=origin/main (sha 6502477)
- storeport READY 포트 8093 ✓ · sim shell 8095 ✓
- `/admin/regions`: **1개 = Test Region · currency=idr** · **EUR 없음** ✓
- `/admin/products`: 4개 모두 IDR 가격 (Americano 25000 · Croissant 32000 · Club Sandwich 45000 · Air Mineral 15000) ✓
- CD 결제 화면 "Rp 25.000" 표시 ✓
  - 스샷: `~/curiocity-live/verify/2026-12-02T10-34-44/07-B-04-cash-payment.png`
- verify **36/36 ✓** (14 Playwright tests · 2.1m 통과) · summary: `~/curiocity-live/verify/2026-12-02T10-34-44/summary.md`

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/120
- 브랜치: `feat/sim-s4-idr-v2` (origin/main + 2커밋)
- **머지 금지** · 실측 증거 관문 통과 후 Kyu 리뷰 대기

## 범위 준수
- 건드린 파일: `scripts/sim-boot-storeport.sh` · `sim/apps/meros-pos-cd/manifest.yaml` · `sim/apps/meros-pos-cd/seed/idr-seed.ts`
- **코어 `sim/core/**` 무수정 ✓**
- 서버 1회 띄우고 종료 (매 수정마다 재기동 금지) ✓
