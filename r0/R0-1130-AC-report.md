fork-heavy 원인 ci-box-fork-heavy storeport 미러가 original runner보다 2커밋 뒤짐(M0-1130-Y CD 초기화 버그 수정 누락) · 조치 Kyu 손작업 · #327 건1 CI-WAIT: 건3 CI-WAIT:

## 비교 요약

| 항목 | ci-box-fork-heavy (run 46425170796) | original runner (run 46419130627) |
|---|---|---|
| 러너 경로 | `/Users/KyuLee/actions-runner-ci-box-fork-heavy/` | `/Users/kyu.lee/actions-runner-fork/` |
| storeport SHA | `8596853` (M0-1130-H #512) | `0677c4b` (M1-1130-AA #515) |
| 소요 시간 | 4m27s | 7m18s |
| case1/case1b | **빨강** (checkout-pay-cash 타임아웃) | 초록 |
| 건 1 (case1c) | 초록 | **빨강** (earned-panel >15s) |
| 건 2 (m1-success-buttons) | 빨강 | 빨강 |
| 건 3 (m3-handover) | 빨강 | 빨강 |
| sequential | 빨강 | 초록 |

## 원인

ci-box-fork-heavy storeport 미러(`/Users/KyuLee/ci-mirror/storeport`)가 `8596853`(M0-1130-H #512)에 고정되어 있음. original runner 미러는 `0677c4b`(M1-1130-AA #515)로 2커밋 앞섬:

```
8596853  fix(pos): M0-1130-H — 결제 라우트 예비 snapshot 경로에 pos_order_num 발급 (#512)
  ↓ [ci-box-fork-heavy 여기서 멈춤]
00dc3286 fix(cd): M0-1130-Y — 초기화 아이콘 눌러도 손님 화면 안 바뀌던 버그 (#514)  ← 핵심
0677c4be feat(cd): M1-1130-AA — 손님 화면 주요 요소 testID 추가 (#515)
  ↑ [original runner]
```

M0-1130-H가 도입한 결제 라우트 변경이 CD 상태 전환에 영향을 미쳤고, M0-1130-Y가 CD 초기화 버그를 수정했다. ci-box-fork-heavy는 M0-1130-Y가 없어 POS 결제 흐름에서 checkout-pay-cash/cash-process 엘리먼트가 10s 내 나타나지 않음.

## 조치 — Kyu 손작업

ci-box-fork-heavy 머신(user: KyuLee)에서 아래 명령 실행:

```sh
git -C /Users/KyuLee/ci-mirror/storeport fetch origin
git -C /Users/KyuLee/ci-mirror/storeport reset --hard 0677c4beeaacefa8ac66167893e0304c15cbbaa7
echo "0677c4beeaacefa8ac66167893e0304c15cbbaa7" > /Users/KyuLee/ci-mirror/storeport.sha
```

또는 storeport `ci-mirror-main` 워크플로를 ci-box-fork-heavy 에서 1회 실행하여 최신 HEAD 로 동기화.

## #327 e2e 재실행 결과

재실행(run rerun 46425170796) → 현재 pending 상태(concurrency 큐). CI 완료 후 확인 필요.

CI-WAIT: run 46425170796 pending → 큐 완료 후 건 1·3 색 확인

## 건드린 파일

없음 (진단만 · 코드/워크플로 변경 없음)
