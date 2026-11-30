미러 뒤처짐 원인: ci-mirror-main 이 curiocity-mac(MBP)에서만 돌고 curiocity-mac-fork(iMac)는 별도 $HOME 이라 #514/#515 머지 후 iMac 미러가 85968530 에 머문 채 갱신 안 됨 · 방지 PR storeport#517 · 확인 run CI-WAIT:

## 원인 상세

- `ci-mirror-main.yml` `runs-on: [self-hosted, curiocity-mac]` → MBP 1대에서만 rsync 실행
- fork e2e (`e2e-cd-pos.yml`) `runs-on: [self-hosted, curiocity-mac-fork]` → iMac(ci-box-fork-heavy)
- macOS 각 머신의 `$HOME` 이 다름 → iMac 의 `$HOME/ci-mirror/storeport` 는 갱신 경로 없음
- storeport main HEAD `0677c4be`(#515) 머지 후 ci-mirror-main 이 MBP 에서만 돌았고  
  iMac 미러는 `85968530`(#512, 2커밋 뒤)에 머물러 fork e2e 결제 단계 실패

## 수정 내용

### 선택지 비교

| 안 | 내용 | 판단 |
|----|------|------|
| (a) fork e2e 시작 시 SHA 체크 (fail or auto-sync) | fork 1파일, 실행 중 감지 | belt-and-suspenders 로 병행 |
| **(b) ci-mirror-main matrix: 모든 fork 러너 커버** | storeport 1파일, push 시점에 양쪽 갱신 | **채택 (근본 원인 fix)** |

(b) 채택 이유: main push 시 모든 fork e2e 러너에 미러가 보장됨 — 감지보다 예방이 단순·확실.

### 변경 파일

| 리포 | 파일 | 내용 |
|------|------|------|
| storeport | `.github/workflows/ci-mirror-main.yml` | `strategy.matrix.runner: [curiocity-mac, curiocity-mac-fork]` + `fail-fast: false` |
| agilo-medusa-pos-fork | `.github/workflows/e2e-cd-pos.yml` | 미러 SHA 가드 — git ls-remote 로 storeport main HEAD 확인, 불일치 시 fail-fast + 일치 시 `미러 SHA = main HEAD <sha>` 출력 |

## PR

- **storeport#517** (머지 금지): `ci-mirror-main` matrix fix — https://github.com/CuriocityDevAi/storeport/pull/517
- **fork#329** (머지 금지): e2e SHA 가드 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/329

## 다음 e2e run 확인 포인트

fork#329 적용 후 미러 경로 사용 시 로그:
```
미러 SHA = main HEAD 0677c4beeaacefa8ac66167893e0304c15cbbaa7
```
불일치 시: `::error::미러 SHA 불일치` + 수동 복구 안내 후 exit 1
