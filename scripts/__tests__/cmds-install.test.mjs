// M1-1213-AA: 설치가 ~/.zshrc 에서 "옛 이름 정의 줄 + 자기 구역" 말고는 한 글자도 안 바꾸는지 — 모양별 (전부 임시 HOME)
// 실행: node --test scripts/__tests__/cmds-install.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRE = '# [cmds 옛 이름] ';
const ZONE = '# >>> curiocity cmds >>>\nexport PATH="$HOME/.curiocity-cmds/bin:$PATH"\n# <<< curiocity cmds <<<\n';
const newHome = () => { const h = fs.mkdtempSync(path.join(os.tmpdir(), 'cmds-inst-')); return { h, rc: path.join(h, '.zshrc') }; };
const run = (h, ...args) => spawnSync('bash', [path.join(SCRIPTS, 'cmds/install.sh'), 'mbp', ...args],
  { env: { ...process.env, HOME: h, CMDS_BASE: `file://${SCRIPTS}` }, encoding: 'utf8', input: '' });
const read = (f) => fs.readFileSync(f, 'utf8');
const baks = (h) => fs.readdirSync(h).filter((f) => f.startsWith('.zshrc.bak-cmds-'));
// 기대값 = 원본에서 off 번째 줄(1부터)만 앞에 표시를 붙이고, 끝에 빈 줄 하나와 우리 구역
const expected = (src, off) => {
  const l = src.split(/(?<=\n)/).map((x, i) => (off.includes(i + 1) ? PRE + x : x)).join('');
  return (l && !l.endsWith('\n') ? `${l}\n` : l) + (l ? '\n' : '') + ZONE;
};
const K = 'export KEEP=1\nmyfn() {\n  echo mine\n}\n'; // 절대 꺼지면 안 되는 이웃

// [모양, 원본, 주석 처리돼야 하는 줄 번호, "직접 확인" 에 나와야 하는 줄 번호]
const SHAPES = [
  ['리뷰① 함수 끝에 ;', `hubs() { echo x; };\n${K}`, [1], []],
  ['리뷰② 한 줄에 함수 둘', `hubs() { echo x; }; other() { echo y; }\n${K}`, [], [1]],
  ['리뷰③ 닫는 } 가 들여쓰기됨', `hubs() {\n  echo x\n  }\n${K}`, [], [1]],
  ['리뷰④ alias 뒤에 다른 명령', `alias hubs='x'; export K2=1\n${K}`, [], [1]],
  ['한 줄에 옛 alias 여러 개', `alias hubs='x'; alias hv="y"\nalias airstat=a hubview='b c'\n${K}`, [1, 2], []],
  ['한 alias 문에 다른 이름이 섞임', `alias hubs='x' ll2='ls'\nalias ll3='ls' hv='y'\n${K}`, [], [1, 2]],
  ['여러 줄 함수 (안에 { } · ${ } · 따옴표)', `function hubview {\n  if true; then { echo "\${1:-}}"; }; fi\n  awk '{print}' /dev/null\n}\nhv () {\n  echo 1\n}\n${K}`, [1, 2, 3, 4, 5, 6, 7], []],
  ['&& 로 이어진 줄', `true && alias hubs='x'\nalias hv='x' && export K2=1\ntrue &&\nalias hubview='x'\n${K}`, [], [1, 2, 4]],
  ['\\ 로 이어진 줄', `alias hubs='x' \\\n  ll2='ls'\nalias ll3='ls' \\\n  hv='y'\n${K}`, [], [1, 4]],
  ['따옴표 안에 옛 이름이 든 다른 명령', `echo "alias hubs='x'"\nalias note='echo hubs; alias hv=1'\n${K}`, [], []],
  ['여러 줄 따옴표 · heredoc 안의 옛 이름', `X='\nalias hubs=1\n'\ncat >/dev/null <<EOT\nalias hv='x'\nhubs() { echo; }\nEOT\n${K}`, [], [2, 5, 6]],
  ['주석 안의 옛 이름', `# alias hubs='x'\n  # hv() { don't }\nalias gs='git' # hubs\n${K}`, [], []],
  ['탭 · 공백 들여쓰기', `\talias hubs='x'\n  hv() {\n    echo 1\n  }\n${K}`, [1, 2, 3, 4], []],
  ['if 안의 정의', `if true; then\n  alias hubs='x'\n  export K2=1\nfi\n${K}`, [2], []],
  ['여러 줄 alias 값', `alias hubs='a\nb'\n${K}`, [], [1]],
  ['비슷한 다른 이름', `alias hubs2='x'\nhubview-live2() { echo live; }\nalias airport=1\nhv=3\n${K}`, [], []],
  ['이스케이프된 작은따옴표 뒤 명령', `alias hubs='it'\\''s'; export K2=1\nalias hv='it'\\''s; x'\n${K}`, [2], [1]],
  ['CRLF', "export KEEP=1\r\nalias hubs='x'\r\nalias ll='ls'\r\n", [2], []],
  ['끝에 빈 줄 여러 개', `alias hubs='x'\n${K}\n\n\n`, [1], []],
  ['끝 줄바꿈 없음', `${K}alias hubs='x'`, [5], []],
  ['빈 파일', '', [], []],
  ['옛 끼어들기 hubview-live (alias · 함수) · 다른 끼어들기 이름은 둠', `alias hubview-live='bash ~/x.sh'\nhubview-live() {\n  echo live\n}\nalias hubs-live='y'\nhvl() { echo; }\n${K}`, [1, 2, 3, 4], []],
];
const listed = (out, n) => new RegExp(`^ +${n}줄: `, 'm').test(out);
for (const [name, src, off, look] of SHAPES) {
  test(`모양: ${name}`, () => {
    const { h, rc } = newHome(); fs.writeFileSync(rc, src);
    const p = run(h, '--preview'); assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.equal(read(rc), src); assert.deepEqual(fs.readdirSync(h), ['.zshrc']); // 미리 보기 = 아무것도 안 바꿈
    const r = run(h); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(read(rc), expected(src, off));
    const [offPart, lookPart = ''] = p.stdout.split('직접 확인하세요');
    for (const n of off) assert.ok(listed(offPart, n), `미리 보기에 ${n}줄\n${p.stdout}`);
    for (const n of look) assert.ok(listed(lookPart, n), `직접 확인에 ${n}줄\n${p.stdout}`);
    if (!look.length) assert.equal(lookPart, '');
    const once = read(rc); assert.equal(run(h).status, 0); // 두 번 설치 = 그대로
    assert.equal(read(rc), once); assert.equal(baks(h).length, 1);
    const undo = r.stdout.match(/되돌리기: (.*)/)[1]; // 안내한 그 한 줄을 그대로 실행
    assert.equal(spawnSync('bash', ['-c', undo.replace(/ && exec zsh$/, '')], { env: { ...process.env, HOME: h } }).status, 0);
    assert.equal(read(rc), src);
  });
}

test('파일 없음: 미리 보기는 만들지 않고, 설치는 우리 구역만', () => {
  const { h, rc } = newHome(); assert.equal(run(h, '--preview').status, 0); assert.ok(!fs.existsSync(rc));
  assert.equal(run(h).status, 0); assert.equal(read(rc), ZONE);
});
test('읽기 전용: 아무것도 안 바꾸고 멈춤', () => {
  const { h, rc } = newHome(); fs.writeFileSync(rc, "alias hubs='x'\n", { mode: 0o444 });
  const r = run(h); assert.equal(r.status, 1); assert.match(r.stdout, /바꾼 것 없음/);
  assert.equal(read(rc), "alias hubs='x'\n"); assert.deepEqual(fs.readdirSync(h), ['.zshrc']);
});
test('심볼릭 링크: 링크는 그대로 두고 원본 파일에만 · 되돌려도 링크 유지 · 끊어진 링크는 멈춤', () => {
  const { h, rc } = newHome(), real = path.join(h, 'dot', 'zshrc'), src = `alias hubs='x'\n${K}`;
  fs.mkdirSync(path.dirname(real)); fs.writeFileSync(real, src); fs.symlinkSync('dot/zshrc', rc);
  const r = run(h); assert.equal(r.status, 0, r.stdout);
  assert.ok(fs.lstatSync(rc).isSymbolicLink()); assert.equal(read(real), expected(src, [1]));
  spawnSync('bash', ['-c', r.stdout.match(/되돌리기: (.*)/)[1].replace(/ && exec zsh$/, '')], { env: { ...process.env, HOME: h } });
  assert.ok(fs.lstatSync(rc).isSymbolicLink()); assert.equal(read(real), src);
  const b = newHome(); fs.symlinkSync('nope', b.rc); assert.equal(run(b.h).status, 1); assert.ok(!fs.existsSync(path.join(b.h, 'nope')));
});
test('다시 설치: 구역 뒤에 나중에 더한 줄 · 그 자리 그대로', () => {
  const { h, rc } = newHome(); fs.writeFileSync(rc, K); run(h);
  fs.appendFileSync(rc, "\n\nexport LATER=1\nalias hubs='x'\n\n"); const s = read(rc);
  assert.equal(run(h).status, 0); assert.equal(read(rc), s.replace("alias hubs='x'", `${PRE}alias hubs='x'`));
});
test('표시 줄 순서가 뒤집힘: 아무것도 안 바꿈', () => {
  const { h, rc } = newHome(), s = '# <<< curiocity cmds <<<\nexport A=1\n# >>> curiocity cmds >>>\nexport B=1\n'; fs.writeFileSync(rc, s);
  assert.equal(run(h).status, 1); assert.equal(read(rc), s);
});
test('원래 문법이 깨진 파일: 아무것도 안 바꿈', () => {
  const { h, rc } = newHome(), s = "alias hubs='x'\nif true; then\n"; fs.writeFileSync(rc, s);
  const r = run(h); assert.equal(r.status, 1); assert.match(r.stdout, /바꾼 것 없음/); assert.equal(read(rc), s);
});
test('옛 이름을 부르는 다른 줄은 바꾸지 않고 알려 준다', () => {
  const { h, rc } = newHome(), src = `alias hubs='x'\nalias h1='hubs -w'\n${K}`; fs.writeFileSync(rc, src);
  const r = run(h); assert.equal(read(rc), expected(src, [1])); assert.match(r.stdout, /옛 이름을 부르는 줄[^\n]*\n +2줄: /);
});
test('#277 판을 설치한 기기에 다시 설치: hubview-live 만 더 끄고 · 옛 보관 파일 그대로 · 두 번 = 그대로', () => {
  const { h, rc } = newHome(), old = `${PRE}alias hubs='x'\nalias hubview-live='bash ~/l.sh'\n\n${ZONE}`;
  fs.writeFileSync(rc, old); fs.writeFileSync(`${rc}.bak-cmds-20261213-220700`, 'FIRST\n');
  const p = run(h, '--preview'); assert.match(p.stdout, /옛 이름 — [^\n]*\n +2줄: alias hubview-live=[^\n]*\n우리 구역: 이미 있음/); assert.equal(read(rc), old);
  assert.equal(run(h).status, 0);
  const once = old.replace('alias hubview-live', `${PRE}alias hubview-live`); assert.equal(read(rc), once);
  assert.equal(run(h).status, 0); assert.equal(read(rc), once);
  assert.equal(read(`${rc}.bak-cmds-20261213-220700`), 'FIRST\n'); assert.equal(baks(h).length, 2);
  assert.ok(fs.existsSync(path.join(h, '.curiocity-cmds/scripts/hubview-live.sh')));
});
test('틀린 옵션: 설치하지 않고 멈춤', () => {
  const { h } = newHome(); assert.equal(run(h, '--previw').status, 2); assert.deepEqual(fs.readdirSync(h), []);
});

// M0-1219-GP: 안내 문서의 설치 한 줄을 그대로 돌린다 — 가짜 gh 로만 받고(curl 은 부르면 실패) 바깥 연결 0
const DOCS = path.join(SCRIPTS, '..', 'docs');
const LINE = read(path.join(DOCS, 'cmds.md')).split('\n').find((l) => l.includes('contents/scripts/cmds/install.sh'));
const IMAC = read(path.join(DOCS, 'imac-hub.md')).match(/^\| 준비 \| `(.+?)` \|/m)[1];
const SHELLS = ['bash', 'zsh'].filter((s) => !spawnSync(s, ['-c', ':']).error);
// gh: 'ok' | 'login'(로그인 전) | 'denied'(404 · 진짜처럼 오류 글을 stdout 에 냄) | 'partial'(설치 글만 받아짐) | null(gh 없음)
function world(gh) {
  const { h, rc } = newHome(), bin = path.join(h, 'fakebin'); fs.mkdirSync(bin);
  const put = (n, b) => fs.writeFileSync(path.join(bin, n), `#!/bin/bash\n${b}\n`, { mode: 0o755 });
  put('curl', 'echo "$*" >> "$HOME/curl.log"; exit 9'); put('sleep', ':');
  const missing = 'echo \'{"message":"Not Found","status":"404"}\'; echo "gh: Not Found (HTTP 404)" >&2; exit 1';
  if (gh) put('gh', `echo "$*" >> "$HOME/gh.log"
if [[ ${gh} == login ]]; then echo "To get started with GitHub CLI, please run:  gh auth login" >&2; exit 4; fi
[[ "$1 $2" == "auth token" ]] && { echo fake; exit 0; }
[[ "$*" == *"Accept: application/vnd.github.raw"* ]] || exit 8
p="\${@: -1}"; p="\${p#repos/CuriocityDevAi/curiocity-relay/contents/scripts/}"; p="\${p%?ref=main}"
if [[ ${gh} == denied || ( ${gh} == partial && "$p" != cmds/install.sh ) ]]; then ${missing}; fi
cat ${JSON.stringify(SCRIPTS)}/"$p"`);
  // 진짜 gh 가 섞이지 않게 PATH = 가짜 + 필요한 도구 링크만
  for (const t of ['bash', 'zsh', 'perl', 'cat', 'mktemp', 'mkdir', 'rm', 'mv', 'cp', 'cmp', 'chmod', 'sed', 'grep', 'tr', 'date', 'sort', 'basename', 'dirname', 'hostname', 'awk', 'uname', 'head', 'cut', 'diff', 'uniq']) {
    const p = spawnSync('/bin/sh', ['-c', `command -v ${t}`], { encoding: 'utf8' }).stdout.trim();
    if (p) fs.symlinkSync(p, path.join(bin, t));
  }
  const env = { HOME: h, PATH: bin, TMPDIR: os.tmpdir(), LANG: process.env.LANG ?? 'en_US.UTF-8' };
  const go = (shell, line) => spawnSync(shell, ['-c', line], { env, encoding: 'utf8', input: '' });
  return { h, rc, go, curled: () => fs.existsSync(path.join(h, 'curl.log')) };
}
for (const shell of SHELLS) {
  test(`설치 한 줄(${shell}): 빈 HOME 에 gh 로만 깔리고 · 다시 깔아도 같다`, () => {
    const w = world('ok'), line = LINE.replace('exec zsh', 'echo NEWSHELL');
    const r = w.go(shell, line);
    assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /맥북프로에서 먹는 명령[\s\S]*NEWSHELL/);
    assert.equal(read(w.rc), ZONE); assert.ok(!w.curled());
    const files = ['cmds/cmds.sh', 'cmds/on-show.pl', 'cmds/commands.txt', 'air-status.sh', 'hubview.sh', 'hubview-live.sh', 'hubs-peek.sh'];
    const same = () => { for (const f of files) assert.equal(read(path.join(w.h, '.curiocity-cmds/scripts', f)), read(path.join(SCRIPTS, f)), f); };
    same(); const bins = fs.readdirSync(path.join(w.h, '.curiocity-cmds/bin')); assert.ok(bins.includes('ds'));
    assert.equal(w.go(shell, line).status, 0); same();
    assert.equal(read(w.rc), ZONE); assert.deepEqual(fs.readdirSync(path.join(w.h, '.curiocity-cmds/bin')), bins);
  });
  test(`설치 한 줄(${shell}): gh 없음 · 로그인 전 · 권한 없음 = 할 일을 말하고 멈춘다 · 바꾼 것 없음`, () => {
    for (const gh of [null, 'login', 'denied']) {
      const w = world(gh); fs.writeFileSync(w.rc, K);
      const r = w.go(shell, LINE.replace('exec zsh', 'echo NEWSHELL'));
      assert.match(r.stdout, /^✗ 못 받았습니다\. 먼저 칠 것: brew install gh && gh auth login\n$/, String(gh)); assert.ok(!w.curled());
      assert.equal(read(w.rc), K); assert.ok(!fs.existsSync(path.join(w.h, '.curiocity-cmds')));
    }
  });
  test(`iMac 준비 한 줄(${shell}): gh 로 받고 · 못 받으면 있던 파일을 덮지 않는다`, () => {
    const f = (w) => path.join(w.h, 'imac-hub-install.sh'), get = IMAC.replace('; bash ~/imac-hub-install.sh;', ';');
    assert.notEqual(get, IMAC);
    const w = world('ok'); w.go(shell, get); assert.equal(read(f(w)), read(path.join(SCRIPTS, 'imac-hub-install.sh'))); assert.ok(!w.curled());
    for (const gh of [null, 'login', 'denied']) {
      const x = world(gh); fs.writeFileSync(f(x), 'old\n');
      assert.match(x.go(shell, IMAC).stdout, /^✗ 못 받았습니다\. 먼저 칠 것: .*gh auth login\n$/); assert.equal(read(f(x)), 'old\n');
    }
  });
}
test('설치 글을 직접 돌릴 때: gh 없음 · 로그인 전 · 도중에 못 받음 = 한 줄로 말하고 종료 1 · 바꾼 것 없음', () => {
  for (const [gh, say] of [[null, /^✗ gh 가 없습니다\. 먼저 칠 것: .*바꾼 것 없음\n$/], ['login', /^✗ GitHub 로그인이 안 됐습니다\. 먼저 칠 것: gh auth login .*\n$/], ['partial', /^✗ 파일을 못 받았습니다: cmds\/cmds\.sh — 바꾼 것 없음\n$/]]) {
    const w = world(gh); fs.writeFileSync(w.rc, K);
    const r = w.go('bash', `bash '${path.join(SCRIPTS, 'cmds/install.sh')}' mbp`);
    assert.equal(r.status, 1); assert.match(r.stdout, say); assert.equal(read(w.rc), K); assert.ok(!fs.existsSync(path.join(w.h, '.curiocity-cmds')));
  }
});
