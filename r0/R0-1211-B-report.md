R0-1211-B · 머지 0 · 닫기 8 · 수정 2 · 브랜치 머지됨 3 / 고아 44

## 오케가 할 일
1. 닫기 8건: #12 #26 #85 #106 #107 #108 #109 #188 (#108→#107→#106 순 권장)
2. #223 수정 발부: 머리줄을 112칸 안으로.
3. #222 결정 후 수정 발부: allow_inline_code 면제를 인정할지 결정 + `/` 접두사 매칭 수정. M0-1208-A claim 은 blocked(리포트 없음) 상태.

## PR 판정표

| PR | 요약 | 판정 | 근거 | mergeable | CI |
|---|---|---|---|---|---|
| [#12](https://github.com/CuriocityDevAi/curiocity-relay/pull/12#issuecomment-7611194415) | ci-watch err_tail 허용 목록 | **닫기** | diff 파일 0개 · 본체 32e00f161 은 이미 main 조상, 코드는 scripts/tower.mjs | MERGEABLE | 없음 |
| [#26](https://github.com/CuriocityDevAi/curiocity-relay/pull/26#issuecomment-7611194828) | req-audit 대사 스크립트 | **닫기** | 역할이 요구 원장(reqs.jsonl · reqs-check · reqs-view)으로 대체 · index 는 11-24 스냅샷 | MERGEABLE | 없음 |
| [#85](https://github.com/CuriocityDevAi/curiocity-relay/pull/85#issuecomment-7611195239) | 결제 완료 버튼 명세 | **닫기** | decision-cd-occupancy-20261129 가 "#85 흡수" 명시 · 단 SUCC-DONE/RESET-CD 행은 main 에 없음(후속) | CONFLICTING | 없음 |
| [#106](https://github.com/CuriocityDevAi/curiocity-relay/pull/106#issuecomment-7611195666) | sim storeport 연결(사슬 1) | **닫기** | #109 → #110(머지)로 대체 | CONFLICTING | 없음 |
| [#107](https://github.com/CuriocityDevAi/curiocity-relay/pull/107#issuecomment-7611196110) | sim 가짜 인증 제거(사슬 2) | **닫기** | #109 → #110(머지)로 대체 | MERGEABLE(base=#106 브랜치) | 없음 |
| [#108](https://github.com/CuriocityDevAi/curiocity-relay/pull/108#issuecomment-7611196538) | sim 로그인·페어링(사슬 3) | **닫기** | #109 → #110(머지)로 대체 | MERGEABLE(base=#107 브랜치) | 없음 |
| [#109](https://github.com/CuriocityDevAi/curiocity-relay/pull/109#issuecomment-7611197114) | sim 사슬 단일 PR | **닫기** | 재기반본 #110 머지됨 · 머지하면 회귀(R0-1201-M) | CONFLICTING | 없음 |
| [#188](https://github.com/CuriocityDevAi/curiocity-relay/pull/188#issuecomment-7611197552) | 시나리오 경로 색 안내 | **닫기** | v-lite(#189)가 시나리오 토글을 숨겨 입구 없음 · 수정요청 상태 | CONFLICTING | charter FAIL · dup-gate OK |
| [#222](https://github.com/CuriocityDevAi/curiocity-relay/pull/222#issuecomment-7611198003) | 타임라인 화면 이름 한국어 | **수정 필요** | 면제 플래그로 A5/A1 검사 제외(30→0, 플래그 빼면 36) · 모르는 경로가 전부 "초기 화면"(/products 포함) | MERGEABLE | charter OK · dup-gate OK |
| [#223](https://github.com/CuriocityDevAi/curiocity-relay/pull/223#issuecomment-7611198431) | tower 실기 대기 표기 | **수정 필요** | 기존 테스트 T-LEGEND 실패(머리줄 폭 118 > 112) · main 은 142/142 | MERGEABLE | 없음 |

10건 모두 판정 코멘트 1개씩 게시(PR 번호 링크). 머지·닫기·브랜치 삭제·push 는 하지 않음.

## #222 · #223 실행 로그 (PR head 에 origin/main 병합, 커밋 없이)
```
#222  node --check 4파일 OK
      vitest@3 run screen-name.test.js → 94/94 pass (vitest 는 scratchpad 에 임시 설치)
      sim-adapter-check A5: main 30 · PR 0 · PR(플래그 제거) 36
      _resolveScreenObj: /products → 초기 화면 · /no-such-screen → 초기 화면 · /orders/abc → 주문 상세
#223  node --check 5파일 OK
      node --test (tower-reqs-format · hubqueue-claim · reqs-view*) → 150/151 · ✖ T-LEGEND 머리줄 폭 118 > 112
      같은 묶음 main → 142/142
      tower.mjs --once exit 0 · "실기 대기 32 (손 24 · 자동 8)"
```
미검증: #222 Playwright e2e · 타임라인 실기 캡처. 닫기 8건은 테스트를 돌리지 않음.

## 기계 판정 명령
```
gh pr list --state open --json number,mergeable,mergeStateStatus,statusCheckRollup
git merge-tree --write-tree --name-only origin/main <head>
git merge-base --is-ancestor 32e00f161 origin/main   → 조상
git branch -r --merged origin/main →
  origin/backup/sim-fake-server-pre-R-α2
  origin/feat/sim-map-v2-r1
  origin/feat/sim-map-v2-r3
  origin/main
```

## 브랜치 분류 (원격 60개 · main `5d6a06caf` 기준)

| 갈래 | 수 | 처리 |
|---|---|---|
| 머지됨 | 3 | 삭제 가능. backup/… 은 이름상 의도적 백업이라 확인 후 |
| 열린 PR head | 10 | PR 처리 후 |
| 고아 A · 내용이 이미 main 과 동일 | 8 | 삭제 가능 |
| 고아 B · 차이가 허브 리포트/증거 폴더뿐 | 9 | 증거 보존이 필요 없으면 삭제 |
| 고아 C · main 과 다른 변경 남음 | 27 | 확인 필요(닫힌 PR · 후속 PR 로 대체됐을 수 있으나 개별 검토 안 함 = 미검증) |
| 시스템(제외) | 2 | runner-status · ci-watch-state 유지 |
| main | 1 | |

머지됨 판정은 커밋 조상 기준이라 squash 머지는 고아로 잡힘. 고아 = 44 (A+B+C).

전체 목록 (고아 줄: 브랜치 · sha · PR · main 과 다른 파일 수/변경 파일 수 · 최상위 폴더)
```
main 5d6a06caf
== ORPHAN 44
 -- A 8
   M0-1130-L 956a4fd61 - 0/1 
   M0-1130-M f2a6afe4d - 0/1 
   M3-1130-N dbe36e100 - 0/1 
   M3-1130-O e988f1498 - 0/1 
   M3-1130-Q 7fa46a1fd - 0/1 
   R0-1130-Q ceacbeda8 - 0/1 
   feat/M2-1130-N-selfcheck 724faa1c0 - 0/1 
   m2/M2-1130-M 1f30a5fbd - 0/1 
 -- B 9
   feat/R0-1130-A 5de810330 - 3/3 r0
   m0/M0-1129-H 18d97d2a6 - 1/1 m0
   r0/R0-1129-AA-evidence d35cdff92 - 35/35 r0
   r0/R0-1129-Q 6b59cff8b - 3/3 r0
   r0/R0-1129-U-progress 365b5380f - 4/4 r0
   r0/R0-1129-Y 0069fef01 - 1/1 r0
   r0/R0-1129-Z d7792da97 - 6/6 r0
   r0/evidence/R0-1129-AB a4299bb31 - 5/5 r0
   review/R0-1129-AC 7bfadba77 - 3/3 r0
 -- C 27
   M1-1130-K dc712b62a - 1/1 exp
   M1-1130-Y 5656fcb3a - 4/6 sim
   docs/M2-1126-J-phone-status-history a1fc27ec7 - 1/1 plans
   feat/M0-1129-I-progress 84169fac3 - 1/1 queue
   feat/M1-1128-F 3758027ff - 3/3 scripts
   feat/M1-1130-AA-cd-names 3f2a28997 - 1/1 sim
   feat/M2-1124-C-ci-watch-summary c39eab87b - 2/3 scripts
   feat/M2-1124-D-ci-watch-queue f89416f80 #13 CLOSED 2/3 scripts
   feat/M2-1124-E-ci-watch-queue-notif 7269abf3a #14 CLOSED 2/3 scripts
   feat/M2-1124-H-ci-watch-keys fc392cc3d #17 CLOSED 3/4 m2,scripts
   feat/M2-1124-I-ci-watch-version 409d62877 #19 CLOSED 4/5 m2,scripts
   feat/M2-1124-K-ci-watch-local aee8f7e97 #20 CLOSED 5/7 m2,scripts
   feat/M2-1126-I b3c990590 - 7/8 scripts
   feat/M2-1126-O e2135eef0 - 4/4 scripts
   feat/M2-1127-I-merge-gate-fix b56f979a4 - 2/20 scripts
   feat/ciwatch-reqs-keys 3b7d6d6e1 #130 CLOSED 4/5 docs,scripts
   feat/sim-alpha5b-meros-lanes 8ea317ec4 - 7/7 sim
   feat/sim-names-ko 7f488a3ba #136 CLOSED 4/6 sim
   feat/sim-r3-real-capture 338094213 #185 CLOSED 7/10 sim
   feat/sim-s4-idr-seed 7ac6fecc1 - 3/3 scripts,sim
   feat/sim-w6-tunnel a8be4096b #156 CLOSED 2/5 scripts
   fix/m1-1206-d-ci-watch-numbers ae966abc2 #193 CLOSED 3/4 scripts
   fix/runner-runclaim-const 2c22d31b8 #224 CLOSED 85/85 events,scripts
   m0/M0-1129-J-progress a54c21d42 - 1/1 queue
   r0/R0-1130-P e2eb27c71 - 1/2 exp
   revert/sim-map-v2-r1 bb2aede2a #176 CLOSED 2/2 sim
   task/M3-1125-U 14a0dd2fa - 1/1 plans
== MERGED 3
  backup/sim-fake-server-pre-R-α2 8961c8475 -
  feat/sim-map-v2-r1 b7e565b53 -
  feat/sim-map-v2-r3 b46e7e729 -
== SYS 2
  ci-watch-state 5d75813fd -
  runner-status 337ae9993 -
== OPEN 10
  docs/M1-1129-E-success-buttons 9ff916769 #85 OPEN
  feat/M1-1124-M-req-audit d1af051e8 #26 OPEN
  feat/sim-gamma3-scenario-path 964c70797 #188 OPEN
  feat/sim-real-alpha2 1fdbc60ce #109 OPEN
  feat/sim-real-apps 0ad9a3a9f #107 OPEN
  feat/sim-real-backend 9de70d9d9 #106 OPEN
  feat/sim-real-bootstrap 388116c7e #108 OPEN
  fix/M2-1124-A-ci-watch-errors 736b58fe5 #12 OPEN
  fix/sim-screen-names-2 6c90130a1 #222 OPEN
  fix/tower-step-waiting e789a3643 #223 OPEN
== main 1
  main 5d6a06caf -
total 60
```

## 이연 순증감
신규 +4 · 해소 0 · 순 +4 (닫기 8건은 오케가 실행해야 해소)
1. #222 수정(면제 플래그 결정 · 경로 매칭)
2. #223 머리줄 폭 수정
3. pos-payment-flow 명세에 SUCC-DONE · SUCC-RESET-CD 행 추가 (fork#307 도 아직 OPEN)
4. scripts/sim-fake-server-check.sh 69행 `[: 0 0: integer expression expected` 오류 (main 에서도 발생)

## 참고
- 시작할 때 러너 폴더에서 `git fetch --all --prune` 을 1회 실행함(원격 추적 ref 만 갱신, 커밋·브랜치·체크아웃 변경 없음). 이후 작업은 worktree 에서 함.
- 작업용 worktree 와 임시 ref(refs/remotes/pr/*)는 제거함.
