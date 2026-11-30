# G-S1 — 앞 손님이 끝났는데도 POS 결제 버튼이 잠겨 있음

## 증상

가게에서 손님이 적립까지 다 받고 화면을 넘어갔는데, POS 에서 다음 손님 결제를 누르려고 하니까 버튼이 계속 비활성 상태야. 아무것도 안 했는데 잠겨 있어.

## 저장소

`https://github.com/CuriocityDevAi/storeport`

## 수정 전 커밋

`e749aac8`

## 워크트리 및 테스트 환경 준비

```bash
# 1. storeport 저장소에서 워크트리 생성
cd ~/projects/storeport
git worktree add ~/curiocity-live/G-S1-풀이 e749aac8

# 2. node_modules 심링크 (pnpm 가상 스토어 공유)
ln -s ~/projects/storeport/node_modules ~/curiocity-live/G-S1-풀이/node_modules
ln -s ~/projects/storeport/apps/commerce-core/node_modules ~/curiocity-live/G-S1-풀이/apps/commerce-core/node_modules
```

## 기존 테스트 실행

```bash
cd ~/curiocity-live/G-S1-풀이/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```
