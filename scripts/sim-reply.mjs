#!/usr/bin/env node
// scripts/sim-reply.mjs — M1-1213-Y (D4): 오케가 설계심 채널에 답 · 화면 제안 · 합본을 올린다. 검사와 올리기 = sim/core/store/outbox.mjs
const USAGE = `쓰는 법 (맨 끝에 --dry-run 을 붙이면 검사만 하고 안 올린다)

  답    node scripts/sim-reply.mjs reply --bubble <BB-…> --n 1 --cause "<원인 한 줄>" --result <재생 기록>/result.json
        판정(고쳐짐 · 재현 안 됨 · 안 고쳐짐 · 사람이 봐야 함)과 전 · 후 사진은 재생 결과에서 읽는다 (사진을 바꾸려면 --before <사진> · --after <사진>)
        재생을 --before 없이 걸었으면 "고치기 전과 견주지 않음"으로 올라간다
        안 고쳐짐(빨강)은 거절한다. 그래도 Kyu 에게 보여야 하면 --post-not-fixed
        재생을 안 했으면 --result 대신  --no-replay "<이유>" [--case <FC-…>] [--code pos=<sha>]
  제안  node scripts/sim-reply.mjs proposal --bubble <BB-…> --n 1 --title "<제목>" --html <시안.html>
          --code pos=<sha> --base-at <기준 코드의 시각> --change pos,<화면>,<부품 testid> [--change …] [--on-top-of <BB-…>/<n>]
  합본  node scripts/sim-reply.mjs merge --id <합본 번호> --html <합본.html> --code pos=<sha> --base-at <시각> --from <BB-…>/<n> [--from …]

올리기 전에 온전한 전화번호가 있는지 본다. 그래도 못 잡는 것이 있으니 눈으로 한 번 더 볼 것:
  칸(<div> · <td>)이나 <br> 로 쪼갠 번호 · 스크립트에서 이어 붙이는 번호 · 08/62/8 로 시작하지 않는 번호(집 전화 · 외국) · 사진 속 작은 글씨나 흐린 글씨
  사이가 드문 꼴로 나눈 번호(공백 4칸 이상 · 이모지 · ~ · 쉼표 · ][ · 띄어 쓴 / 나 ·)
나란히 쓴 금액 · 시각 · 날짜는 통과한다 (Rp 8.000 - 12.000 · 08.00 - 21.00). 그래도 번호로 잘못 걸리면 사이에 → 나 ~ 를 쓴다 (Rp 82.950 → 83.125)
아무 설정이 없으면 실제 채널에 올라간다. 잘못 올렸으면 같은 번호로 못 고친다 — 채널 저장소에서 git revert <커밋> 하고 push (기록에는 남는다)

답 · 제안이 올라가면 그 말풍선의 intake/<앱>/<BB-…>.json(앱 = --app) 을 "답 옴"(answered)으로 적는다 (설계심 화면의 상태 줄 · M1-1217-TA).
  intake 를 못 적어도 답은 이미 올라간 것이라 종료 코드는 0 — 경고 줄만 나온다. 합본(merge)은 intake 를 안 건드린다.

종료 코드: 0 올림(또는 검사 통과) · 1 거절(모양이 틀림 · 아무것도 안 올림) · 2 채널에 못 닿음 · 3 명령을 잘못 씀
환경변수: SIM_CHANNEL_REPO 채널 주소 · SIM_CHANNEL_TEST=1 이면 _test/ 밑에 올림 · --app 기본 meros-pos-cd`;

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { makeMerge, makeProposal, makeReply, maskPhones, publish, Refusal, replayOf } from '../sim/core/store/outbox.mjs';
import { judgedOf } from '../sim/core/store/judged.mjs';
import { intakeBody, intakeMsg, intakeNext } from './sim-channel-watch.mjs';

// 화면(shell/reply.js JUDGED)의 딱지와 같은 말
const JUDGED = { fixed: '고쳐짐', not_reproduced: '재현 안 됨 — ✓ 가 막힌다', not_fixed: '안 고쳐짐 — ✓ 가 막힌다', human: '사람이 봐야 함 — ✓ 를 누르면 한 번 더 묻는다', none: '고치기 전과 견주지 않음 — ✓ 를 누르면 한 번 더 묻는다' };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = process.env.SIM_CHANNEL_REPO ?? 'https://github.com/CuriocityDevAi/curiocity-sim-channel.git';

class Misuse extends Error {}
const one = { type: 'string' }, many = { type: 'string', multiple: true };
const COMMON = { app: one, code: many, 'dry-run': { type: 'boolean' } };
const KINDS = {
  reply: { need: ['bubble', 'n', 'cause'], options: { bubble: one, n: one, cause: one, result: one, before: one, after: one, 'no-replay': one, case: one, 'post-not-fixed': { type: 'boolean' } } },
  proposal: { need: ['bubble', 'n', 'title', 'html', 'code', 'base-at', 'change'], options: { bubble: one, n: one, title: one, html: one, 'base-at': one, change: many, 'on-top-of': one } },
  merge: { need: ['id', 'html', 'code', 'base-at', 'from'], options: { id: one, html: one, 'base-at': one, from: many } },
};

const codes = (list) => Object.fromEntries((list ?? []).map((v) => { const i = v.indexOf('='); return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + 1)]; }));
const ref = (v) => { const m = /^(BB-[\w-]+)\/(\d+)$/.exec(v); if (!m) throw new Misuse(`<BB-…>/<번호> 모양이어야 함`); return { bubble: m[1], n: Number(m[2]) }; };
function change(v) {
  const p = v.split(',').map((s) => s.trim());
  if (p.length !== 3) throw new Misuse('--change 는 앱,화면,부품 세 칸이어야 함');
  return { app: p[0], screen: p[1], testid: p[2] };
}

function replyInput(v) {
  if (!!v.result === (v['no-replay'] !== undefined)) throw new Misuse('--result 와 --no-replay 중 하나만 써야 함');
  const common = { bubble: v.bubble, n: Number(v.n), cause: v.cause, before: v.before, after: v.after, notFixedOk: v['post-not-fixed'] };
  if (!v.result) return { ...common, replay: { color: null, why: v['no-replay'], case_id: v.case, code: v.code && codes(v.code) } };
  if (v.case || v.code) throw new Misuse('--result 를 쓰면 케이스와 코드는 그 파일에서 읽음 — --case · --code 를 빼야 함');
  let result;
  try { result = JSON.parse(fs.readFileSync(v.result, 'utf8')); } catch { throw new Refusal('재생 결과 파일을 읽을 수 없음'); }
  const { replay, shot, beforeShot } = replayOf(result, v.bubble);
  return { ...common, replay, before: v.before ?? beforeShot, after: v.after ?? shot };
}

/**
 * 답 · 제안이 올라간 뒤 그 말풍선의 intake 를 answered 로 (없던 항목이면 새로 · task · hub 는 있으면 남김) — publish 와 같은 길로 올린다.
 * 자리 = intake/<app>/<id>.json (app = --app · 감시 장치와 같은 규칙) · 앞 기록은 새 자리 → 옛 평평한 자리 intake/<id>.json 순으로 읽는다.
 */
function intakeAnswered(app, id, answer, now = () => new Date().toISOString()) {
  const item = {
    what: `intake: ${id} answered -`,
    files: [[['intake', app, `${id}.json`], '']],
    guard(ch) {
      let prev = null;
      for (const p of [[app, `${id}.json`], [`${id}.json`]]) {
        try { prev = JSON.parse(fs.readFileSync(ch.at('intake', ...p), 'utf8')); break; } catch { /* 없음 → 다음 자리 · 둘 다 없으면 없던 항목(손 발부 등) */ }
      }
      const next = intakeNext(prev, { id, app, state: 'answered', answer, at: now() }, { force: true });
      if (!next) throw new Refusal('같은 답이 이미 intake 에 적혀 있음');
      item.files[0][1] = intakeBody(next);
      item.what = intakeMsg(next);
    },
  };
  return item;
}

async function main([kind, ...argv]) {
  if (!kind || ['-h', '--help', 'help'].includes(kind)) { console.log(USAGE); return kind ? 0 : 3; }
  const spec = KINDS[kind];
  if (!spec) throw new Misuse(`모르는 종류: ${kind} (reply · proposal · merge)`);
  let v;
  try { v = parseArgs({ args: argv, options: { ...COMMON, ...spec.options }, strict: true }).values; } catch (e) { throw new Misuse(e.message.split('\n')[0]); }
  const lost = spec.need.filter((k) => v[k] === undefined);
  if (lost.length) throw new Misuse(`빠진 것: ${lost.map((k) => '--' + k).join(' ')}`);

  const app = v.app ?? 'meros-pos-cd';
  if (!/^[\w-]+$/.test(app)) throw new Misuse('--app 모양이 아님');
  let config;
  try { config = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', app, 'sim.config.json'), 'utf8')); } catch { throw new Misuse(`앱 설정을 읽을 수 없음: ${app}`); }
  const rules = { lanes: [...new Set([...Object.keys(config.build_sources ?? {}), 'server'])], apps: (config.apps ?? []).map((a) => a.id) };

  const base = { code: codes(v.code), at: v['base-at'] };
  const answer = kind === 'reply' ? replyInput(v) : null;
  const item = answer ? await makeReply(answer, rules)
    : kind === 'proposal' ? await makeProposal({ bubble: v.bubble, n: Number(v.n), title: v.title, html: v.html, base, changes: v.change.map(change), onTopOf: v['on-top-of'] ? ref(v['on-top-of']) : null }, rules)
      : await makeMerge({ id: v.id, html: v.html, base, from: v.from.map(ref) }, rules);
  const done = await publish(item, { repo: REPO, test: (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1', dryRun: v['dry-run'] });
  console.log(`${done.pushed ? `올림 · ${item.what} · 커밋 ${done.commit.slice(0, 9)}` : `검사 통과 · 안 올림 (--dry-run) · ${item.what}`}\n${done.files.map((f) => '  ' + f).join('\n')}`);
  if (done.pushed && kind !== 'merge') {
    const answerRef = { kind: kind === 'reply' ? 'reply' : 'proposal', ref: kind === 'reply' ? done.files[0] : path.dirname(done.files[0]) };
    try {
      const got = await publish(intakeAnswered(app, v.bubble, answerRef), { repo: REPO, test: (process.env.SIM_CHANNEL_TEST ?? '').trim() === '1' });
      console.log(`  ${got.files[0]} → 답 옴 (${answerRef.kind})`);
    } catch (e) { console.log(`경고: intake 를 "답 옴"으로 못 적음 — 답은 올라감 · 화면 상태 줄만 늦음: ${maskPhones(String(e.message).split('\n')[0])}`); }
  }
  if (answer) console.log(`Kyu 화면의 판정: ${JUDGED[judgedOf(answer.replay)]}`);
  if (answer && !answer.before) console.log('참고: 고치기 전 사진 없이 올림 — 화면에는 고친 뒤 사진만 보인다');
  return 0;
}

try { process.exitCode = await main(process.argv.slice(2)); } catch (e) {
  const [label, code] = e instanceof Refusal ? ['거절', 1] : e instanceof Misuse ? ['명령을 잘못 씀', 3] : ['못 올림', 2];
  console.error(`${label}: ${maskPhones(e.message)}${code === 3 ? '  (쓰는 법: node scripts/sim-reply.mjs --help)' : ''}`);
  process.exitCode = code;
}
