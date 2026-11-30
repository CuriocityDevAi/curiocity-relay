# G-S2 — 번호 먼저 입력하고 결제하면 적립금이 쌓이지 않음

## 증상

손님이 번호를 먼저 넣고 OK 눌렀는데 QRIS로 결제하고 나서 보니까 적립금이 하나도 안 쌓였어. +Rp 0 으로 나와. 번호 없이 결제하면 괜찮은데 왜 번호 먼저 넣으면 안 되는 거야.

## 저장소

`https://github.com/CuriocityDevAi/storeport`

## 수정 전 커밋

`c0cbbd33`

## 워크트리 및 테스트 환경 준비

```bash
# 1. storeport 저장소에서 워크트리 생성
cd ~/projects/storeport
git worktree add ~/curiocity-live/G-S2-풀이 c0cbbd33

# 2. node_modules 심링크
ln -s ~/projects/storeport/node_modules ~/curiocity-live/G-S2-풀이/node_modules
ln -s ~/projects/storeport/apps/commerce-core/node_modules ~/curiocity-live/G-S2-풀이/apps/commerce-core/node_modules
```

## 기존 테스트 실행

```bash
cd ~/curiocity-live/G-S2-풀이/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```
