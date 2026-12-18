// M2-1217-AR · U9 · 레인 종류 → 그리는 모듈 고르기(셸에 끼우는 자리).
// 셸 연결(한 줄)은 U5 몫: const make = (await import('./lanes/index.mjs')).laneMaker(lane.kind)
// 계약 v3 레인 종류 = web | chat | events | native. 아직 없는 종류는 null → 셸이 지금처럼(또는 "아직 못 띄움") 처리.

import { createChatLane } from './chat/render.mjs';
import { createEventsLane } from './events/render.mjs'; // U11 · events 레인

export const LANE_KINDS = Object.freeze(['web', 'chat', 'events', 'native']);

const MAKERS = Object.freeze({
  chat: createChatLane,
  events: createEventsLane,
  // web: 지금 셸(iframe)이 그린다 · native: 예약(코어 미지원)
});

/** 레인 종류 → (lane, opts) => { kind, mount, update, snapshot } 만들기 · 없으면 null. */
export function laneMaker(kind) {
  return Object.prototype.hasOwnProperty.call(MAKERS, kind) ? MAKERS[kind] : null;
}
