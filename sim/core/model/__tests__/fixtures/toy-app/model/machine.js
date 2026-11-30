// 장난감 상태 기계: 4 상태 · 4 이벤트. "제품 두 번째" 가 코어를 그대로 쓸 수
// 있는지만 검증하는 fixture. MEROS 이름 같은 제품 특화 어휘를 쓰지 않는다.
import { setup } from "xstate";

export const EVENT_NAMES = ["OPEN", "CHOOSE", "PAY", "DONE"];
export const terminalStates = ["closed"];

export const machine = setup({
  types: { events: {}, context: {} },
}).createMachine({
  id: "toy",
  initial: "idle",
  states: {
    idle: {
      meta: { expect: { stage: "대기" }, cells: ["TOY-01"] },
      on: { OPEN: "menu" },
    },
    menu: {
      meta: { expect: { stage: "고르는 중" }, cells: ["TOY-02"] },
      on: { CHOOSE: "pay" },
    },
    pay: {
      meta: { expect: { stage: "결제" }, cells: ["TOY-03"] },
      on: { PAY: "done" },
    },
    done: {
      meta: { expect: { stage: "완료" }, cells: ["TOY-04"] },
      on: { DONE: "closed" },
    },
    closed: {
      meta: { expect: { stage: "닫힘" }, cells: ["TOY-05"] },
    },
  },
});

// 장난감 어댑터는 titleOf / stepTitleOf / kindOf 모두 생략해 기본값(코어 fallback)이
// 쓰이는 걸 테스트에서 확인한다.
