// M3-1218-A · U10 · 가짜 통로 묶음 입구.
export { readFakes, readRuntimes, RUNTIMES, blockedHosts, hostOf, matchesHost, matchesHostName, FAKE_KINDS, INJECT_KINDS } from './config.mjs';
export { guardFetch, installGuard, workerdOutbound, LeakBlocked } from './guard.mjs';
export { listProcesses, realScript, judgeRuntimes, unguardedRuntimes } from './processes.mjs';
export { isFakeValue, readFakeEnv, CREDENTIAL_KINDS } from './credentials.mjs';
export { createBox, PASS_ENV } from './isolate.mjs';
export { readFakeFiles } from './allow-files.mjs';
export { installNodeGuard } from './guard-node.mjs';
export { startFakes, steppingClock, counterIds, DEFAULT_HANDLERS, REQUIRED_CREDENTIALS } from './hub.mjs';
export { createWhatsappFake, messageFromSend, channelOf, threadKey, digitsOf } from './whatsapp.mjs';
export { createLlmFake, compileTable, textOf } from './llm.mjs';
