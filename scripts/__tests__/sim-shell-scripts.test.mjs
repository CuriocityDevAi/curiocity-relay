// M2-1213-AN — 셸 화면 파일들을 index.html 이 부르는 순서대로 합쳤을 때 열리는가.
// 이 파일들은 맨 바깥 이름을 한자리에서 같이 쓴다. 두 파일이 같은 const 를 두면 git 은 충돌이라고 하지 않는데 뒤 파일이 통째로 안 돈다
// (#287 + #289 의 shellViewport — [경로 목록]이 안 열림). 실행: node --test scripts/__tests__/sim-shell-scripts.test.mjs
import { it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SHELL = path.resolve(import.meta.dirname, '../../sim/core/shell');
const files = [...fs.readFileSync(path.join(SHELL, 'index.html'), 'utf8').matchAll(/<script defer src="\.\/([\w-]+\.js)"><\/script>/g)].map((m) => m[1]);

it('셸 파일끼리 맨 바깥 이름이 안 부딪친다', () => {
  for (const f of ['reply.js', 'proposal.js', 'library.js', 'app.js']) assert.ok(files.includes(f), `index.html 에서 ${f} 를 못 찾음`);
  let before = '';
  for (const f of files) {
    const text = fs.readFileSync(path.join(SHELL, f), 'utf8') + '\n';
    assert.doesNotThrow(() => new vm.Script(text), `${f} 혼자서도 안 열림`);
    assert.doesNotThrow(() => new vm.Script(before + text), `${f} 가 앞의 파일과 같은 이름을 씀 — 이 파일 전체가 안 돈다`);
    before += text;
  }
});
