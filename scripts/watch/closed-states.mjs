// M1-1212-F: 닫힘 상태 목록 한 곳. #249 체커(reqs-check)와 같은 값을 그대로 가져온다.
import { CLOSED_STATES } from '../ledger/reqs-check.mjs';

export { CLOSED_STATES };
/** 요구 목록(reqs-view)에서 숨기는 상태 */
export const isClosed = (st) => CLOSED_STATES.has(st);
/** 보관함에서 제외하는 상태 = 닫힘 + 실기(실기 대기는 Kyu 확인 목록에 있음) */
export const isArchiveExcluded = (st) => CLOSED_STATES.has(st) || st === '실기';
