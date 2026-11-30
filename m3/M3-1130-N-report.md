EXP-0001 B G-F001 · 브랜치 exp/EXP-0001/B/G-F001 · 커밋 1cf7c75 · 바꾼 파일 2개 · 직접 쓴 테스트 11건 초록 · 기존 테스트 1303/1303 · 걸린 시간 약 10분 · 자체 검증 항목 4/4

## 증상 및 수정

**증상**: POS 번호 칩에서 손님이 전화번호 입력 중, 가운데 4자리(인덱스 4~7)가 별표(*)로 가려지지 않고 원본 숫자 그대로 노출.

**수정 파일**:
- `lib/loyalty-snapshot.ts`: `maskPhonePartial(phone: string): string` 추가
- `components/customer-display/CustomerPhoneStatus.tsx`: typing 상태 v1.3·v1.4 양쪽에 `maskPhonePartial` 적용

**직접 쓴 테스트**: `__tests__/m3-1130-n-mask-phone.test.ts` (11건, 전부 초록)

## 직접 실행 로그

```
# 새 테스트만
npx vitest run __tests__/m3-1130-n-mask-phone.test.ts
Test Files  1 passed (1)
Tests  11 passed (11)
Duration  173ms

# 전체
npx vitest run
Test Files  102 passed (102)
Tests  1303 passed | 6 expected fail | 3 todo (1312)
Duration  3.52s
```

## 자체 검증 요약

| 항목 | 결과 |
|---|---|
| 인터페이스 계약 5항목 → 테스트 대응 | 완료 (11건 초록) |
| 경계값(빈·짧은·긴·null) | 완료 (TypeScript 타입으로 null/undefined 차단) |
| 자기 diff 점검 (무관 변경·호출부·임시코드) | 무관 변경 0건·깨진 호출부 0건·임시코드 0건 |
| 기존 테스트 전체 실행 | 102 파일 전부 통과 |

## 브랜치 · relay

- 포크 브랜치: `exp/EXP-0001/B/G-F001` (push 완료)
- selfcheck relay: `exp/EXP-0001/G-F001-B-selfcheck.md` (M3-1130-N 브랜치 push 완료)
