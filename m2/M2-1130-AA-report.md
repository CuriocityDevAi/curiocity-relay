fork#329 base master · corepack 원인 corepack 캐시 .cjs 없음(pnpm@12.23.0 .mjs만 존재·Node 20 corepack 버전 불일치) · 조치 fork#330 PR(npm i -g pnpm@9.15.0 직접 설치) · e2e 건1 CI-WAIT 건2 CI-WAIT 건3 CI-WAIT

# M2-1130-AA 보고서

## REQ 1 · fork#329 base → master

- **완료**. `ci/M2-1130-Z-mirror-sha-guard` 브랜치를 master 기준으로 rebase.
  - M2-1129-O bootstrap 커밋(6599d51f) + M2-1130-Z SHA guard 커밋(59890bdf) cherry-pick → 클린하게 적용
  - force-push 완료: `59890bd → 5d1071f (forced update)`
  - fork#329 base: `ci/M2-1129-O-e2e-mirror-bootstrap` → **master** 변경 완료
  - 본문 오기 수정: "storeport#516" → **"storeport#517 (머지됨 29e3b6e)"**
- `ci/M2-1129-O-e2e-mirror-bootstrap` 의 다른 커밋 필요 여부:
  - bootstrap 커밋(6599d51f) = "미러 없으면 clone" 스텝 → fork#329 diff 에 이미 포함 (SHA guard 커밋이 이를 수정). master 에 별도 PR 불필요.

## REQ 2 · iMac 러너 corepack/pnpm 실패

### 원인 (run 46434801651 · job 141903802588)

```
Error: Cannot find module '/Users/KyuLee/.cache/node/corepack/v1/pnpm/12.23.0/bin/pnpm.cjs'
```

- `/Users/KyuLee/.cache/node/corepack/v1/pnpm/12.23.0/bin/` 에 `pnpm.mjs` · `pnpx.mjs` 는 있으나 `pnpm.cjs` 없음
- Node.js 20.19.6 에 번들된 corepack 이 `.mjs` 확장자를 인식 못 함 (버전 불일치)
- 기존 fallback `|| npm i -g pnpm@9.15.0 || true` 가 작동해 스텝 자체는 pass 였으나 버전 불일치 · 에러 로그 발생

### 조치 · fork#330 PR

- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/330
- 변경: `corepack enable pnpm || npm i -g pnpm@9.15.0 || true` → `npm i -g pnpm@9.15.0`
- **확인**: run 46445960729 (fork#330 PR e2e) 에서 "Node & pnpm" 스텝 SUCCESS ✅

### Kyu 손작업

워크플로 PR(fork#330)로 충분. 머신 직접 수정 불필요.

## REQ 3 · ci-mirror-main curiocity-mac-fork pass 여부 · iMac SHA

### 블로커: storeport 리포에 curiocity-mac-fork 러너 미등록

storeport 리포 등록 러너 (총 4개):

| 이름 | 라벨 | 상태 |
|------|------|------|
| ci-box-storeport-heavy-imac | curiocity-mac | online |
| ci-box-storeport-light-imac | curiocity-mac-light | online |
| Youngkyus-MacBook-Pro-M1 | curiocity-mac | online |
| curiocity-mac-light | curiocity-mac-light | online |

**`curiocity-mac-fork` 라벨 러너 없음** → storeport ci-mirror-main matrix 잡이 영원히 queued.

- run 46439972114 (storeport#517 PR trigger):
  - `curiocity-mac` (MBP): **SUCCESS ✅** (21s)
  - `curiocity-mac-fork` (iMac): **QUEUED · 1시간 이상** ❌
- run 46444624903 (storeport#517 머지 후 main trigger): **pending** (앞 run 완료 대기)

### iMac SHA 현황

- `~/ci-mirror/storeport.sha`: `8596853` (= storeport#512 · M0-1130-H)
- storeport main HEAD: `29e3b6e` (= storeport#517 · M2-1130-Z)
- **불일치** — iMac 미러 storeport#512~#516 (5개 커밋) 반영 안 됨

### 필요 Kyu 손작업

iMac fork heavy 러너(`actions-runner-ci-box-fork-heavy`)를 storeport 리포에 `curiocity-mac-fork` 라벨로 등록해야 함.

```bash
# storeport repo registration token 발급 후 iMac 에서:
ssh imac "cd ~/actions-runner-ci-box-fork-heavy && ./config.sh remove --token <REMOVE_TOKEN>"
ssh imac "cd ~/actions-runner-ci-box-fork-heavy && ./config.sh --url https://github.com/CuriocityDevAi/storeport --token <REG_TOKEN> --name ci-box-fork-heavy-storeport --labels self-hosted,curiocity-mac-fork --unattended"
```

또는: `ci-mirror-main.yml` 을 수정해 MBP 에서 SSH 로 iMac 미러를 갱신하는 방식으로 변경.

## REQ 4 · e2e-cd-pos 수동 dispatch

**CI-WAIT**: REQ 3 블로커 미해소 → iMac SHA != main HEAD → SHA guard(fork#329) 활성화 시 fail-fast 예상.

- fork master 에는 fork#329(SHA guard) 미머지 → dispatch 시 SHA guard 없이 실행
- iMac 미러가 storeport#514(초기화 아이콘 fix) · storeport#515(testID 추가) 반영 안 됨
- 현 상태 dispatch 시 건 2(초기화 아이콘)·건 3(testID 기반 테스트) 의미 있는 결과 불가

**완료되면**: Kyu 가 iMac 러너 등록 → ci-mirror-main curiocity-mac-fork pass → iMac SHA = main HEAD → fork master dispatch 가능.

## 작업 목록

| 항목 | 상태 |
|------|------|
| fork#329 base master 변경 | ✅ 완료 |
| fork#329 본문 #516→#517 수정 | ✅ 완료 |
| corepack 원인 분석 | ✅ 완료 |
| fork#330 corepack fix PR | ✅ 완료 (run 46445960729 Node&pnpm SUCCESS) |
| ci-mirror-main curiocity-mac-fork | ❌ QUEUED · 러너 미등록 |
| iMac SHA = main HEAD | ❌ 8596853 ≠ 29e3b6e |
| e2e dispatch | ❌ CI-WAIT (REQ 3 미해소) |
