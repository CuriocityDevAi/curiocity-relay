// sim/core/store/outbox.mjs — M1-1213-Y (D4): 오케가 답 · 제안 · 합본을 채널에 올린다. 명령 = scripts/sim-reply.mjs
// 파일 모양의 정본 = plans/sim-flow2-contract.md 5절 (D1). color · compare · seen · why 의 값은 재생기(D3 · replay/fail-case.mjs)와 같다.
//
// 상시 서버의 채널 폴더는 열지 않는다. 부를 때마다 임시 폴더에 새로 받아 검사 → 커밋 1개 → 올리기 → 폴더 삭제.
//   그래서 "같은 번호가 이미 있나"를 늘 원격의 지금 상태로 보고, 그 사이 누가 먼저 올렸으면 새로 받아 처음부터 다시 검사한다.
// 채널 주소는 부르는 쪽이 준다 — 여기에 실제 채널의 기본값을 두지 않는다 (시험이 실제 채널을 열 수 없게).

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hidePhones } from '../replay/material.mjs';
import { judgedOf, OUTCOMES } from './judged.mjs';
import { testidOf, WHOLE } from './parts.mjs';

/** 모양이 틀려서 올리지 않음. 글 한 줄이 이유다. */
export class Refusal extends Error {}
const refuse = (why) => { throw new Refusal(maskPhones(why)); };

const BUBBLE = /^BB-[\w-]{1,77}$/, ID = /^[\w-]{1,80}$/, SHA = /^[0-9a-f]{7,40}$/;
const PHOTO_MAX = 5 * 1024 * 1024, HTML_MAX = 10 * 1024 * 1024;
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// ── 글 · 번호 ────────────────────────────────────────────────────────────────
// 같이 쓰는 hidePhones 는 글자에 붙은 숫자를 id 로 보고 넘긴다. 여기는 올라가기 전 마지막 문이라, 검사용 사본을 고르게 편 뒤에 묻는다. 올리는 글은 안 바꾼다.
const ENTITY = { __proto__: null, nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ', ndash: '-', mdash: '-', hyphen: '-', dash: '-', minus: '-', shy: '', zwnj: '', zwj: '', period: '.', lpar: '(', rpar: ')', plus: '+', sol: '/', lowbar: '_', comma: ',', middot: '·' };
const charOf = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ');
const flatten = (text) => String(text)
  .replace(/%(20|2[89bde])/gi, (_, hex) => charOf(parseInt(hex, 16))) // 주소 글자: 공백 ( ) + - .
  .replace(/&#(?:x([0-9a-f]{1,6})|(\d{1,7}));?/gi, (_, hex, dec) => charOf(hex ? parseInt(hex, 16) : Number(dec)))
  .replace(/&([a-z]+);/gi, (t, name) => ENTITY[name.toLowerCase()] ?? t)
  .normalize('NFKC').replace(/[\p{Cf}\ufe0f\u20e3]/gu, '') // 전각 → 보통 글자 · 폭 없는 글자 빼기
  .replace(/(?<![a-z\d])(?=\d*[a-f])[\da-f]{20,}(?![a-z\d])/gi, '#') // 커밋 · 지문은 번호가 아니다
  .replace(/\u2212/g, '-')
  .replace(/(?<!\d)(?:62|0)8\d{1,3}(?:[/_·]\d{2,5}){1,3}/g, (t) => t.replace(/[/_·]/g, '-')) // 8093·8094 같은 포트 목록은 아니다
  .replace(/(?<!\d)00(?=62)/g, '+')
  .replace(/(?<=\p{L})(?<![a-z])(?=\d)|(?<=\d)(?=\p{L})/giu, ' ')
  .replace(/(?<=[a-z])(?=(?:62|0)[ ().-]{0,3}8|8\d\d(?:[ .-]?\d{3,5}){2})/gi, ' ') // WA0812… (v8-20261213 같은 판 이름은 아니다)
  .replace(/(?<=\d[.,-])(?<!(?<!\d)0\.)(?=(?:62|0)8\d{6})/g, ' ') // 1.08… · 번호,번호 (0.08… 은 소수)
  .replace(/(?<=\d[.,])(?<!(?<![\d-])20\d\d[.,])(?=(?:62|0)8\d{1,2}[ .-]\d{3,4}[ .-]?\d{3,5}|8\d\d[ -]\d{4}[ -]\d{3,5})/g, ' ') // 1.0812-… · 이름,2,0812 …
  .replace(/(?<=\d{4}[.,])(?<!(?<![\d-])20\d\d[.,])(?=\d)/g, ' '); // 번호,2 (2026.08.12 는 날짜)

// 나란히 쓴 금액 · 시각 · 날짜는 숫자만 이으면 번호처럼 보인다 (8.000 - 12.000 · 08.00 - 21.00). 번호로 잡힌 자리 전체가 아래 꼴일 때만 놓아준다.
//   번호를 같은 꼴로 적은 것과 가르려고, 금액은 00 으로 끝나거나 앞자리가 서로 같아야 하고(82.325 - 82.300), 시각을 셋 이상 잇거나 뒤에 수량을 붙이려면 첫 시각이 정각 · 반이어야 한다(0800 · 0830 으로 시작하는 휴대폰은 없다).
const SEP = '[\\s()\\-\\u2010-\\u2015]{1,3}', MM = '(?:0[1-9]|1[0-2])', DD = '(?:0[1-9]|[12]\\d|3[01])', HOUR = '(?:[01]?\\d|2[0-4])[.:]';
const TIME = `${HOUR}[0-5]\\d`, ROUND = `[1-9]\\d{0,2}(?:[.,]\\d{3})*[.,]\\d00`;
const SURE = `(?:${ROUND}|202\\d(?:-${MM}-|\\.${MM}\\.)${DD}|${DD}(?:-${MM}-|\\.${MM}\\.)202\\d|${HOUR}[03]0)(?![.,:]?\\d)`;
const ORDINARY = new RegExp(`(?<![\\d+]|\\d[.,:-])(?:${SURE}(?:${SEP}(?:${SURE}|${TIME}(?![.,:]?\\d)))*(?:[\\s(]{1,2}\\d{1,2}(?![\\s().\\-\\u2010-\\u2015]{0,3}\\d))?|${TIME}${SEP}${TIME}|([1-9]\\d{0,2})[.,]\\d{3}${SEP}\\1[.,]\\d{3})(?![.,:]?\\d)`, 'g');
/** hidePhones 와 같되 금액 · 시각 · 날짜만으로 된 자리는 되돌린다. hidePhones 는 숫자 하나를 • 하나로 바꾸므로 자리가 그대로다. */
function hide(text) {
  const raw = String(text), hidden = hidePhones(raw);
  if (hidden === raw) return raw;
  const fine = [...raw.matchAll(ORDINARY)].map((m) => [m.index, m.index + m[0].length]);
  if (!fine.length) return hidden;
  return hidden.replace(/•(?:[\s().\-‐-―]{0,3}•)*/g, (t, at) => (fine.some(([from, to]) => from <= at && at + t.length <= to) ? raw.slice(at, at + t.length) : t));
}
/** 번호가 있으면 가린 글, 없으면 그대로. 오류 글을 찍기 전에 부른다. */
export function maskPhones(text) {
  const once = hide(text), flat = flatten(once), hidden = hide(flat); // 원래 글도 먼저 본다 — 편 글에서만 사라지는 번호가 없게
  return hidden === flat ? once : hidden;
}
function noPhone(what, text) {
  const masked = maskPhones(text);
  if (masked !== String(text)) refuse(`${what}에 온전한 전화번호가 있음: ${masked.match(/.{0,12}•.{0,20}/u)?.[0].replace(/\d/g, '•') ?? ''}`);
}
function line(what, v, { max = 300 } = {}) {
  const text = typeof v === 'string' ? v.trim() : '';
  if (!text) refuse(`${what}이(가) 비었음`);
  if (/[\r\n]/.test(text)) refuse(`${what}은(는) 한 줄이어야 함`);
  if (text.length > max) refuse(`${what}이(가) 너무 김 (${text.length}자 · 최대 ${max}자)`);
  noPhone(what, text);
  return text;
}
function number(n) {
  if (!Number.isInteger(n) || n < 1) refuse('번호(--n)는 1 이상의 정수여야 함');
  return n;
}
function bubbleId(id) {
  if (!BUBBLE.test(id ?? '')) refuse(`말풍선 번호 모양이 아님: ${id ?? '(없음)'}`);
  return id;
}
function codeOf(code, lanes) {
  const entries = Object.entries(code ?? {});
  if (!entries.length) refuse('기준 코드가 없음 (이름=<sha>)');
  for (const [lane, sha] of entries) {
    if (!lanes.includes(lane)) refuse(`모르는 코드 이름: ${lane} (${lanes.join(' · ')} 중 하나)`);
    if (!SHA.test(sha)) refuse(`${lane} 의 코드가 SHA 모양이 아님`);
    noPhone(`${lane} 의 코드`, sha);
  }
  return Object.fromEntries(entries);
}
function time(what, v) {
  const t = typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : NaN;
  if (Number.isNaN(t)) refuse(`${what}이(가) 시각 모양이 아님 (예: 2026-12-13T10:00:00Z)`);
  return new Date(t).toISOString();
}
const uniqueBubbles = (list) => new Set(list.map((x) => x.bubble)).size === list.length;

// ── 사진 ─────────────────────────────────────────────────────────────────────
const OCR = `ObjC.import('Vision'); ObjC.import('Foundation');
function run(files) { return JSON.stringify(files.map((f) => {
  const ask = $.VNRecognizeTextRequest.alloc.init; ask.recognitionLevel = 0; ask.usesLanguageCorrection = false;
  const image = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(f), $());
  if (!image.performRequestsError($.NSArray.arrayWithObject(ask), null)) return null;
  const out = []; for (let i = 0; i < ask.results.count; i++) out.push(ObjC.unwrap(ask.results.objectAtIndex(i).topCandidates(1).objectAtIndex(0).string));
  return out; })); }`;
/** 사진 속 글자 줄들 (맥에 든 글자 읽기 · 밖으로 안 보냄). 처음 한 번은 1분 넘게 걸릴 수 있다. 못 읽으면 던진다. */
export async function readPhotoText(file) {
  if (process.platform !== 'darwin') throw new Error('맥에서만 읽을 수 있음');
  const { code, stdout, stderr } = await run('osascript', ['-l', 'JavaScript', '-e', OCR, file], { timeout: 240_000 });
  const lines = code === 0 ? JSON.parse(stdout)[0] : null;
  if (!lines) throw new Error(stderr.trim().split('\n')[0] || '글자 읽기가 실패함');
  return lines;
}

function photoType(buf) {
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
async function noPhoneInPhoto(what, file, readPhoto) {
  let lines;
  try { lines = await readPhoto(file); } catch (e) { refuse(`${what}에 전화번호가 있는지 확인하지 못함 — ${e.message}`); }
  for (const l of lines) noPhone(what, l); // 줄마다 따로 — 숫자판의 1 2 3 / 4 5 6 을 이어 읽지 않게
}
async function photo(what, file, readPhoto) {
  if (!file) return null;
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) refuse(`${what} 파일이 없음: ${file}`);
  const bytes = fs.readFileSync(file), type = photoType(bytes);
  if (!type) refuse(`${what}은(는) png 나 webp 여야 함`);
  if (bytes.length > PHOTO_MAX) refuse(`${what}이(가) 너무 큼 (최대 5MB)`);
  await noPhoneInPhoto(what, file, readPhoto);
  return { bytes, type };
}

// ── 시안 글(html) ─────────────────────────────────────────────────────────────
const DATA_URI = /data:([\w.+-]+\/[\w.+-]+)?((?:;[\w=.-]+)*),([^"'\s)>]*)/gi;
async function page(what, file, readPhoto) {
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) refuse(`${what} 파일이 없음: ${file ?? '(없음)'}`);
  const bytes = fs.readFileSync(file), html = bytes.toString('utf8');
  if (bytes.length > HTML_MAX) refuse(`${what}이(가) 너무 큼 (최대 10MB)`);
  if (!/<html[\s>]|<!doctype html/i.test(html)) refuse(`${what}이(가) html 문서가 아님`);
  // index.html 한 장만 올라가므로 옆 파일을 부르면 Kyu 화면에서 깨진다
  const beside = html.match(/<(?:script|img|link|iframe|source|video|audio)\b[^>]*?\s(?:src|href)\s*=\s*["']?(?!data:|https?:|\/\/|#|blob:|about:|["'\s>])([^"'\s>]+)/i);
  if (beside) refuse(`${what}이(가) 옆 파일을 부름: ${beside[1]} — 한 파일에 다 넣어야 함`);

  const photos = [];
  const text = html.replace(DATA_URI, (_, type = '', params, data) => {
    const raw = /;base64/i.test(params) ? Buffer.from(data, 'base64') : null;
    if (raw && /^image\/(?!svg)/i.test(type)) { photos.push(raw); return ''; }
    if (/^(font|audio|video)\/|font|octet-stream/i.test(type)) return '';
    if (raw) return `\n\n\n\n${raw.toString('utf8')}\n\n\n\n`;
    try { return decodeURIComponent(data); } catch { return data; }
  }).replace(/\s(?:d|points|viewBox|transform)\s*=\s*(?:"[\sa-z\d.,()+-]*"|'[\sa-z\d.,()+-]*')/gi, (t) => (/\d{7}/.test(t) ? t : '')); // 그림 좌표는 번호가 아니다
  noPhone(what, text);
  // 굵게 · 색 때문에 번호가 조각난 것(0812<b>3456</b>7890)은 붙여서, 칸이 다른 것은 떼어서 본다
  noPhone(what, text.replace(/<!--[\s\S]*?-->|<\/?(?:b|i|u|em|strong|span|small|font|mark|a|wbr)\b[^>]*>/gi, '').replace(/<[^>]*>/g, '\n\n\n\n'));
  if (photos.length) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-reply-img-'));
    try {
      for (const [i, raw] of photos.entries()) {
        const f = path.join(dir, String(i));
        fs.writeFileSync(f, raw);
        await noPhoneInPhoto(`${what} 안의 사진 ${i + 1}`, f, readPhoto);
      }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  return bytes;
}

// ── 재생 결과 (D3 의 result.json) ─────────────────────────────────────────────
/**
 * 재생기가 남긴 result.json 에서 이 말풍선의 줄을 꺼낸다.
 * color 는 길 전체의 색이다 — 이 말풍선은 맞아도 같은 길의 다른 자리가 틀렸으면 빨강이고, 그 이유를 why 에 적는다.
 * outcome · before_run 은 고치기 전 코드로도 걸었을 때(--before)만 있다. 길 전체가 아니라 이 말풍선의 것이다.
 * @returns {{ replay: object, shot: string|null, beforeShot: string|null }} shot · beforeShot = 고친 뒤 · 고치기 전의 그 단계 사진
 */
export function replayOf(result, bubble) {
  if (!Array.isArray(result?.rows) || !result.shas) refuse('재생 결과 파일의 모양이 아님 (rows · shas 가 있어야 함)');
  if (result.broken) refuse(`일부러 망가뜨린 재생(${result.broken})의 결과는 올릴 수 없음`);
  const hits = result.rows.flatMap((row) => (row.bubbles ?? []).filter((b) => b.id === bubble).map((b) => ({ row, b })));
  if (hits.length !== 1) refuse(hits.length ? `재생 결과에 ${bubble} 이(가) ${hits.length}번 나옴` : `재생 결과에 ${bubble} 이(가) 없음 — 걷지 못한 길이면 --no-replay "<이유>"`);
  const [{ row, b }] = hits;
  const elsewhere = row.color !== 'green' && b.compare === 'same' ? `이 자리는 맞지만 같은 길의 다른 곳에 걸림: ${[row.at, row.got].filter(Boolean).join(' · ')}` : null;
  const short = (s) => s?.replace(/\s+/g, ' ').slice(0, 300) ?? null, was = b.before_run ?? null;
  // 재생기는 기계가 못 견준 자리에도 "이 자리는 맞지만"이라고 적는다 (M0-1213-AJ nit 1)
  const outcomeWhy = b.compare === 'human' ? b.outcome_why?.replace(/^이 자리는 맞지만 /, '이 자리는 기계가 견주지 못했고, ') : b.outcome_why;
  return {
    replay: { case_id: row.id, step: b.step ?? null, steps: row.steps ?? null, color: row.color, compare: b.compare, expected: b.expected ?? null, seen: b.seen ?? null, why: short(b.why ?? elsewhere), code: result.shas,
      outcome: b.outcome ?? null, outcome_why: short(outcomeWhy), before_run: was && { compare: was.compare, seen: was.seen ?? null, why: short(was.why) } },
    shot: b.shot ?? null, beforeShot: was?.shot ?? null,
  };
}

const PAIRS = { green: ['same'], red: ['different', 'lost', 'same', 'human'], human: ['human', 'same'] };
// 판정이 이 자리의 전 · 후 비교와 맞는지. 화면은 판정만 보고 ✓ 를 바로 받으므로, 맞지 않는 "고쳐짐"이 올라가면 안 된다.
const OUTCOME_NEEDS = { fixed: { now: ['same'], was: ['different'] }, not_reproduced: { now: ['same'], was: ['same'] }, human: { now: ['same', 'human'], was: ['same', 'different', 'human', 'lost'] }, not_fixed: { now: ['different', 'lost', 'same', 'human'], was: ['same', 'different', 'human', 'lost'] } };
function checkOutcome({ color, compare, outcome = null, outcome_why = null, before_run: was = null }, free) {
  if (outcome === null) {
    if (outcome_why != null || was) refuse('판정이 없는데 고치기 전 실행이 있음');
    return { outcome, outcome_why: null, before_run: null };
  }
  if (!OUTCOMES.includes(outcome)) refuse(`모르는 판정: ${outcome} (${OUTCOMES.join(' · ')})`);
  if (!was) refuse('판정이 있으면 고치기 전 실행(before_run)도 있어야 함');
  const need = OUTCOME_NEEDS[outcome];
  if ((color === 'red') !== (outcome === 'not_fixed') || !need.now.includes(compare) || !need.was.includes(was.compare)) refuse(`판정이 전 · 후 비교와 안 맞음: ${outcome} 인데 고치기 전 ${was.compare} · 고친 뒤 ${compare}(${color})`);
  if (['not_reproduced', 'human'].includes(outcome) && !outcome_why) refuse(`${outcome} 이면 판정 이유가 있어야 함`);
  return {
    outcome, outcome_why: outcome_why == null ? null : line('판정 이유', outcome_why),
    before_run: { compare: was.compare, seen: free('고치기 전 값', was.seen), why: was.why == null ? null : line('고치기 전 이유', was.why) },
  };
}

function checkReplay(r, lanes) {
  const color = r.color ?? null, compare = r.compare ?? null;
  const why = r.why == null ? null : line('이유', r.why);
  const free = (what, v) => { if (v == null) return null; if (typeof v !== 'string') refuse(`${what}이(가) 글이 아님`); noPhone(what, v); return v; };
  const caseId = r.case_id ?? null;
  if (caseId !== null && !ID.test(caseId)) refuse('실패 케이스 번호 모양이 아님');
  if (color === null) {
    if (compare !== null) refuse('재생을 안 했는데 정답 비교가 있음');
    if (r.outcome != null) refuse('재생을 안 했는데 판정이 있음');
    if (!why) refuse('재생을 안 했으면 이유가 있어야 함');
    return { case_id: caseId, step: null, steps: null, color, compare, expected: free('나와야 하는 값', r.expected), seen: null, why, ...checkOutcome({}, free), code: r.code ? codeOf(r.code, lanes) : null };
  }
  if (!Object.hasOwn(PAIRS, color)) refuse(`모르는 색: ${color} (green · red · human)`);
  if (!PAIRS[color].includes(compare)) refuse(`색과 정답 비교가 안 맞음: ${color} 인데 ${compare}`);
  if (!caseId) refuse('재생했으면 실패 케이스 번호가 있어야 함');
  if (!Number.isInteger(r.steps) || r.steps < 1) refuse('전체 단계 수가 없음');
  if (r.step != null && (!Number.isInteger(r.step) || r.step < 1 || r.step > r.steps)) refuse(`단계가 길 밖임: ${r.step} / ${r.steps}`);
  if (color === 'green' && (r.step == null || !r.seen || !r.expected)) refuse('초록이면 단계 · 나와야 하는 값 · 본 값이 다 있어야 함');
  if (color !== 'green' && compare !== 'different' && !why) refuse(`${color} · ${compare} 이면 이유가 있어야 함`);
  return { case_id: caseId, step: r.step ?? null, steps: r.steps, color, compare, expected: free('나와야 하는 값', r.expected), seen: free('본 값', r.seen), why, ...checkOutcome({ ...r, color, compare }, free), code: codeOf(r.code, lanes) };
}

// ── 3종: 검사해서 올릴 것을 만든다 → { what, guard(ch), files: [자리, 내용][] } ─────
const pretty = (o) => JSON.stringify(o, null, 2) + '\n';

/** 말풍선에 대한 답. replay = replayOf 의 것 또는 { color:null, why }. before · after = 사진 파일. 안 고쳐진 답은 notFixedOk 일 때만. */
export async function makeReply({ bubble, n, cause, replay, before, after, notFixedOk = false }, { lanes, readPhoto = readPhotoText, now = new Date() }) {
  bubbleId(bubble); number(n);
  const text = line('원인', cause), r = checkReplay(replay ?? {}, lanes);
  if (judgedOf(r) === 'not_fixed' && !notFixedOk) refuse(`안 고쳐졌으므로 답으로 올리지 않음 — ${r.outcome_why ?? r.why ?? `나와야 하는 값 ${r.expected} · 본 값 ${r.seen}`} (그래도 올리려면 --post-not-fixed)`);
  if (['green', 'human'].includes(r.color) && !after) refuse('재생했으면 고친 뒤 사진이 있어야 함');
  const shots = { before: await photo('고치기 전 사진', before, readPhoto), after: await photo('고친 뒤 사진', after, readPhoto) };
  const name = (k) => (shots[k] ? `${n}-${k}.${shots[k].type}` : null);
  const { code, ...rest } = r;
  const json = { bubble, n, at: now.toISOString(), cause: text, ...rest, before: name('before'), after: name('after'), code };
  return {
    what: `reply: ${bubble} ${n}`,
    guard(ch) {
      ch.bubble(bubble);
      ch.nextNumber('답', n, (k) => ch.has('replies', bubble, `${k}.json`));
      if (r.case_id) ch.caseHas(r.case_id, bubble);
    },
    files: [[['replies', bubble, `${n}.json`], pretty(json)], ...['before', 'after'].filter(name).map((k) => [['replies', bubble, name(k)], shots[k].bytes])],
  };
}

const pickOf = (what, p) => ({ bubble: bubbleId(p?.bubble), n: number(p?.n) });

/** 화면 제안. changes = [{ app, screen, testid }] · base = { code, at } · onTopOf = { bubble, n } 또는 없음. */
export async function makeProposal({ bubble, n, title, html, base, changes, onTopOf = null }, { lanes, apps, readPhoto = readPhotoText, now = new Date() }) {
  bubbleId(bubble); number(n);
  if (!changes?.length) refuse('바꾸는 화면과 부품이 없음 (--change)');
  const parts = changes.map((c) => {
    if (!apps.includes(c.app)) refuse(`모르는 앱: ${c.app} (${apps.join(' · ')} 중 하나)`);
    const said = line('부품', c.testid), testid = testidOf(said); // 다른 글자로 적으면 합칠 때 같은 부품인 줄 모른다
    if (!testid) refuse(`부품은 testid 로 적어야 함: ${said} (화면 전체는 ${WHOLE})`);
    return { app: c.app, screen: line('화면', c.screen), testid };
  });
  if (new Set(parts.map((c) => `${c.app} ${c.testid} ${c.testid === WHOLE ? c.screen : ''}`.toLowerCase())).size !== parts.length) refuse('같은 부품을 두 번 적음');
  const under = onTopOf ? pickOf('밑에 깐 제안', onTopOf) : null;
  if (under?.bubble === bubble && under.n >= n) refuse('자기 자신이나 뒤 번호의 제안 위에 그릴 수 없음');
  const json = { bubble, n, at: now.toISOString(), title: line('제목', title, { max: 80 }), base: { code: codeOf(base?.code, lanes), at: time('기준 시각', base?.at) }, changes: parts, on_top_of: under };
  const bytes = await page('시안', html, readPhoto);
  return {
    what: `proposal: ${bubble} ${n}`,
    guard(ch) {
      ch.bubble(bubble);
      ch.nextNumber('제안', n, (k) => ch.has('proposals', bubble, String(k)));
      if (under) ch.proposal(under);
    },
    files: [[['proposals', bubble, String(n), 'index.html'], bytes], [['proposals', bubble, String(n), 'meta.json'], pretty(json)]],
  };
}

/** 합본. from = [{ bubble, n }] — Kyu 가 고른 제안들. */
export async function makeMerge({ id, html, base, from }, { lanes, readPhoto = readPhotoText, now = new Date() }) {
  if (!ID.test(id ?? '') || id === '_test') refuse('합본 번호는 영문 · 숫자 · - · _ 로 80자까지');
  noPhone('합본 번호', id);
  if (!from?.length) refuse('합본에 들어간 제안이 없음 (--from)');
  const list = from.map((p) => pickOf('합본에 넣은 제안', p));
  if (!uniqueBubbles(list)) refuse('한 말풍선에서 제안을 둘 이상 넣음');
  const json = { id, at: now.toISOString(), base: { code: codeOf(base?.code, lanes), at: time('기준 시각', base?.at) }, from: list };
  const bytes = await page('합본', html, readPhoto);
  return {
    what: `merge: ${id}`,
    guard(ch) {
      // answers.json(Kyu 의 답)이 먼저 와 있을 수 있다 — 오케가 쓰는 두 파일만 본다
      if (ch.has('merges', id, 'meta.json') || ch.has('merges', id, 'index.html')) refuse(`합본 ${id} 은(는) 이미 있음 — 덮어쓰지 않음`);
      for (const p of list) { ch.proposal(p); ch.picked(p); }
    },
    files: [[['merges', id, 'index.html'], bytes], [['merges', id, 'meta.json'], pretty(json)]],
  };
}

// ── 채널 ─────────────────────────────────────────────────────────────────────
function run(cmd, args, opts = {}) {
  return new Promise((done) => execFile(cmd, args, { maxBuffer: 16 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, ...opts },
    (e, stdout, stderr) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, stdout, stderr: stderr || (e?.message ?? '') })));
}

/** 받아 온 채널을 읽는 손. test 면 첫 폴더 밑 _test/ — channel.mjs 의 SIM_CHANNEL_TEST 와 같은 규칙. */
function reader(dir, test) {
  const rel = (top, ...rest) => path.join(top, ...(test ? ['_test'] : []), ...rest);
  const at = (...p) => path.join(dir, rel(...p));
  const has = (...p) => fs.existsSync(at(...p));
  return {
    rel, at, has,
    bubble: (id) => { if (!has('bubbles', `${id}.json`)) refuse(`채널에 없는 말풍선: ${id}`); },
    nextNumber(what, n, taken) {
      let next = 1;
      while (taken(next)) next++;
      if (taken(n)) refuse(`${what} ${n} 은(는) 이미 있음 — 덮어쓰지 않음 (다음 번호는 ${next})`);
      if (n !== next) refuse(`${what} 번호를 건너뜀 — 다음 번호는 ${next}`);
    },
    caseHas(id, bubble) {
      const c = readJson(at('fails', id, 'case.json')), p = c ? null : readJson(at('paths', id, 'path.json')); // paths = 승인했다가 되돌린 옛 기록
      if (!c && !p) refuse(`채널에 없는 실패 케이스: ${id}`);
      if (!(c ? (c.bubbles ?? []).map((b) => b.id) : p.bubble_ids ?? []).includes(bubble)) refuse(`${id} 에는 ${bubble} 이(가) 없음`);
    },
    proposal: ({ bubble, n }) => { if (!has('proposals', bubble, String(n), 'meta.json')) refuse(`채널에 없는 제안: ${bubble}/${n}`); },
    picked({ bubble, n }) {
      const pick = readJson(at('picks', `${bubble}.json`));
      if (!pick) refuse(`${bubble} 은(는) 아직 제안을 고르지 않음`);
      if (pick.n !== n) refuse(`${bubble} 에서 고른 것은 제안 ${pick.n} 인데 ${n} 을(를) 넣음`);
    },
  };
}

/**
 * 채널에 올린다.
 * @param {{what:string, guard:(ch:object)=>void, files:[string[],string|Buffer][]}} item makeReply · makeProposal · makeMerge 의 것
 * @param {{repo:string, test?:boolean, dryRun?:boolean, tries?:number, beforePush?:()=>any}} opts dryRun = 검사만 · beforePush = 시험용
 * @returns {Promise<{pushed:boolean, commit:string|null, files:string[]}>} 모양이 틀리면 Refusal, 채널에 못 닿으면 Error
 */
export async function publish(item, { repo, test = false, dryRun = false, tries = 4, beforePush }) {
  if (!repo) throw new Error('채널 주소가 없음');
  let last = '';
  for (let t = 1; t <= tries; t++) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-reply-')), dir = path.join(tmp, 'channel');
    const git = (...a) => run('git', ['-C', dir, ...a]);
    const must = async (what, ...a) => { const r = await git(...a); if (r.code !== 0) throw new Error(`${what} — ${r.stderr.trim().slice(0, 300)}`); return r.stdout.trim(); };
    try {
      const got = await run('git', ['clone', '-q', '--depth', '1', /^(\/|\.)/.test(repo) ? 'file://' + path.resolve(repo) : repo, dir]);
      if (got.code !== 0) throw new Error(`채널을 못 받음 — ${got.stderr.trim().slice(0, 300)}`);
      const ch = reader(dir, test), files = item.files.map(([p]) => ch.rel(...p));
      // 앞 번 올리기가 실은 닿았는데 답만 끊긴 경우 — 똑같은 내용이 이미 있으면 올라간 것이다
      if (t > 1 && item.files.every(([p, body]) => ch.has(...p) && fs.readFileSync(ch.at(...p)).equals(Buffer.from(body)))) return { pushed: true, commit: await must('커밋 읽기', 'rev-parse', 'HEAD'), files };
      item.guard(ch);
      if (dryRun) return { pushed: false, commit: null, files };
      for (const [p, body] of item.files) { fs.mkdirSync(path.dirname(ch.at(...p)), { recursive: true }); fs.writeFileSync(ch.at(...p), body); }
      await must('담기 실패', 'add', '-f', '--', ...files);
      await must('커밋 실패', 'commit', '-q', '-m', item.what);
      const commit = await must('커밋 읽기', 'rev-parse', 'HEAD');
      await beforePush?.(t);
      const sent = await git('push', '-q', 'origin', 'HEAD');
      if (sent.code === 0) return { pushed: true, commit, files };
      last = sent.stderr.trim().slice(0, 300);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  throw new Error(`채널에 못 올림 (${tries}번 해 봄) — ${last}`);
}
