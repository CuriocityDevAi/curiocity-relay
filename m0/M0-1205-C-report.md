PR #186 · 헌장 34(main 34) · 테스트 8/8 · 리베이스 ✓

## 작업 내용

**branch:** `feat/sim-gamma2-match`
**최종 HEAD:** `da3333640`

### 헌장 위반 수정 (A4: 13 → 4)

테스트 파일 `sim/core/shell/__tests__/scenario-match.test.mjs`에서 9개 위반 제거:

| 위반 원인 | 위반 라인 | 수정 내용 |
|---|---|---|
| ASCII 용어 `P-01`, `P-02` | 92/93/95/97/98 | `pt-a`, `pt-b` 로 교체 |
| 유니코드 용어 `현금` (from `현금 결제 버튼`) | 92, 102, 108 | 픽스처 `mock-title-a`, 조사 테스트 `\uXXXX` 이스케이프 |
| 유니코드 용어 `손님` (from cell label `다음 손님`) | 107 | 조사 테스트 `다음손님` 이스케이프 |

헌장 합계: branch 43 → 34 (main 34 동일)

### 리베이스

`git rebase origin/main` — 충돌 없음. serve.mjs에 #187(SSRF 리다이렉트 차단)과 M0-1205-B(path-status.json 읽기·approvedTraces) 모두 유지 확인.

### 테스트

- `node --test sim/core/shell/__tests__/scenario-match.test.mjs`: 8/8 pass
- `node --test sim/core/build/__tests__/serve-img-proxy.test.mjs`: 4/4 pass (SSRF 차단 포함)

### push

`git push origin HEAD:feat/sim-gamma2-match --force-with-lease` ✓
(`410daed84` → `da3333640`)
