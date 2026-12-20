// sim/core/replay/ports.mjs — 포트를 보는 두 가지. 띄우기(stack.mjs)와 레시피(../boot/run.mjs)가 같이 쓴다.
import { execFileSync } from 'node:child_process';

/** 상시 서버 자리 — 설정에 잘못 적혀 있어도 고르지 않는다. */
export const ALWAYS_ON = [8093, 8094, 8095, 8096, 8097, 8098];
export const listeners = (port) => { try { return execFileSync('lsof', ['-ti', `:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').filter(Boolean).map(Number); } catch { return []; } };
