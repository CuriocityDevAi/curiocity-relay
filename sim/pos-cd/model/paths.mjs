// 상태 기계에서 가능한 경로를 뽑아 paths.json 으로 저장.
//
// 규칙 (리포 README 와 queue 지시):
//   - 끝 상태(next_customer_wait) 까지의 경로
//   - 순환 최대 1회 (자기 자신으로 가는 self-transition 은 길이 0 짜리 사이클 =
//     @xstate/graph 의 simple-path 가 자동으로 걸러낸다 — 두 번 방문 금지)
//   - 경로 상한 200 (초과 시 리포트에 기록)
//   - 경로 id = 이벤트 시퀀스의 SHA-256 앞 10자. 모델이 일부 바뀌어도 이벤트 열이
//     같으면 id 가 유지됨 → 안정적.

import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getShortestPaths, getSimplePaths } from "@xstate/graph";
import { posCdMachine, EVENT_NAMES } from "./pos-cd.machine.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PATHS_JSON = resolve(__dirname, "paths.json");
const PATHS_LIMIT = 200;

// ────────────────────────────────────────────────────────────────────────
//  경로 생성
// ────────────────────────────────────────────────────────────────────────

/**
 * @xstate/graph 는 v5 에서 시뮬레이션용 이벤트 목록을 자동으로 추론한다. 다만
 * 시뮬레이터 결정론을 위해 명시적으로 이벤트 샘플 생성을 지정한다.
 */
function makeEvents() {
  return EVENT_NAMES.map((type) => ({ type }));
}

/**
 * paths 함수. XState v5 API 는 iterator 를 돌려주므로 Array 로 수집.
 */
export function enumeratePaths({ limit = PATHS_LIMIT } = {}) {
  const events = makeEvents();
  // getSimplePaths: 각 상태를 두 번 이상 지나지 않는 모든 경로 (순환 금지).
  const simple = getSimplePaths(posCdMachine, { events });

  // next_customer_wait 로 끝나는 경로만.
  const filtered = [];
  for (const p of simple) {
    const path = extractPath(p);
    if (path.states[path.states.length - 1] === "next_customer_wait") {
      filtered.push(path);
    }
  }

  // 이벤트 시퀀스 해시로 중복 제거.
  const seen = new Map();
  for (const p of filtered) {
    const sig = p.events.join("|");
    if (!seen.has(sig)) seen.set(sig, p);
  }
  const unique = Array.from(seen.values());

  // 정렬 — 사전식 (안정성 · 결정성)
  unique.sort((a, b) => {
    const sa = a.events.join("|");
    const sb = b.events.join("|");
    if (sa === sb) return 0;
    return sa < sb ? -1 : 1;
  });

  // 전체 커버 보장을 위한 그리디 선택.
  // (1) 각 경로가 채우는 cells 집합을 구한다.
  // (2) 가장 많은 새 cell 을 추가하는 경로를 반복해 선택 — 모든 cell 이 덮일 때까지.
  // (3) 그 뒤 남은 경로들은 최단 → 사전순으로 limit 까지 채운다.
  const withMeta = unique.map((p) => ({
    ...p,
    id: hashId(p.events),
    title: makeTitle(p.events),
    cells: collectCells(p.states),
  }));

  const selected = greedyCoverSelect(withMeta, limit);

  return {
    paths: selected,
    truncated: unique.length > limit,
    totalBeforeLimit: unique.length,
  };
}

function greedyCoverSelect(allPaths, limit) {
  const chosen = [];
  const covered = new Set();
  const remaining = new Set(allPaths.map((_, i) => i));

  // 1 단계: 커버리지 그리디
  while (remaining.size > 0 && chosen.length < limit) {
    let bestIdx = -1;
    let bestGain = 0;
    let bestPath = null;
    for (const idx of remaining) {
      const p = allPaths[idx];
      let gain = 0;
      for (const c of p.cells) if (!covered.has(c)) gain++;
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = idx;
        bestPath = p;
      }
    }
    if (bestIdx === -1) break; // 추가 cover 없음
    chosen.push(bestPath);
    for (const c of bestPath.cells) covered.add(c);
    remaining.delete(bestIdx);
  }

  // 2 단계: 남은 자리 채우기 — 짧은 경로 우선 (사전순 안정)
  const rest = Array.from(remaining)
    .map((i) => allPaths[i])
    .sort((a, b) => {
      if (a.events.length !== b.events.length)
        return a.events.length - b.events.length;
      return a.events.join("|").localeCompare(b.events.join("|"));
    });
  for (const p of rest) {
    if (chosen.length >= limit) break;
    chosen.push(p);
  }

  return chosen;
}

// ────────────────────────────────────────────────────────────────────────
//  헬퍼
// ────────────────────────────────────────────────────────────────────────

function extractPath(p) {
  // v5 StatePath: { state: StateSnapshot, steps: [{state, event}], weight }
  // 각 step.state 는 '그 step 이 끝난 뒤' 의 state 가 아니라 '전이 전' state 다.
  // 첫 step.event = xstate.init.
  const steps = p.steps || [];
  const events = [];
  const states = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const stateValue = stateValueToString(s.state?.value ?? s.state);
    if (i === 0) {
      states.push(stateValue); // 초기 상태
      continue;
    }
    events.push(s.event?.type ?? String(s.event));
    states.push(stateValue);
  }
  // 마지막 state = p.state (최종).
  const finalVal = stateValueToString(p.state?.value ?? p.state);
  if (states[states.length - 1] !== finalVal) {
    states.push(finalVal);
  }
  return { events, states };
}

function stateValueToString(v) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") {
    // nested state 처리 (현재 모델은 평평하지만 안전장치).
    return Object.keys(v).join(".");
  }
  return String(v);
}

function hashId(events) {
  const h = createHash("sha256");
  h.update(events.join("|"));
  return h.digest("hex").slice(0, 10);
}

function makeTitle(events) {
  // 사람이 읽는 한국어 한 줄 요약. 주요 이벤트만 뽑아서 축약.
  const tagMap = {
    SESSION_OPENED: "시작",
    ITEM_ADDED: "상품",
    CHECKOUT_OPENED: "체크아웃",
    TENDER_CASH: "현금",
    TENDER_CARD: "카드",
    TENDER_SPLIT: "나눠결제",
    TENDER_QRIS: "QRIS",
    QR_GENERATED: "QR생성",
    PHONE_ASKED: "번호묻기",
    PHONE_TYPED: "번호입력",
    PHONE_OK: "OK",
    PHONE_OK_FIRSTVISIT: "OK(신규)",
    PHONE_YES: "Yes",
    PHONE_SKIP: "Skip",
    PHONE_CHANGE: "번호수정",
    PHONE_REENTER: "Re-enter",
    PHONE_ASKAGAIN: "Ask again",
    CASH_PAID: "현금결제완료",
    QRIS_PAID: "QRIS결제완료",
    QRIS_CANCELLED: "QRIS취소",
    PAYMENT_FAILED: "결제실패",
    HAND_OVER: "Hand over",
    CD_RELEASED: "CD해제",
    RESET_ICON_CLICKED: "리셋아이콘",
    NEXT_CUSTOMER: "다음손님",
    NEXT_CART_PAY_ATTEMPT: "#2결제시도",
    TICK_5S: "5초",
    TICK_20S_IDLE: "20초무입력",
    RECEIPT_SHOWN: "영수증",
    ITEM_REMOVED: "상품제거",
  };
  const parts = events.map((e) => tagMap[e] || e);
  return parts.join(" → ");
}

function collectCells(states) {
  const out = new Set();
  for (const s of states) {
    const meta = posCdMachine.config.states?.[s]?.meta;
    if (meta?.cells) for (const c of meta.cells) out.add(c);
  }
  return Array.from(out);
}

// ────────────────────────────────────────────────────────────────────────
//  실행
// ────────────────────────────────────────────────────────────────────────

if (import.meta.url === `file://${process.argv[1]}`) {
  const { paths, truncated, totalBeforeLimit } = enumeratePaths();
  const payload = {
    generatedAt: new Date().toISOString(),
    machineId: "pos-cd",
    limit: PATHS_LIMIT,
    truncated,
    totalBeforeLimit,
    count: paths.length,
    paths,
  };
  writeFileSync(PATHS_JSON, JSON.stringify(payload, null, 2) + "\n");
  console.log(
    `paths.json: ${paths.length} 경로 (총 ${totalBeforeLimit} · 상한 ${PATHS_LIMIT} · ${truncated ? "상한 적용됨" : "상한 미달"})`,
  );
}
