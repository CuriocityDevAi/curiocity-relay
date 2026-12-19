// M2-1217-AR · U9 · 대화 레인이 자기 단계 사진을 내놓는다(계획서 2-1절).
// 코어는 lane.snapshot(step) 하나만 부른다 → { format, png, text, json }.
// 사진은 화면을 찍지 않고 최근 말풍선 N 개를 캔버스에 직접 그린다(레인 종류와 무관한 모양 · 설치 0).

import { MASK, maskText, timeValue } from '../events/model.mjs';
import { chatRows, rowText } from './model.mjs';

const DEFAULTS = Object.freeze({ format: 'png+text', last_n: 8 });

/**
 * 사진에 나가는 줄 하나를 가린다 — 글이 든 모든 칸(말 · 이름 · 버튼 · 목록 · 참가자 id)에 이벤트 레인과 같은 그물(번호 꼴 · 토큰 · "이름: 값")을 씌운다.
 * 설정 mask 의 address = 참가자 통로 주소도 글자 그대로 찾아 가린다. 시각 칸은 진짜 시각 꼴일 때만 남긴다.
 */
function rowMasker(settings, mask) {
  const secrets = mask.includes('address') ? settings.participants.map((p) => p.address).filter(Boolean) : [];
  const hide = (v) => {
    if (typeof v === 'string') return maskText(secrets.reduce((acc, x) => acc.split(x).join(MASK), v));
    if (typeof v === 'number') return hide(String(v)) === String(v) ? v : MASK;
    if (Array.isArray(v)) return v.map(hide);
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, hide(x)])) : v;
  };
  return ({ at, time, ...row }) => {
    const real = at == null || timeValue(at) != null;
    return { at: real ? at : MASK, time: real ? time : MASK, ...hide(row) };
  };
}

/** 줄 목록을 캔버스에 그린다. makeCanvas(w, h) → { getContext('2d'), toDataURL(type) }. */
function drawRows(rows, makeCanvas, { width = 420, line = 18, pad = 10 } = {}) {
  const blocks = rows.map((r) => rowText(r).split('\n'));
  const height = Math.max(1, blocks.reduce((n, b) => n + b.length * line + pad, pad));
  const canvas = makeCanvas(width, height);
  const g = canvas.getContext('2d');
  g.fillStyle = '#efeae2'; g.fillRect(0, 0, width, height);
  g.font = '13px sans-serif'; g.textBaseline = 'top';
  let y = pad;
  rows.forEach((r, i) => {
    const lines = blocks[i];
    const h = lines.length * line;
    const w = width * (r.type === 'bubble' ? 0.78 : 0.94);
    const x = r.type !== 'bubble' ? (width - w) / 2 : r.side === 'right' ? width - w - pad : r.side === 'center' ? (width - w) / 2 : pad;
    g.fillStyle = r.type === 'divider' ? '#d1d7db' : r.type === 'unknown' ? '#e5e5e5' : r.side === 'right' ? '#d9fdd3' : r.side === 'center' ? '#fff4c2' : '#ffffff';
    g.fillRect(x, y - 2, w, h + 4);
    g.fillStyle = r.type === 'unknown' ? '#777777' : '#111b21';
    lines.forEach((t, k) => g.fillText(t, x + 6, y + k * line, w - 12));
    y += h + pad;
  });
  return canvas.toDataURL('image/png');
}

/**
 * 대화창 사진.
 * @param lane     레인 한 칸(kind:"chat" · snapshot 칸 선택)
 * @param messages 말 목록
 * @param opts.step 이 단계까지의 말 · opts.view 한 사람 눈 · opts.makeCanvas 캔버스 만들기(없으면 document)
 */
export function chatSnapshot(lane, messages, { step = null, view = null, makeCanvas = null } = {}) {
  const cfg = { ...DEFAULTS, ...(lane?.snapshot || {}) };
  const { settings, rows } = chatRows(lane, messages, { step, view });
  const hide = rowMasker(settings, Array.isArray(cfg.mask) ? cfg.mask : []);
  const last = rows.slice(-cfg.last_n).map(hide);
  const make = makeCanvas || (typeof document !== 'undefined'
    ? (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    : null);
  if (!make) throw new Error('캔버스를 만들 수 없다(브라우저 밖이면 makeCanvas 를 넘긴다)');
  const png = drawRows(last, make);
  const text = last.map(rowText).join('\n');
  const out = { format: cfg.format, step, view, last_n: cfg.last_n, count: last.length, png };
  if (cfg.format === 'png+text') out.text = text;
  if (cfg.format === 'png+json') out.json = last;
  return out;
}
