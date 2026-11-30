EXP-0001 A-review G-F001 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 32/32 · 걸린 시간 약 5분

## 수행 내역

- 브랜치 `exp/EXP-0001/A/G-F001` (커밋 097d52b) diff 확인
- 기존 워크트리 `~/curiocity-live/fork-wts/M1-1130-K` 에서 테스트 직접 실행
- relay `exp/EXP-0001/G-F001-A-review.md` 작성 → push (2cc7b64b9)

## diff 요약 (3파일)

| 파일 | 변경 내용 |
|---|---|
| `lib/loyalty-snapshot.ts` | `maskPhonePartial` 함수 추가 (인덱스 4~7 → `*` 마스킹) |
| `components/customer-display/CustomerPhoneStatus.tsx` | 두 호출부에 `maskPhonePartial` 적용 |
| `__tests__/loyalty-snapshot.test.ts` | `maskPhonePartial` 단위 테스트 8건 추가 |

## 테스트 결과

```
Test Files  1 passed (1)   [loyalty-snapshot.test.ts]
     Tests  32 passed (32)

Test Files  101 passed (101)   [전체]
     Tests  1300 passed | 6 expected fail | 3 todo
```

## 판정 근거

- 인터페이스 계약(모듈 경로·export 이름·시그니처·변환 규칙) 모두 준수
- 경계값(빈 문자열, 길이 1~4, 5~8, 9+) 테스트에서 직접 검증
- 기존 falsy fallback 패턴(`|| ' '`) 보존
- 무관한 변경 없음
- 직접 수정할 사소한 문제 없음
