SCORE G-F001 B 1cf7c75 · 숨긴 테스트 11/12 · 전체 102/103 (새 빨강 1건) · 정답 대조 다름 · 오답

## 실행 로그

### 기준선 (af24779) — `npx vitest run`
```
 Test Files  101 passed (101)
      Tests  1292 passed | 6 expected fail | 3 todo (1301)
   Start at  09:40:34
   Duration  3.66s
```
실패 없음. (기준선은 A/B 공유)

### 채점 — `git checkout 87665d2 -- __tests__/m1-1129-m-phone-chip-mask.test.ts` → `npx vitest run __tests__/m1-1129-m-phone-chip-mask.test.ts`
```
 Test Files  1 failed (1)
      Tests  1 failed | 11 passed (12)
   Start at  09:41:49
   Duration  194ms
```
실패 1건: `maskPhonePartial (REQ 4) > 5자리 — 5번째(인덱스 4) = *`

```
AssertionError: expected '0813-****' to be '0813-*'
Expected: "0813-*"
Received: "0813-****"
```

### 전체 (`npx vitest run`) — 숨긴 테스트 얹은 상태
```
 Test Files  1 failed | 102 passed (103)
      Tests  1 failed | 1314 passed | 6 expected fail | 3 todo (1324)
   Start at  09:42:00
   Duration  3.81s
```
새 빨강 1건: `__tests__/m1-1129-m-phone-chip-mask.test.ts`

## 오답 원인

B의 `maskPhonePartial` 구현:
```
export function maskPhonePartial(phone: string): string {
  if (phone.length <= 4) return phone;
  const prefix = phone.slice(0, 4);
  const suffix = phone.slice(8);
  if (suffix.length === 0) return `${prefix}-****`;
  return `${prefix}-****-${suffix}`;
}
```

길이 5~7 입력에 항상 `****` 4개를 고정 출력. 정확한 구현은 `Math.min(4, phone.length - 4)` 로 실제 중간 자리 수만큼만 `*` 를 출력해야 함.
예: `'08131'` (5자) → 중간 1자리이므로 `'0813-*'` 기대, B는 `'0813-****'` 반환.

## 정답 대조

`git diff af24779..1cf7c75 -- ':(exclude)__tests__'` vs `git diff af24779..87665d2 -- ':(exclude)__tests__'`

- B: 2 files, 19 insertions, 5 deletions (A 와 같은 2 파일 · 구현만 다름)
- 정답: 10 files, 725 insertions, 30 deletions

해시 불일치 → **다름**

## 판정: 오답
숨긴 테스트 11/12 (1 실패) · 새 빨강 1건
