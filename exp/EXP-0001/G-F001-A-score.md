SCORE G-F001 A 097d52b · 숨긴 테스트 12/12 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답

## 실행 로그

### 기준선 (af24779) — `npx vitest run`
```
 Test Files  101 passed (101)
      Tests  1292 passed | 6 expected fail | 3 todo (1301)
   Start at  09:40:34
   Duration  3.66s
```
실패 없음.

### 채점 — `git checkout 87665d2 -- __tests__/m1-1129-m-phone-chip-mask.test.ts` → `npx vitest run __tests__/m1-1129-m-phone-chip-mask.test.ts`
```
 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  09:40:59
   Duration  156ms
```
숨긴 테스트 12건 전부 초록.

### 전체 (`npx vitest run`) — 숨긴 테스트 얹은 상태
```
 Test Files  102 passed (102)
      Tests  1312 passed | 6 expected fail | 3 todo (1321)
   Start at  09:41:04
   Duration  4.18s
```
기준선 101→102 (+1 숨긴 테스트 파일). 새 빨강 0건.

## 정답 대조

`git diff af24779..097d52b -- ':(exclude)__tests__'` vs `git diff af24779..87665d2 -- ':(exclude)__tests__'`

- A: `lib/loyalty-snapshot.ts` + `components/customer-display/CustomerPhoneStatus.tsx` — 2 files, 12 insertions, 2 deletions
- 정답: 동일 2 files 외에 e2e 흐름 2건 + scripts 4건 추가, `CustomerPhoneStatus.tsx` 는 `useTypingDots` hook + 조건부 Dots 렌더 등 훨씬 큰 변경 (10 files, 725 insertions, 30 deletions)

A 의 `maskPhonePartial` 구현:
```
export function maskPhonePartial(phone: string): string {
  if (phone.length <= 4) return phone;
  const front = phone.slice(0, 4);
  const middle = '*'.repeat(Math.min(4, phone.length - 4));
  const rest = phone.slice(8);
  return rest.length > 0 ? `${front}-${middle}-${rest}` : `${front}-${middle}`;
}
```

정답(`87665d2`)의 구현도 같은 로직이지만 주석 1줄 차이. 해시 불일치 → **다름**

## 판정: 정답
숨긴 테스트 12/12 · 새 빨강 0건 · 대조 다름
