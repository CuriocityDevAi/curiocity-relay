// M0-1219-EU — 틀마다 준 허락을 그대로 못 박는다. 칸은 내려받기까지, 시안 틀은 그대로. 실행: node --test sim/core/shell/__tests__/frame-sandbox.test.mjs
import { it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const LANE = 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads';
const MOCK = 'allow-scripts allow-forms allow-modals';
const grants = (file) => [...fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8').matchAll(/(?:sandbox[:=] ?|'sandbox )['"]?(allow-[a-z -]+)['"]/g)].map((m) => m[1]);

for (const [file, want] of [
  ['shell/app.js', LANE], ['build/dev-host.html', LANE],
  ['shell/merge.js', MOCK], ['shell/proposal.js', MOCK], ['build/routes/merge.mjs', MOCK], ['build/routes/proposal.mjs', MOCK],
]) it(`${file} 의 틀 허락`, () => assert.deepEqual(grants(file), [want]));
