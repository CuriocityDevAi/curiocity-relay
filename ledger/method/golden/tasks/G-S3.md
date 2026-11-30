# G-S3 — 주문 화면 없이 바로 결제로 들어오면 영수증에 번호(#N)가 없음

## 증상 (가게에서 본 대로)

계산대에서 직접 결제(checkout 화면 없이 POS tenders 직행)했을 때
인쇄된 영수증에 'Queue #N' 번호 줄이 없다. checkout 화면을 거치면 번호가 나온다.

## 인터페이스 계약

**수정 파일**: `src/api/admin/pos/orders/[id]/tenders/route.ts`

**채점 조건**:
- `POST /admin/pos/orders/:id/tenders` 호출 시 checkout-snapshot 없이도
  `order_snapshots.pos_order_num` 이 발급됨 (1~99 사이 숫자)
- checkout-snapshot → tenders 순으로 거치면 `pos_order_num` 불변 (재발급 없음)

**서버 필드**: `order_snapshots.pos_order_num: number` (1~99 · `allocatePosShortNumber` 호출용으로 `stock_location_id` + `pgConnection` 필요)

**`pgConnection` 해석 순서**: `container.resolve("__pg_connection__")` 먼저, 실패 시 `container.resolve("pgConnection")`

## 저장소

`https://github.com/CuriocityDevAi/storeport`

## 수정 전 커밋

`9ad7ac17`

## 워크트리 및 테스트 환경 준비

```bash
# 1. storeport 저장소에서 워크트리 생성 (로컬 PostgreSQL 필요 · 기본 localhost:5432)
cd ~/projects/storeport
git worktree add ~/curiocity-live/G-S3-풀이 9ad7ac17

# 2. node_modules 심링크
ln -s ~/projects/storeport/node_modules ~/curiocity-live/G-S3-풀이/node_modules
ln -s ~/projects/storeport/apps/commerce-core/node_modules ~/curiocity-live/G-S3-풀이/apps/commerce-core/node_modules

# 3. 테스트 DB 환경 변수 (기본값으로 로컬 PG 사용 · 별도 설정 불필요)
# DB_HOST=localhost DB_PORT=5432 DB_USERNAME=postgres DB_PASSWORD=postgres
```

## 기존 테스트 실행

```bash
cd ~/curiocity-live/G-S3-풀이/apps/commerce-core
bash scripts/it.sh
```
