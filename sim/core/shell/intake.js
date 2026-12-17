// sim/core/shell/intake.js — 보낸 뒤 "진짜" 상태 (M0-1217-PA · 설계심 2단계 일감 E).
// 계획서 docs/plans/sim-stage2-plan-20261217.md 4(d) 표 그대로.
//   화면은 상태를 지어내지 않는다. 감시 장치가 채널에 남긴 접수 기록(intake/<id>.json · intake/_watch.json)을
//   GET /sim/intake 로 읽어서만 "접수됨 · 작업 중 · 막힘 · 답 옴"을 보인다. 기록이 없으면 "접수 기다리는 중" → 6분 뒤 "아직 아무도 안 봄".
//   - intakeLabel  : 상태 사다리 (순수 함수 · 시험 = __tests__/intake-status.test.mjs)
//   - watchLabel   : 감시 장치가 살아 있는지 (_watch.json 마지막 시각)
//   - intakeTrack · intakeRefresh : 보낸 말풍선 기억 · 서버에 묻기 (폴링 주기는 app.js intakePoll 이 쥔다)
//   - 사이드바 '접수 상태' 칸 = sidebarSection('intake', …) 로만 채운다 (sidebar.js 는 건드리지 않음)

const INTAKE_UNSEEN_MS = 6 * 60_000;  // 감시 주기 2분 × 2회 놓침 + 채널 여유 + 화면 폴링 1분 (계획서 4(d))
const INTAKE_WATCH_STALE_MS = 35 * 60_000; // 감시 장치(#330)는 값이 같으면 _watch.json 을 30분마다만 새로 씀 → 30분 + 여유 5분 (앱 무관)
// 감시 장치가 처음 돈 시각 (M2-1217-AO) = 채널에 intake/_watch.json 이 처음 커밋된 시각(실측 · 채널 git log).
//   감시 장치 프로그램이 이 시각 전에는 어디에도 없었으므로 어느 채널 · 어느 앱에나 맞는 아래 경계다(앱 이름 없음).
//   이보다 먼저 보낸 말풍선은 접수 기록이 생길 수 없다 → "아직 아무도 안 봄" 대신 "이전 기록 · 상태 기록 없음"(회색).
//   감시 장치가 since 를 쓰면 그것이 먼저다(intakeLabelOf · watch.since ?? 이 상수) — 나중에 감시를 시작한 채널도 그 시각을 따른다.
const INTAKE_WATCH_SINCE = '2026-12-17T07:05:45Z';

// 사다리 상태 이름 → 보내기 상태 줄 · 사이드바 줄의 data-testid 값.
const INTAKE_STATES = ['sending', 'waiting', 'unseen', 'watch-stopped', 'acked', 'received', 'working', 'blocked', 'answered', 'legacy'];

const intakeMs = (iso) => {
  const t = typeof iso === 'number' ? iso : Date.parse(iso ?? '');
  return Number.isFinite(t) ? t : null;
};
const intakeMin = (ms) => Math.max(0, Math.floor(ms / 60_000));
// 지금 renderSendStateBar 의 변환 그대로 — UTC ISO → WIB HH:MM.
function intakeHHMM(iso) {
  const t = intakeMs(iso);
  if (t == null) return '';
  return new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}
const intakeWho = (intake) => [intake?.task, intake?.hub ? '(' + intake.hub + ')' : null].filter(Boolean).join(' ');

/**
 * 상태 사다리. intake = 채널 intake/<id>.json (없으면 null) · sentAt = 보낸 시각(ISO · 없으면 보내는 중)
 * watchAt = intake/_watch.json 의 at (없으면 null) · now = ms.
 * watchSince = 감시 장치가 처음 돈 시각 (기본 INTAKE_WATCH_SINCE · null = 모름 → 옛 말풍선 구분 없이 지금 사다리).
 * @returns {{ state: string, text: string, dot: 'grey'|'orange'|'red'|'blue'|'green', pulse?: boolean }}
 * 🔴 intake 가 없으면 "작업 중" · "오케 확인" 을 절대 돌려주지 않는다.
 */
function intakeLabel(intake, sentAt, watchAt, now, watchSince = INTAKE_WATCH_SINCE) {
  const sent = intakeMs(sentAt);
  const who = intakeWho(intake);
  const st = intake && typeof intake === 'object' ? intake.state : null;
  if (st === 'answered') return { state: 'answered', text: '답 옴' + (who ? ' · ' + who : '') + ' — 답 보기', dot: 'green' };
  if (st === 'blocked') return { state: 'blocked', text: '막힘' + (who ? ' · ' + who : '') + ' — 리포트 보기', dot: 'red' };
  if (st === 'working') {
    const from = intakeMs(intake.at?.working) ?? intakeMs(intake.at?.received);
    return { state: 'working', text: '작업 중' + (who ? ' · ' + who : '') + (from != null ? ' · ' + intakeMin(now - from) + '분째' : ''), dot: 'blue', pulse: true };
  }
  if (st === 'received') return { state: 'received', text: '접수됨' + (who ? ' · ' + who : ''), dot: 'blue' };
  if (sent == null) return { state: 'sending', text: '보내는 중…', dot: 'grey' };
  // 옛 확인 파일(acks/) — 누가 봤다는 기록이지만 접수 기록은 아님. "오케 확인 · 작업 중" 이라 말하지 않는다.
  if (st === 'acked') return { state: 'acked', text: '보냄 ✓ ' + intakeHHMM(sentAt) + ' · 옛 확인 파일 있음 (접수 기록은 아직 없음)', dot: 'blue' };
  // 감시 장치가 생기기 전에 보낸 것 — 기록이 없는 것이 정상이다. 방치로 보이지 않게 회색 (같은 시각은 감시 장치가 있던 때).
  const since = intakeMs(watchSince);
  if (!st && since != null && sent < since) return { state: 'legacy', text: '이전 기록 · 상태 기록 없음', dot: 'grey' };
  const watch = intakeMs(watchAt);
  if (watch != null && now - watch > INTAKE_WATCH_STALE_MS) {
    return { state: 'watch-stopped', text: '감시 장치가 멈춰 있어요 — 오케가 직접 봐야 해요', dot: 'red' };
  }
  const age = now - sent;
  if (age >= INTAKE_UNSEEN_MS) return { state: 'unseen', text: '아직 아무도 안 봄 · ' + intakeMin(age) + '분째', dot: 'orange' };
  return { state: 'waiting', text: '보냄 ✓ ' + intakeHHMM(sentAt) + ' · 접수 기다리는 중', dot: 'grey' };
}

/** 감시 장치 한 줄. watch = { at, ok, version } | null. 아예 없으면 멈춤이라 단정하지 않고 회색 "기록 없음". */
function watchLabel(watch, now) {
  const at = intakeMs(watch?.at);
  if (at == null) return { state: 'none', text: '감시 장치 기록 없음', dot: 'grey' };
  const ago = intakeMin(now - at) + '분 전';
  if (now - at > INTAKE_WATCH_STALE_MS) return { state: 'stopped', text: '감시 장치 🔴 멈춤 · 마지막 ' + ago, dot: 'red' };
  if (watch.ok === false) return { state: 'error', text: '감시 장치 🔴 오류 · ' + ago, dot: 'red' };
  return { state: 'ok', text: '감시 장치 🟢 ' + ago, dot: 'green' };
}

// 여러 말풍선을 한 번에 보냈으면 줄에는 가장 늦은(손이 가야 하는) 것을 보인다.
const INTAKE_RANK = { blocked: 0, 'watch-stopped': 1, unseen: 2, sending: 3, waiting: 3, acked: 4, received: 5, working: 6, answered: 7, legacy: 8 };
function intakeWorst(labels) {
  return labels.reduce((a, b) => (a == null || (INTAKE_RANK[b.state] ?? 9) < (INTAKE_RANK[a.state] ?? 9) ? b : a), null);
}

// ── 기억 — 이 화면에서 보낸 말풍선 (화면 번호 → 저장소 번호 · 보낸 시각 · 글 한 줄).
const intakeStore = { tracked: new Map(), batch: [], items: {}, acked: new Set(), watch: null, fetched: false };

function intakeTrack(bubbleIds, channelIds = {}, sentAt = new Date().toISOString(), texts = {}) {
  for (const id of bubbleIds) {
    intakeStore.tracked.set(id, { channelId: channelIds?.[id] ?? id, sentAt, text: texts?.[id] ?? '' });
  }
  intakeStore.batch = [...bubbleIds];
}

// 화면 번호 → 그 말풍선의 접수 기록 (없으면 null · 옛 확인만 있으면 { state:'acked' }).
function intakeOf(id) {
  const t = intakeStore.tracked.get(id);
  if (!t) return null;
  const rec = intakeStore.items[t.channelId] ?? null;
  if (rec) return rec;
  return intakeStore.acked.has(t.channelId) ? { state: 'acked' } : null;
}
function intakeLabelOf(id, now) {
  const t = intakeStore.tracked.get(id);
  return intakeLabel(intakeOf(id), t?.sentAt ?? null, intakeStore.watch?.at ?? null, now, intakeStore.watch?.since ?? INTAKE_WATCH_SINCE);
}
// 답이 다 온 묶음은 더 물을 것이 없다.
const intakePending = () => [...intakeStore.tracked.keys()].filter((id) => intakeOf(id)?.state !== 'answered');

/** 보내기 상태 줄 몫 — 마지막으로 보낸 묶음 중 가장 늦은 것. 묶음이 비었으면 null. */
function intakeBarLabel(now) {
  const ids = intakeStore.batch.filter((id) => intakeStore.tracked.has(id));
  if (!ids.length) return null;
  const worst = intakeWorst(ids.map((id) => intakeLabelOf(id, now)));
  return ids.length > 1 ? { ...worst, text: '말풍선 ' + ids.length + '개 · ' + worst.text } : worst;
}

/** 서버에 한 번 묻는다. 바뀌었으면 true. fetchJson 은 app.js getJson (시험은 흉내를 넣는다). */
async function intakeRefresh(fetchJson = (typeof getJson === 'function' ? getJson : null)) {
  const ids = [...new Set([...intakeStore.tracked.values()].map((t) => t.channelId))];
  if (!fetchJson) return false;
  const r = await fetchJson('/sim/intake?ids=' + ids.map(encodeURIComponent).join(','));
  if (!r || r.ok === false) return false;
  const before = JSON.stringify([intakeStore.items, [...intakeStore.acked], intakeStore.watch]);
  intakeStore.items = r.items && typeof r.items === 'object' ? r.items : {};
  intakeStore.acked = new Set(Array.isArray(r.acked) ? r.acked : []);
  intakeStore.watch = r.watch ?? null;
  intakeStore.fetched = true;
  return before !== JSON.stringify([intakeStore.items, [...intakeStore.acked], intakeStore.watch]);
}

// ── 사이드바 '접수 상태' 칸 — 감시 장치 한 줄 + 보낸 말풍선마다 한 줄(점 · 문구 · 일감 ID).
function intakeDot(lab) {
  return h('span', { class: 'sbar-dot intake-dot intake-' + lab.dot + (lab.pulse ? ' intake-pulse' : '') });
}
function renderIntakeSection() {
  const now = Date.now();
  const w = watchLabel(intakeStore.watch, now);
  const watchRow = h('div', { class: 'sbar-row intake-watch', 'data-testid-intake-watch': w.state, title: intakeStore.watch?.version ? '판 ' + intakeStore.watch.version : '' }, [
    intakeDot(w),
    h('span', { class: 'sbar-row-main' }, h('span', { class: 'sbar-row-t' }, intakeStore.fetched ? w.text : '감시 장치 — 아직 안 물어봄')),
  ]);
  const ids = [...intakeStore.tracked.keys()].reverse().slice(0, 10);
  const rows = ids.map((id) => {
    const t = intakeStore.tracked.get(id);
    const lab = intakeLabelOf(id, now);
    const rec = intakeOf(id);
    return h('div', { class: 'sbar-row intake-row', 'data-testid-intake-row': lab.state, 'data-intake-id': t.channelId, title: t.channelId }, [
      intakeDot(lab),
      h('span', { class: 'sbar-row-main' }, [
        h('span', { class: 'sbar-row-t' }, lab.text),
        h('span', { class: 'sbar-row-m' }, [rec?.task ? '일감 ' + rec.task : null, t.text ? String(t.text).slice(0, 40) : null].filter(Boolean).join(' · ') || t.channelId),
      ]),
    ]);
  });
  return [watchRow, rows.length ? h('div', { class: 'sbar-rows' }, rows) : h('div', { class: 'sbar-empty' }, '이번에 보낸 말풍선이 없어요')];
}

if (typeof sidebarSection === 'function') sidebarSection('intake', renderIntakeSection, '접수 상태');
// 처음 그린 뒤 감시 장치 한 줄을 채운다 (보낸 것이 없어도). getJson 은 app.js 에 있어 모든 스크립트가 선 뒤에 묻는다.
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('DOMContentLoaded', () => {
    intakeRefresh().then(() => { if (typeof shellSlots !== 'undefined' && shellSlots) render(); }).catch(() => {});
  });
}
