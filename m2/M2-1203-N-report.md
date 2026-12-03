PR #159 · 충돌 해결 ✓ · 테스트 5/5 · mergeable clean ✓

## 작업 요약

- 대상: `feat/sim-w6-tunnel` (W-6 cloudflared named tunnel) → PR #156 main 충돌
- 해결: main 최신 위로 rebase → 새 브랜치 `fix/m2-1203-n-sim-w6-rebase` 생성
- 새 PR: **#159** (https://github.com/CuriocityDevAi/curiocity-relay/pull/159)
- 옛 PR: #156 → 닫음 (comment 남김)

## 충돌 상세

| 파일 | 충돌 | 해결 |
|---|---|---|
| `scripts/sim-boot-storeport.sh` L310 | main: `echo "✗ 권한 600 아님"` vs M2-1203-L: 경로+힌트 포함 버전 | M2-1203-L 버전 채택 |

## 테스트 결과

```
bash scripts/test/sim-tunnel.test.sh
=== 결과: PASS=5 FAIL=0 ===
```

T-1: 백그라운드 시작 성공 ✓  
T-2: 살아 있는 PID 재사용 ✓  
T-3: --stop → 종료·PID 파일 삭제·고아 0 ✓  
T-4: 죽은 PID 정리 후 재시작 ✓  
(+ 1 추가 세부 항목 포함 5/5)

## PR #159 상태

- mergeable: MERGEABLE
- state: OPEN
- base: main
- commits: 3 (W-6 feat + M2-1203-L fix + typo fix)
