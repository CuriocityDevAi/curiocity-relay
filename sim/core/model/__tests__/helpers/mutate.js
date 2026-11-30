// 테스트 헬퍼 · 머신 설정 복제 후 mutator 적용해 새 머신을 돌려준다.
// MEROS 원본은 건드리지 않는다.

import { setup } from "xstate";

export function mutateMachine(baseMachine, mutator) {
  const cfg = structuredClone(baseMachine.config);
  mutator(cfg);
  return setup({ types: { events: {}, context: {} } }).createMachine(cfg);
}
