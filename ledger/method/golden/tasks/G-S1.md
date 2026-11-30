# G-S1 — 앞 손님이 끝났는데도 POS 결제 버튼이 잠겨 있음

## 증상 (가게에서 본 대로)

POS 화면에서 결제(Payment) 버튼이 계속 비활성 상태다. 앞 손님이 번호 입력과
적립까지 완료해 CD 점유가 'finished' 상태가 됐는데도 버튼이 풀리지 않는다.

범위 밖: `cd-occupancy-server.spec.ts` 추가 — 채점 대상 아님.

## 인터페이스 계약

**모듈 경로**: `src/modules/register_session/lifecycle`

**export 이름**: `derivePaymentLocked`, `findCdOccupant`, `type LifecycleCandidate`

**함수 시그니처**:
- `derivePaymentLocked(occupant: { state: "in_progress" | "finished"; order_id: string | null } | null, snapshotOrderId: string | null): boolean`
- `findCdOccupant<T extends LifecycleCandidate>(snapshots: T[], now?: Date): { snapshot: T; state: "in_progress" | "finished" } | null`

**`derivePaymentLocked` 판정 규칙**:
- `occupant === null` → `false`
- `occupant.state !== "in_progress"` (예: `"finished"`) → `false`
- `occupant.state === "in_progress"` → `true`

**서버 필드**: 라우트 `GET /admin/pos/registers/:id/snapshot` 응답 → `payment_locked: boolean`

## 저장소

`https://github.com/CuriocityDevAi/storeport`

## 수정 전 커밋

`e749aac8`

## 워크트리 및 테스트 환경 준비

```bash
# 1. storeport 저장소에서 워크트리 생성
cd ~/projects/storeport
git worktree add ~/curiocity-live/G-S1-풀이 e749aac8

# 2. node_modules 심링크 (pnpm 가상 스토어 공유)
ln -s ~/projects/storeport/node_modules ~/curiocity-live/G-S1-풀이/node_modules
ln -s ~/projects/storeport/apps/commerce-core/node_modules ~/curiocity-live/G-S1-풀이/apps/commerce-core/node_modules
```

## 기존 테스트 실행

```bash
cd ~/curiocity-live/G-S1-풀이/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```
