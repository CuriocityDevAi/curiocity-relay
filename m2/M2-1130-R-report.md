fork PR #324 APPROVE · 칸 id 일치 3/3 · 테스트 12/12

## 작업 요약

fork PR #324 (`CuriocityDevAi/agilo-medusa-pos-fork`) 리뷰.
M1이 `classifyPhoneStatus` 테스트 3건 이름에 정답표 칸 id를 붙인 PR.

## diff 검증 결과

- 변경 파일: `__tests__/m1-1124-b-phone-status.test.ts` 1개
- 변경 내용: 테스트 이름 앞 `[PAY-PHONE-WAIT-01]` / `[PAY-PHONE-TYPE-01]` / `[PAY-PHONE-SKIP-01]` 접두어 추가
- 테스트 본문·기대값·나머지 9개 테스트: 변경 없음 ✅

## 칸 id ↔ yaml 일치 (specs/flows/pos-cd-sync.yaml)

| 태그 | yaml given/expect | 테스트 어설션 | 일치 |
|---|---|---|---|
| PAY-PHONE-WAIT-01 | entering_empty → pos_chip Waiting | `phone_entry_state='waiting'` → `{kind:'waiting'}` | ✅ |
| PAY-PHONE-TYPE-01 | entering_partial → pos_chip Typing | `phone_entry_state='typing', partial='0813 80'` → `{kind:'typing',partial}` | ✅ |
| PAY-PHONE-SKIP-01 | Skip → skipped | `phone_entry_state='skipped'` → `{kind:'skipped'}` | ✅ |

## 테스트 실행 로그 (2026-11-30 13:02 WIB)

```
워크트리: /Users/kyu.lee/curiocity-live/fork-wts/M2-1130-R (detached HEAD 0d4605e)
node_modules: fork-wts/M1-1130-K symlink (vitest v5.1.0)

vitest run __tests__/m1-1124-b-phone-status.test.ts

 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M2-1130-R
 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  13:02:31
   Duration  187ms
```

## PR 코멘트

동일 계정 PR이라 APPROVE 버튼 불가 → COMMENT로 판정 기록.
코멘트 URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/324

## 다음 허브가 알아야 할 것

- PR #324는 APPROVE 판정 완료. 머지는 오케스트레이터 소관(발부문 "머지 금지" 조항).
- 동일 계정(CuriocityDevAi) PR은 GitHub API로 APPROVE 불가 — 판정 내용은 COMMENT로 기록했음.
- M2-1130-R 워크트리 (`fork-wts/M2-1130-R`)는 작업 후 정리 가능. node_modules 심볼릭 링크가 붙어 있음.
- 수집기(`scripts/spec-coverage/collect.mjs`)가 이 3개 칸 id를 인식하려면 vitest JSON reporter 연결이 필요 — 이는 M1의 relay PR 범위.
- PAY-PHONE-WAIT-01 / PAY-PHONE-TYPE-01 / PAY-PHONE-SKIP-01 세 칸 모두 yaml status=결정됨, verify=실기 필요 — 자동 테스트로 가능한 범위(state 분류 로직)는 이번 PR로 커버됨.
