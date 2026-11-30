APPROVE

## 확인 항목

**증상 수정**: CustomerPhoneStatus.tsx 두 호출부에 maskPhonePartial 적용 → 인덱스 4~7 별표 마스킹 완료.

**인터페이스 계약 준수**
- 모듈 경로: `lib/loyalty-snapshot` ✓
- export: `maskPhonePartial` ✓
- 시그니처: `(phone: string) => string` ✓
- 계약 예시: `'081380442480'` → `'0813-****-2480'` ✓

**구현 로직**
```ts
if (phone.length <= 4) return phone;
const front = phone.slice(0, 4);
const middle = '*'.repeat(Math.min(4, phone.length - 4));
const rest = phone.slice(8);
return rest.length > 0 ? `${front}-${middle}-${rest}` : `${front}-${middle}`;
```
길이 5(middle 1개) → 길이 8(middle 4개, rest 없음) → 길이 9+(rest 붙음) 모두 계약 일치.

**경계값**: 빈 문자열·길이 1~4 그대로, 5~8 뒤 없음, 9+ 뒤 붙음 — 전부 테스트에서 직접 확인.

**기존 호출부 영향**: `status.partial || ' '` 패턴 유지(빈 문자열 falsy → ' ' fallback 동작 보존).

**무관한 변경**: 없음.

## 테스트 결과

- loyalty-snapshot 단독: 32/32 통과
- 전체: 1300/1300 통과 (6 expected fail, 3 todo 포함)
