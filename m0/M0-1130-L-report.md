EXP-0001 A G-F002 · 브랜치 exp/EXP-0001/A/G-F002 · 커밋 67d74b9 · 바꾼 파일 3개 · 직접 쓴 테스트 15건 초록 · 기존 테스트 1306/1306 · 걸린 시간 약 3분

## 작업 요약

**버그**: `app/checkout/tender-cash/[draftOrderId].tsx` 에서 QRIS 탭 선택 시 `pos_screen` 을 `checkout_review` 로 emit → 손님 화면(CD)의 "Enter phone number" 버튼 비활성.

**수정**: `checkout_review` → `payment_qris` (1줄 변경).

## 바꾼 파일 (3개)

| 파일 | 변경 내용 |
|---|---|
| `app/checkout/tender-cash/[draftOrderId].tsx` | method=qris 시 emit 값 checkout_review → payment_qris |
| `__tests__/m3-1125-m-qris-cd-flow.test.ts` | Q1 describe/it 을 수정 후 동작 기준으로 갱신 |
| `__tests__/g-f002-qris-cd-screen.test.ts` | 직접 작성 신규 테스트 (15건) |

## 채점 조건 충족

- ✅ 포함해야 함: `method === 'qris' ? 'payment_qris'`
- ✅ 포함하면 안 됨: `method === 'qris' ? 'checkout_review'`

## 직접 실행한 테스트 로그

```
 Test Files  102 passed (102)
      Tests  1306 passed | 6 expected fail | 3 todo (1315)
   Start at  09:04:57
   Duration  9.90s (transform 58%, import 22%, tests 15%, worker 4%)

    Isolate  102 workers spawned · ~549ms startup each (spawn + environment, per file)
             at least ~5.68s faster with isolate: false — reuses workers across files instead of one per file
```

기존에 빨강이던 테스트 없음 (수정 전 `npx vitest run` 도 102 파일 전부 통과).

## relay author 파일

`exp/EXP-0001/G-F002-A-author.md` — relay 브랜치 M0-1130-L 에 push 완료.
