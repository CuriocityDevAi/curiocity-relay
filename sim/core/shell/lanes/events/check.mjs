#!/usr/bin/env node
// M2-1218-F · 이벤트 레인 설정 검사. 사용: node sim/core/shell/lanes/events/check.mjs <manifest.json> ...
// 설정이 틀리면 종료 코드 1 · 자유 문장을 보이기로 한 설정은 경고 한 줄(종료 코드 0).
import fs from 'node:fs';
import { eventsWarnings } from './model.mjs';

let bad = 0;
for (const file of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const lane of ((j.manifest ?? j).lanes ?? []).filter((l) => l.kind === 'events')) {
    try {
      const w = eventsWarnings(lane);
      console.log(w.length ? w.map((x) => `${file} · ${lane.id} · ${x}`).join('\n') : `ok ${file} · ${lane.id}`);
    } catch (e) { bad += 1; console.log(`틀림 ${file} · ${lane.id} · ${e.message}`); }
  }
}
process.exit(bad ? 1 : 0);
