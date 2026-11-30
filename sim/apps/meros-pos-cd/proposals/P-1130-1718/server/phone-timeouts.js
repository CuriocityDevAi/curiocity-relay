// sim/apps/meros-pos-cd/proposals/P-1130-1718/server/phone-timeouts.js
//
// M1-1130-AI · 제안 P-1130-1718 가짜 서버 제안판 (ledger/decision-kyu-cd-handover-phone-20261130-1718.md)
//   storeport proposal 브랜치 lifecycle.ts 의 isHandoverResetDue · isKeypadIdleSkipDue 와
//   같은 pure 판정자 · 같은 전이 모양을 가짜 서버에도 얹는다. 설계심이 키 1 눌렀을 때
//   이 차이가 켜지면 30초 빨리 감기로 R-A·R-B 가 그대로 재현되어야 한다.
//
//   R-A — Hand over 뒤 무입력 handover_wait_sec (기본 30s, 매장 설정) → cd_released_at=now.
//   R-B — 손님 keypad idle(last_digit_at 기준) keypad_timeout_sec (기본 30s) → SKIP.
//
//   두 판정은 서로 배타 — last_digit_at null 이면 R-A, 세팅됐으면 R-B.

export function isHandoverResetDue(snapshot, now, handoverWaitSec) {
  if (!handoverWaitSec || handoverWaitSec <= 0) return false;
  if (!snapshot) return false;
  if (snapshot.snapshot_state !== 'paid') return false;
  if (snapshot.cd_released_at) return false;
  if (!snapshot.cd_release_requested_at) return false;
  if (snapshot.last_digit_at) return false;
  if (snapshot.phone_partial) return false;
  if (snapshot.customer_phone) return false;
  const reqAt = new Date(snapshot.cd_release_requested_at).getTime();
  const elapsed = now.getTime() - reqAt;
  return elapsed >= handoverWaitSec * 1000;
}

export function isKeypadIdleSkipDue(snapshot, now, keypadTimeoutSec) {
  if (!keypadTimeoutSec || keypadTimeoutSec <= 0) return false;
  if (!snapshot) return false;
  if (snapshot.cd_released_at) return false;
  if (snapshot.customer_phone) return false;
  if (!snapshot.last_digit_at) return false;
  const flow = snapshot.customer_flow_state ?? null;
  const inEntryFlow =
    flow === 'entering' || flow === 'first_visit' || flow === 'confirming';
  if (!inEntryFlow) return false;
  const digitAt = new Date(snapshot.last_digit_at).getTime();
  const elapsed = now.getTime() - digitAt;
  return elapsed >= keypadTimeoutSec * 1000;
}

// 세션 단위 N 건 스냅샷 스캔 — storeport service.applyPhoneTimeoutsForRegister 와 동형.
// 가짜 서버는 세션이 하나뿐(SIM_REGISTER_ID)이지만 인터페이스를 같게 유지.
// store = liveStore (snapshots 배열). settings = { handover_wait_sec, keypad_timeout_sec }.
export function applyPhoneTimeouts(store, now, settings) {
  const snaps = Array.isArray(store.snapshots) ? store.snapshots : [];
  const released = [];
  const skipped = [];
  const nowIso = now.toISOString();
  let mutated = false;
  for (const s of snaps) {
    if (s.snapshot_state !== 'paid') continue;
    if (s.cd_released_at) continue;
    if (isHandoverResetDue(s, now, settings.handover_wait_sec)) {
      s.cd_released_at = nowIso;
      s.phone_partial = null;
      s.updated_at = nowIso;
      released.push(s.id);
      mutated = true;
      continue;
    }
    if (isKeypadIdleSkipDue(s, now, settings.keypad_timeout_sec)) {
      s.skipped_at = nowIso;
      s.phone_entry_state = 'skipped';
      s.customer_flow_state = 'skipped';
      s.updated_at = nowIso;
      skipped.push(s.id);
      mutated = true;
    }
  }
  if (mutated && typeof store.patch === 'function') {
    store.patch({ snapshots: snaps });
  }
  return { released, skipped };
}
