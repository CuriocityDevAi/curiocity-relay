# M3-1130-B 착지 보고

재현 X · 뿌리 미확정(Playwright 재현 불가) · 상시 마운트 요소 lint 정리 완료 · PR #316

---

## 재현 시도 결과

**재현 불가** — Playwright(모의 CD 스냅샷)로 entering·none→entering→confirmed·Sell→Checkout 흐름
4개 시나리오(1280×800 · 1050×1370) 모두 "Unexpected text node" console.error **0건**.

### 시도 목록

| 시나리오 | 결과 |
|---|---|
| CD snapshot entering 1280×800 (phone_entry 칩 표시) | 0건 |
| CD snapshot entering 1050×1370 | 0건 |
| none→entering→confirmed 상태 전이 1280×800 | 0건 |
| Sell→Checkout 이동 중 phone_entry 칩 활성 | 0건 |

스펙: `e2e/flows/m3-1130-b-text-node-sell.spec.ts`

### 재현 못 한 이유 (추정)

Playwright 모의 환경에서는 CD 스냅샷을 단발 HTTP 응답으로만 주입하므로
실제 SSE/polling 수신 타이밍 변동이 없음. 실기(iPad)에서 발생하는 급격한
상태 전이 타이밍이나 특정 snapshot 필드 조합(phone_masked, points_balance 등)을
정확히 재현하지 못했을 가능성이 있음.

---

## 수행한 작업 (REQ 2 · lint 정리)

상시 마운트 요소 `jsx-no-leaked-render` 위반 11건 → **0건** 으로 정리.
동작 변화 없음(boolean/truthy 조건 → `!!` / 삼항 치환만).

| 파일:줄 | 수정 전 | 수정 후 |
|---|---|---|
| `app/_layout.tsx:76` | `&& isSetupComplete && (<ShiftCloseGate>)` | `&& isSetupComplete ? (...) : null` |
| `app/_layout.tsx:81` | `&& isSetupComplete && <PosScreenEmitter>` | `&& isSetupComplete ? ... : null` |
| `app/_layout.tsx:84` | `&& isSetupComplete && <CdPreviewOverlay>` | `&& isSetupComplete ? ... : null` |
| `app/_layout.tsx:163` | `guard={... && settings.isSuccess && ...}` | `guard={!!(... && settings.isSuccess && ...)}` |
| `app/(tabs)/sell.tsx:186` | `{thumbnail && <Image>}` | `{!!thumbnail && <Image>}` |
| `components/SellTopBar.tsx:39` | `{isOpen && <ChevronDown>}` | `{isOpen ? ... : null}` |
| `components/SellTopBar.tsx:44` | `{isOpen && <Text>● Connected</Text>}` | `{isOpen ? ... : null}` |
| `components/cart/CartPanel.tsx:128` | `{thumbnail && <Image>}` | `{!!thumbnail && <Image>}` |
| `components/cart/CartPanel.tsx:132` | `{item.variant && options && length>0 && ...}` | `{... ? (...) : null}` |
| `components/cart/CartPanel.tsx:225` | `{item.campaign && ...}` | `{item.campaign ? ... : null}` |
| `components/cart/CartPanel.tsx:710` | `{(A>0||B||C) && <Spinner>}` | `{A>0||B||C ? ... : null}` |

OrderChips 는 `jsx-no-leaked-render` 위반 0건 — 미수정.

---

## 회귀 스펙 (REQ 3)

`e2e/flows/m3-1130-b-text-node-sell.spec.ts` — 로컬 4/4 pass.

```
[M3-1130-B entering] "Unexpected text node" count = 0        ✓
[M3-1130-B entering 1050] "Unexpected text node" count = 0   ✓
[M3-1130-B state-transition] "Unexpected text node" count = 0 ✓
[M3-1130-B sell→checkout] "Unexpected text node" count = 0   ✓
```

---

## CI 잡별 표 (PR #316 · 커밋 98ca8f5)

| 잡 | 결과 | 시간 |
|---|---|---|
| route (workflow 1) | pass | 27s |
| lint | pass | 48s |
| route (workflow 2) | pass | 34s |
| unit-tests | pass | 44s |
| assertions | pass | 1m15s |
| flow-tests | pass | 36s |
| playwright | pass | 7m5s |
| heavy-cloud | skipping | — |

---

## 미확인 사항

- 실기(iPad) 에서 오류가 계속 발생한다면 OrderChips 내부 `phone_masked`·`points_balance` null 처리
  또는 CD 스냅샷 polling 사이 렌더 타이밍 문제일 가능성 → M1 팀과 공유 권장.
- `{thumbnail && <Image>}` 패턴은 Medusa 가 빈 문자열(`""`)을 thumbnail 로 반환하면
  text node 오류로 이어질 수 있음 → `!!` 로 방어 완료.
