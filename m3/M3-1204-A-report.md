PR #174 · 원인 run.sh:24 git rebase 호출 전 extract 결과 파일 미커밋 잔류 (unstaged changes) · 12-03/12-04 기록 복구 ✓ · 재발 방지 ✓

## 원인 (run.sh 줄 번호)

- **run.sh:24** `git rebase origin/main` 호출 전에 이전 주기의 `extract.mjs`(run.sh:27)가 쓴 `status/tokens/*.jsonl` 파일들이 커밋되지 않은 상태로 남아있음
- 실패 경로: extract 쓰기(27) → 커밋+push 성공 → 다음 주기 rebase(24) 시 외부 프로세스(혹은 재실행된 extract)가 tracked 파일을 덮어씀 → "cannot rebase: You have unstaged changes"
- 첫 실패: 2026-12-02T14:46Z / 연속 60회 → 12-03·12-04 기록 누락

## 복구 결과

| 항목 | 결과 |
|---|---|
| `curiocity-relay-tokens` 미커밋 파일 (11-25~12-02) | origin 이미 보유 확인 (patch already upstream) |
| 12-03 extract | 119건 push ✓ |
| 12-04 extract | 6건 push ✓ |
| 수동 run.sh 1회 실행 | "no token changes today" (정상) ✓ |

## 12-03 / 12-04 허브×모델 비용 합계

| 날짜 | 허브 | 건수 | 비용(USD) |
|---|---|---|---|
| 2026-12-03 | m0 | 25 | $64.9571 |
| 2026-12-03 | m1 | 25 | $64.7471 |
| 2026-12-03 | m2 | 29 | $71.7308 |
| 2026-12-03 | m3 | 25 | $89.0820 |
| 2026-12-03 | r0 | 15 | $21.9790 |
| **12-03 합계** | | **119** | **$312.4961** |
| 2026-12-04 | m0 | 1 | $5.2402 |
| 2026-12-04 | m1 | 1 | $1.4584 |
| 2026-12-04 | m2 | 3 | $4.5598 |
| 2026-12-04 | r0 | 1 | $0.5732 |
| **12-04 합계** | | **6** | **$11.8314** |

## 재발 방지 (run.sh 변경)

1. **step 0 추가**: rebase 전 `git status --porcelain -- status/tokens/` 체크 → 미커밋 파일 있으면 선커밋 / 로그에 "pending token files detected before rebase, committing first" 기록
2. **`--autostash` 추가**: run.sh:32(변경 후) `git rebase --autostash origin/main` — tracked 수정 파일 자동 stash/pop으로 추가 보호
3. 재시도 rebase(변경 후 line 55)도 동일하게 `--autostash` 적용

## 수동 실행 로그 (마지막 3줄)

```
[2026-12-04T04:41:19Z] token-meter run start
...branch main is up to date.
no token changes today
```

## 커밋

- `7c5a8e356` feat(token-meter): 2026-12-03~04 토큰 집계 복구 → relay main
- `e5e948cec` fix(token-meter): rebase --autostash + 미커밋 사전 커밋 → PR #174
