기준 과제 fork 3건 · 빨강/초록 직접 확인 3건 · 버린 후보 2건(이유)

## 선택된 과제 (3건)

| ID | 증상 요약 | 수정 전 커밋 | 정답 커밋 | 채점 명령 | 채점 시간 |
|---|---|---|---|---|---|
| G-F001 | 번호 칩 가운데 4자리 미가림 | `af24779` | `87665d2` (#315) | `npx vitest run __tests__/m1-1129-m-phone-chip-mask.test.ts` | ~10s |
| G-F002 | QRIS 탭 → 손님 화면 Enter phone 비활성 | `b10ce29` | `8cb317d` (#318) | `npx vitest run __tests__/m3-1125-m-qris-cd-flow.test.ts` | ~10s |
| G-F003 | 영수증 주문 번호 Medusa 내부 ID 출력 | `8cb317d` | `af24779` (#320) | `npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts` | ~15s |

## 버린 후보 (2건)

| PR | 이유 |
|---|---|
| #319 (`212abae`) | 단위 테스트(`m3-1125-d-qris-qr-on-pos.test.ts`) 수정은 1건이지만 주요 추가는 Playwright 스크립트(242줄)라 이미 선택한 3건으로 충분 |
| #312 (`c3c5c89`) | e2e spec 중심(sequential.spec.ts, m1-1129-e-success-buttons.spec.ts, m1-1130-f-hand-over.spec.ts), 변경 파일 19개 복잡 → 5분 채점 불가 |

## 과제별 빨강/초록 로그

### G-F001 — 빨강 (수정 전 `af24779` + 숨긴 테스트)

```
npx vitest run __tests__/m1-1129-m-phone-chip-mask.test.ts
 Test Files  1 failed (1)
      Tests  12 failed (12)
   Start at  08:33:09
   Duration  223ms
오류: TypeError: maskPhonePartial is not a function (lib/loyalty-snapshot.ts 에 함수 없음)
```

### G-F001 — 초록 (정답 커밋 `87665d2`)

```
 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  08:33:17
   Duration  156ms
```

### G-F002 — 빨강 (수정 전 `b10ce29` + 숨긴 테스트)

```
npx vitest run __tests__/m3-1125-m-qris-cd-flow.test.ts
 Test Files  1 failed (1)
      Tests  1 failed | 40 passed (41)
   Start at  08:34:02
   Duration  200ms
실패: Q1 · QRIS 탭 선택 시 CD 화면 = payment_qris (B1 수정) > tender-cash effect 에서 method=qris → payment_qris
```

### G-F002 — 초록 (정답 커밋 `8cb317d`)

```
 Test Files  1 passed (1)
      Tests  41 passed (41)
   Start at  08:33:30
   Duration  177ms
```

### G-F003 — 빨강 (수정 전 `8cb317d` + 숨긴 테스트)

```
npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts
 Test Files  1 failed (1)
      Tests  3 failed | 4 passed (7)
   Start at  08:33:37
   Duration  344ms
실패: pos_order_num=3 → "Queue #3" 포함, pos_order_num=null → Queue 미등장, order_display_id 무관
```

### G-F003 — 초록 (정답 커밋 `af24779`)

```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  08:33:41
   Duration  264ms
```

## 기술 선택

- **선택지**: (A) npm install 의존성 재설치 vs (B) 메인 node_modules 심볼릭 링크
- **채택**: B (심볼릭 링크)
- **이유**: 패치 버전 범위 내 커밋 간 의존성 차이 없음(같은 package.json). 설치 시간(~2분) 절약, iMac 로컬 5분 채점 목표에 적합.

## 임시 워크트리 경로 (삭제 금지)

- `~/curiocity-live/fork-wts/M2-1130-I/G-F001-pre` (af24779)
- `~/curiocity-live/fork-wts/M2-1130-I/G-F001-post` (87665d2)
- `~/curiocity-live/fork-wts/M2-1130-I/G-F002-pre` (b10ce29)
- `~/curiocity-live/fork-wts/M2-1130-I/G-F002-post` (8cb317d)
- `~/curiocity-live/fork-wts/M2-1130-I/G-F003-pre` (8cb317d)
- `~/curiocity-live/fork-wts/M2-1130-I/G-F003-post` (af24779)

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/94

브랜치: `task/M2-1130-I`
커밋: `6b541f6c0`
