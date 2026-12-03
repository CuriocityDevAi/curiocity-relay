#533 커밋 2693b23c · 원인 relay#132(M1-1202-H) 명세 갱신 → CD 3개 ID 일치 판정됐으나 map 미등록(#533 무관) · 지도 등록 4 · CI 대기

## 원인

relay#132(M1-1202-H) 명세 갱신으로 `CD-THANKYOU`·`CD-OCCUPANCY-STATE`·`CD-RELEASE-REQUEST` 가
`**일치**` 판정됐으나 `scripts/spec-guard-cd-map.json` 에 미등록.
PR #533 커밋(`6e4fe7fb`)은 영수증 번호 로직만 건드려 무관. 외부 명세 갱신이 원인.
`CD-FORCE-RELEASE` 는 `**새로 필요**` → map 미등록 WARN(exit 0 에 영향 없었으나 같이 등록).

## 고침

`scripts/spec-guard-cd-map.json` 에 4개 ID 등록 (커밋 `2693b23c`):

| ID | testids | tests | 비고 |
|---|---|---|---|
| CD-THANKYOU | earned-thanks-only · skipped-thanks-only | cd-sync-flow.spec.ts · EarnedPanel.test.ts | #528 M2-1202-I |
| CD-OCCUPANCY-STATE | [] + 불필요 note | m0-1129-k · m1-1202-e | deriveCdOccupancy 서버 함수 |
| CD-RELEASE-REQUEST | [] + 불필요 note | m0-1129-h · m1-1202-e | finalizeReleaseRequestsForRegister branch 2·3 |
| CD-FORCE-RELEASE | [] | [] | todo:true (M0-1129-F 미구현) |

로컬 audit 결과: 0 FAIL · 0 WARN · todo 2(=maxTodo) · ✅ 통과

## 검증

- `node scripts/spec-guard-cd-audit.mjs` → ✅ 통과
- `pnpm test` (all workspaces) → 974 passed, 1 skipped, 0 fail
- `git push origin fix/m2-1203-a-receipt-numbers` → 완료

## CI

`heavy-mac-cd` CI 재실행 대기 중. 로컬 audit 초록이므로 통과 예상.
