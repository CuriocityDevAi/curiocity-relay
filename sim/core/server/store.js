// 상태 저장·복원 — JSON 왕복 완전
// createStore(initial?) → { get, set, getJson, setJson, patch }

export function createStore(initial = {}) {
  // JSON 왕복으로 초기화해 참조 분리
  let _state = JSON.parse(JSON.stringify(initial));

  function get() {
    return JSON.parse(JSON.stringify(_state));
  }

  function set(next) {
    _state = JSON.parse(JSON.stringify(next));
  }

  function patch(partial) {
    _state = JSON.parse(JSON.stringify({ ..._state, ...partial }));
  }

  function getJson() {
    return JSON.stringify(_state);
  }

  function setJson(json) {
    _state = JSON.parse(json);
  }

  return { get, set, patch, getJson, setJson };
}
