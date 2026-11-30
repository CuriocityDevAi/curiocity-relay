// MEROS POS↔CD · 코어 경로 생성기에 어댑터 입력(기계·라벨·분류)을 꽂은 얇은 래퍼.
// 테스트·툴링에서 app-level API 로 쓰라고 둔다.

import { enumeratePaths as coreEnumerate } from "../../../core/model/paths.mjs";
import {
  posCdMachine,
  EVENT_NAMES,
  terminalStates,
  titleOf,
  stepTitleOf,
  kindOf,
} from "./machine.js";

export function enumeratePaths(opts = {}) {
  return coreEnumerate({
    machine: posCdMachine,
    EVENT_NAMES,
    terminalStates,
    titleOf,
    stepTitleOf,
    kindOf,
    ...opts,
  });
}
