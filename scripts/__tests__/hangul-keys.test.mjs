// M2-1213-AB: 한글 자판 단축키 변환
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HANGUL_TO_LATIN, toLatinKeys } from '../watch/hangul-keys.mjs';
import { applyKey, initialState, splitKeys } from '../watch/tower-v4.mjs';
import { applyDetailKey } from '../watch/detail-view.mjs';

test('두벌식 26자 전부', () => {
  const jamo = 'ㅁㅠㅊㅇㄷㄹㅎㅗㅑㅓㅏㅣㅡㅜㅐㅔㅂㄱㄴㅅㅕㅍㅈㅌㅛㅋ';
  assert.equal(toLatinKeys(jamo), 'abcdefghijklmnopqrstuvwxyz');
});

test('Shift 쌍자음 · 겹모음', () => {
  assert.equal(toLatinKeys('ㅃㅉㄸㄲㅆㅒㅖ'), 'QWERTOP');
  assert.equal(Object.keys(HANGUL_TO_LATIN).length, 33);
  assert.equal(toLatinKeys('ㅘㅄ'), 'hq');
});

test('완성형 글자는 초성 (NFD 로 와도)', () => {
  assert.equal(toLatinKeys('가'), 'r');
  assert.equal(toLatinKeys('까바라힣'), 'Rqfg');
  assert.equal(toLatinKeys('가'.normalize('NFD')), 'r');
});

test('모르는 글자 · 제어 입력은 그대로', () => {
  for (const k of ['0', '/', '\r', '\t', '\x1b', '\x03', '\x1b[A', '\x1bOB', '\x1b[5~', '漢', 'é', 'R']) {
    assert.equal(toLatinKeys(k), k);
  }
  const m = { archive: { rows: [] } };
  assert.equal(applyKey({ ...initialState(), view: 'detail' }, toLatinKeys('漢'), m).action, null);
});

test('한글 입력이 실제 단축키 동작으로 이어진다', () => {
  const st = initialState();
  const run = (k) => applyKey(st, splitKeys(toLatinKeys(k))[0], { archive: { rows: [] } }).action;
  assert.equal(run('ㄱ'), 'refresh');
  assert.equal(run('ㄲ'), 'refresh');
  assert.equal(run('ㅂ'), 'quit');
  assert.equal(run('ㅃ'), 'quit');
  assert.equal(applyDetailKey({}, toLatinKeys('ㅂ')).action, 'exit');
});

test('검색 입력 칸에서는 변환하지 않는다', () => {
  const src = readFileSync(new URL('../tower.mjs', import.meta.url), 'utf8');
  assert.match(src, /if \(!_searchMode\) key = toLatinKeys\(key\);/);
  assert.equal(src.match(/toLatinKeys\(/g).length, 1);
});
