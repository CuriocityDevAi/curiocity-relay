// MEROS POS↔CD · 코어 matchTrace 에 기계·이벤트 목록을 꽂은 얇은 래퍼.

import { matchTrace as coreMatch } from "../../../core/model/match.js";
import { posCdMachine, EVENT_NAMES } from "./machine.js";

export function matchTrace(trace, paths) {
  return coreMatch(trace, paths, { machine: posCdMachine, EVENT_NAMES });
}

export default matchTrace;
