# G-S3 — 주문 화면 없이 바로 결제로 들어오면 영수증에 번호(#N)가 없음

## 증상

손님이 그냥 계산대에서 카드 갖다 댔는데 영수증을 보니까 주문 번호 줄이 아예 없어. #3 이런 게 나와야 하는데 빠져 있어. 어떤 손님은 나오고 어떤 손님은 안 나오는 것 같아.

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
