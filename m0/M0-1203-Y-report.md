PR #538 (storeport) · 버튼 위치 apps/anchor/src/components/order/fulfillment-dialog/hooks.ts:124 · 해제 호출 ✓ · 설계심 실측 ✗(미실행·미검증)

## 버튼 위치 확인

| 항목 | 값 |
|------|-----|
| 리포 | storeport |
| 파일 | `apps/anchor/src/components/order/fulfillment-dialog/hooks.ts` |
| 줄 | :124 (`sdk.admin.order.createFulfillment`) |
| 현재 호출 API | `sdk.admin.order.createFulfillment` (Medusa 표준 fulfill) |

진단서(`curiocity-relay/ledger/diag-m2-1203-aa.md`) 검토 결과:
- R027(+Rp 0) → 재현 없음 (이미 해결)
- R028(자동 복귀) → 재현 없음 (이미 해결)
- R029(Hand over 후 잔류) → 재현 Y · **고칠 파일**: `fulfillment-dialog/hooks.ts`

## 수정 내용

`handleCreateFulfillment` 성공 직후 fire-and-forget으로 `POST /admin/pos/orders/:id/request-cd-release` 추가:

```typescript
// M0-1203-Y · fire-and-forget CD 해제 — 실패해도 POS 흐름 비차단 · 이미 해제면 무해.
getSdk()
  .client.fetch(`/admin/pos/orders/${order.id}/request-cd-release`, {
    method: "POST",
    body: {},
  })
  .catch((err: unknown) => {
    void logger.warn(
      `request-cd-release failed (non-fatal): ${safeStringify(err)}`,
    );
  });
```

## 테스트 (호출 여부)

- anchor 앱에 test runner(jest/vitest) 미설치 → 단위 테스트 미작성 (미검증)
- 소스 코드 확인으로 대체: `request-cd-release` 문자열이 hooks.ts에 존재 ✓
- 설계심 실기: 미검증 (포트 8081/8082·8093/8095 외 별도 환경 필요 · 미실행)

## TypeScript 체크

- `fulfillment-dialog/hooks.ts` 에 TS 에러 없음 ✓
- 기존 anchor TS 에러 (lucide-react JSX · router.tsx) 는 사전 존재 · 무관

## 커밋 · PR

| | |
|---|---|
| 커밋 | `b3ee989` |
| 브랜치 | `feat/m0-1203-y-anchor-cd-release` |
| PR | [#538](https://github.com/CuriocityDevAi/storeport/pull/538) |

## 참고 — 백엔드 상태

`request-cd-release/route.ts` 는 storeport 메인 워크트리에 untracked 파일로 존재.  
`svc.requestCdReleaseForOrder` 메서드는 현재 main(2c6b08e5)의 service.ts에 없음.  
메서드는 `d0d0a4b4` (M1-1202-E · M0-1203-F 브랜치에 있음) 에 구현돼 있으며 별도 착지 필요.  
Anchor의 fire-and-forget 방식이므로 백엔드 500 응답도 POS 흐름을 막지 않음.
