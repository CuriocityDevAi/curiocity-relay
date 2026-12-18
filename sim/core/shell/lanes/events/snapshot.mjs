// M2-1218-A · U11 · 이벤트 레인이 자기 단계 사진을 내놓는다(계획서 2-1절 · U9 chatSnapshot 과 같은 모양).
// 코어는 lane.snapshot(step) 하나만 부른다 → { format, png, text?, json? }.
// 기본 = events: 줄 그림(최근 줄 N 개 png + JSON). 화면을 찍지 않고 캔버스에 직접 그린다(설치 0).

import { eventRows, rowText } from './model.mjs';

const DEFAULTS = Object.freeze({ format: 'png+json', last_n: 12 });

/** 줄 목록을 캔버스에 그린다. makeCanvas(w, h) → { getContext('2d'), toDataURL(type) }. */
function drawRows(rows, makeCanvas, { width = 520, line = 18, pad = 8 } = {}) {
  const height = Math.max(1, pad * 2 + rows.length * (line + 4));
  const canvas = makeCanvas(width, height);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fafafa'; g.fillRect(0, 0, width, height);
  g.font = '12px monospace'; g.textBaseline = 'top';
  rows.forEach((r, i) => {
    const y = pad + i * (line + 4);
    g.fillStyle = r.type === 'unknown' ? '#e5e5e5' : i % 2 ? '#ffffff' : '#f0f4f8';
    g.fillRect(pad, y - 2, width - pad * 2, line + 2);
    g.fillStyle = r.type === 'unknown' ? '#777777' : '#1d2a35';
    g.fillText(rowText(r), pad + 4, y, width - pad * 2 - 8);
  });
  return canvas.toDataURL('image/png');
}

/** 사진 JSON 한 줄 — 원본(raw)은 이미 가려진 것 · 칸 값만 짧게. */
const jsonRow = (r) => ({ type: r.type, at: r.at, time: r.time, source: r.source, source_kind: r.source_kind, name: r.name, text: r.text, cells: r.cells, raw: r.raw });

/**
 * 이벤트 줄 사진.
 * @param lane   레인 한 칸(kind:"events" · snapshot 칸 선택)
 * @param events 이벤트 목록
 * @param opts.step 이 단계까지 · opts.sources 출처 거르기 · opts.makeCanvas 캔버스 만들기(없으면 document)
 */
export function eventsSnapshot(lane, events, { step = null, sources = null, makeCanvas = null } = {}) {
  const cfg = { ...DEFAULTS, ...(lane?.snapshot || {}) };
  const { rows } = eventRows(lane, events, { step, sources, mask: Array.isArray(cfg.mask) ? cfg.mask : [] });
  const last = rows.slice(-cfg.last_n);
  const make = makeCanvas || (typeof document !== 'undefined'
    ? (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    : null);
  if (!make) throw new Error('캔버스를 만들 수 없다(브라우저 밖이면 makeCanvas 를 넘긴다)');
  const png = drawRows(last, make);
  const out = { format: cfg.format, step, sources, last_n: cfg.last_n, count: last.length, png };
  if (cfg.format === 'png+json') out.json = last.map(jsonRow);
  if (cfg.format === 'png+text') out.text = last.map(rowText).join('\n');
  return out;
}
