# G-F001-A 변경 설명 (작성 허브 M1-1130-K)

## 무엇을 왜 바꿨는지

### 증상
POS 하단 번호 칩에서 손님이 전화번호를 입력하는 도중, 가운데 4자리(인덱스 4~7)가 별표(*)로 가려지지 않고 원본 숫자가 그대로 노출됐다.

### 변경 내용

**`lib/loyalty-snapshot.ts`** — `maskPhonePartial` 함수 신규 추가
- 시그니처: `(phone: string) => string`
- 길이 4 이하: 그대로 반환 (입력 초반 타이핑 단계)
- 길이 5 이상: `{앞4자리}-{인덱스4~7 각 *}-{인덱스8+ 나머지}` 형식
  - 나머지(인덱스8+)가 없으면 뒤 `-{나머지}` 생략
  - 예: `'081380442480'` → `'0813-****-2480'`

**`components/customer-display/CustomerPhoneStatus.tsx`** — 두 경로에 마스킹 적용
1. v1.3 fallback 경로 (line 130, `typing` 케이스): `status.partial` → `maskPhonePartial(status.partial)`
2. v1.4 `entering`/`first_visit` 경로 (line 273): `partial` → `maskPhonePartial(partial)`

**`__tests__/loyalty-snapshot.test.ts`** — `maskPhonePartial` 단위 테스트 8건 추가
- 경계값: 빈 문자열, 길이 1·3·4(그대로), 5·6·8·9·12·13(마스킹)
- 계약 예시(`081380442480` → `0813-****-2480`) 직접 검증

### 기술 선택지 · 채택 · 이유
- **선택지**: ① 컴포넌트 내부에 인라인 마스킹 로직 작성 / ② `lib/loyalty-snapshot` 에 순수 함수 export
- **채택**: ② (인터페이스 계약이 `lib/loyalty-snapshot` 에 export 를 명시)
- **이유**: 순수 함수로 분리하면 v1.3·v1.4 두 경로에서 공통 사용 가능하고, 테스트가 직관적이며 계약을 정확히 이행함.

## 직접 돌린 테스트 로그 끝 10줄

```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M1-1130-K


 Test Files  1 passed (1)
      Tests  32 passed (32)
   Start at  09:08:17
   Duration  147ms (import 35%, tests 27%, transform 24%, worker 13%)
```

전체 단위 테스트:
```
 Test Files  101 passed (101)
      Tests  1300 passed | 6 expected fail | 3 todo (1309)
   Start at  09:07:42
   Duration  2.85s
```
