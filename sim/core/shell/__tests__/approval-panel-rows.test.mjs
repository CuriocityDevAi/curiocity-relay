// M0-1207-P §A/§B: 확인 패널 row 수집 + expectedValues 형상 테스트.
// 셸의 전역(state, _collectApprovalRows) 를 흉내낸 가벼운 하네스로 로직만 분리 검증.
//
// 실행: node --test sim/core/shell/__tests__/approval-panel-rows.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// ── 셸의 핵심 로직만 포팅 (app.js:_collectApprovalRows 와 같은 모양) ──
function makeCollect(state) {
  function _lastApprovalHist() {
    const histList = state.pathHistory && state.pathId ? state.pathHistory[state.pathId] : null;
    if (!Array.isArray(histList) || histList.length === 0) return null;
    return histList[histList.length - 1];
  }
  function _collectApprovalRows() {
    const hist = _lastApprovalHist();
    if (!hist) return [];
    const steps = Array.isArray(hist.steps) ? hist.steps : [];
    const cands = Array.isArray(state.expectedCandidates?.candidates) ? state.expectedCandidates.candidates : [];
    if (cands.length === 0 || steps.length === 0) return [];
    const rows = [];
    for (const step of steps) {
      const bucket = state.stepCandidateValues?.[step.n] || {};
      for (const cand of cands) {
        const key = (cand.app || '') + ':' + cand.testid;
        const v = bucket[key];
        if (!v) continue;
        if (cand.assert_type === 'visible' && !v.visible) continue;
        if ((cand.assert_type === 'exact' || cand.assert_type === 'numeric_fuzzy') && !(v.text || '').trim()) continue;
        rows.push({
          stepN: step.n,
          screenName: step.screen || '(화면 미지정)',
          app: cand.app,
          candidate: cand,
          value: v,
        });
      }
    }
    return rows;
  }
  return _collectApprovalRows;
}

const BASE_CANDS = {
  candidates: [
    { key: 'ta_total', testid: 'checkout-grand-total', app: 'app-a', label_ko: '합계', assert_type: 'exact' },
    { key: 'cd_total', testid: 'cart-grand-value', app: 'cd', label_ko: '손님 합계', assert_type: 'exact' },
    { key: 'ta_qr',    testid: 'qris-qr-svg', app: 'app-a', label_ko: 'QR 그림', assert_type: 'visible' },
    { key: 'ta_num', testid: 'slip-sequence', app: 'app-a', label_ko: '주문 번호', assert_type: 'numeric_fuzzy' },
  ],
};

describe('approval panel row collection (M0-1207-P)', () => {
  it('① hist 없으면 빈 배열', () => {
    const collect = makeCollect({
      pathId: 'P-1', pathHistory: {},
      expectedCandidates: BASE_CANDS, stepCandidateValues: {},
    });
    assert.deepEqual(collect(), []);
  });

  it('② exact: 값 있으면 row, 빈 문자열이면 생략', () => {
    const collect = makeCollect({
      pathId: 'P-1',
      pathHistory: {
        'P-1': [{ steps: [
          { n: 1, screen: 'POS·Checkout' },
          { n: 2, screen: 'CD·장바구니' },
        ] }],
      },
      expectedCandidates: BASE_CANDS,
      stepCandidateValues: {
        1: { 'app-a:checkout-grand-total': { text: 'Rp 50.000', visible: true } },
        2: { 'cd:cart-grand-value': { text: '', visible: true } }, // 빈 문자열 → 제외
      },
    });
    const rows = collect();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].candidate.key, 'ta_total');
    assert.equal(rows[0].value.text, 'Rp 50.000');
  });

  it('③ visible: visible=false 이면 생략, true 면 포함', () => {
    const collect = makeCollect({
      pathId: 'P-2',
      pathHistory: { 'P-2': [{ steps: [{ n: 4, screen: 'AppA·Screen2' }] }] },
      expectedCandidates: BASE_CANDS,
      stepCandidateValues: {
        4: {
          'app-a:qris-qr-svg': { text: '', visible: true },
          'app-a:slip-sequence': { text: '', visible: true }, // numeric_fuzzy 빈 → 제외
        },
      },
    });
    const rows = collect();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].candidate.key, 'ta_qr');
    assert.equal(rows[0].value.visible, true);
  });

  it('④ numeric_fuzzy: 숫자 포함 텍스트면 포함', () => {
    const collect = makeCollect({
      pathId: 'P-3',
      pathHistory: { 'P-3': [{ steps: [{ n: 5, screen: 'POS·영수증' }] }] },
      expectedCandidates: BASE_CANDS,
      stepCandidateValues: {
        5: { 'app-a:slip-sequence': { text: 'A-12345', visible: true } },
      },
    });
    const rows = collect();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].candidate.assert_type, 'numeric_fuzzy');
  });

  it('⑤ row → expectedValues 형식 (R1) 조립', () => {
    const rows = [
      {
        stepN: 1, screenName: 'AppA·Screen1', app: 'app-a',
        candidate: { key: 'ta_total', testid: 'checkout-grand-total', app: 'app-a', label_ko: '합계', assert_type: 'exact' },
        value: { text: 'Rp 50.000', visible: true },
      },
      {
        stepN: 4, screenName: 'AppA·Screen2', app: 'app-a',
        candidate: { key: 'ta_qr', testid: 'qris-qr-svg', app: 'app-a', label_ko: 'QR 그림', assert_type: 'visible' },
        value: { text: '', visible: true },
      },
    ];
    const byStep = {};
    for (const r of rows) {
      const s = byStep[r.stepN] || { n: r.stepN, screen: r.screenName, values: [] };
      s.values.push({
        key: r.candidate.key, testid: r.candidate.testid, app: r.app,
        label_ko: r.candidate.label_ko, assert_type: r.candidate.assert_type,
        expected: r.value.text || '', visible: r.value.visible,
      });
      byStep[r.stepN] = s;
    }
    const nowIso = new Date().toISOString();
    const expectedValues = {
      version: 1,
      path_id: 'P-1',
      app_id: 'dummy-app',
      locked_at: nowIso,
      payment_mode: 'sandbox',
      db: 'dev-copy@' + nowIso,
      steps: Object.values(byStep).sort((a, b) => a.n - b.n),
    };
    assert.equal(expectedValues.payment_mode, 'sandbox');
    assert.ok(expectedValues.db.startsWith('dev-copy@'));
    assert.equal(expectedValues.steps.length, 2);
    assert.equal(expectedValues.steps[0].n, 1);
    assert.equal(expectedValues.steps[1].n, 4);
    assert.equal(expectedValues.steps[0].values[0].key, 'ta_total');
  });

  it('⑥ absent 단언 추가 — bubbleAbsentAsk → expectedValues.absent_asserts', () => {
    const bubbleAbsentAsk = {
      '7': {
        added: true,
        payload: {
          added_by: 'kyu', from_bubble: '7', note: '썩은 썸네일',
          targets: [{ app: 'app-a', testid: 'stale-thumb' }],
          assert_type: 'absent',
        },
      },
      '9': { dismissed: true }, // 거절 — 포함 안 됨
    };
    const absentAdds = [];
    for (const [, info] of Object.entries(bubbleAbsentAsk)) {
      if (info && info.added && info.payload) absentAdds.push(info.payload);
    }
    assert.equal(absentAdds.length, 1);
    assert.equal(absentAdds[0].from_bubble, '7');
    assert.equal(absentAdds[0].assert_type, 'absent');
    assert.equal(absentAdds[0].added_by, 'kyu');
  });
});
