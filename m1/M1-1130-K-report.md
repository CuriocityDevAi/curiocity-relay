EXP-0001 A G-F001 · 브랜치 exp/EXP-0001/A/G-F001 · 커밋 097d52b · 바꾼 파일 3개 · 직접 쓴 테스트 8건 초록 · 기존 테스트 1300/1300 · 걸린 시간 약 15분

## 작업 요약

- `lib/loyalty-snapshot.ts` — `maskPhonePartial(phone: string): string` 추가
  - 길이 4 이하 → 그대로 반환
  - 길이 5 이상 → `{앞4자리}-{인덱스4~7 각 *}-{인덱스8+ 나머지}` 형식, 나머지 없으면 뒤 생략
- `components/customer-display/CustomerPhoneStatus.tsx` — v1.3 fallback·v1.4 경로 두 곳에 `maskPhonePartial` 적용
- `__tests__/loyalty-snapshot.test.ts` — 8건 테스트 추가 (경계값 + 계약 예시)

## 직접 실행한 테스트 로그

### __tests__/loyalty-snapshot.test.ts 단독

```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M1-1130-K

 Test Files  1 passed (1)
      Tests  32 passed (32)
   Start at  09:08:17
   Duration  147ms (import 35%, tests 27%, transform 24%, worker 13%)
```

### npx vitest run (전체)

```
 Test Files  101 passed (101)
      Tests  1300 passed | 6 expected fail | 3 todo (1309)
   Start at  09:07:42
   Duration  2.85s (transform 58%, import 21%, tests 16%, worker 6%)
```

## relay

- `exp/EXP-0001/G-F001-A-author.md` — M1-1130-K 브랜치에 push 완료
