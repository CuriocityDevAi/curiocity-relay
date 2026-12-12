// sim/core/shell/ui.js
// 설계심 셸 — 버튼 · 토글 · 팝업 · 말풍선 입력.

function renderPathPopover() {
  const counts = { '확인됨': 0, '추가 확인 필요': 0, '걸어 봄': 0, '미확인': 0, '미승인': 0 };
  for (const p of state.paths) {
    const stt = state.pathStatuses[p.id] ?? '미확인';
    if (stt in counts) counts[stt]++; else counts['미확인']++;
  }
  const chip = (lbl, n, cls) => h('span', { class: 'filter-chip row-badge ' + cls }, lbl + ' ' + n);
  // M0-1130-AJ REQ 4: 선택된 경로의 cells 미리보기 + 걸은 칸 (현재 step 만큼) 굵게.
  const curPath = state.paths.find((p) => p.id === state.pathId);
  const curCells = Array.isArray(curPath?.cells) ? curPath.cells : [];
  const walkedN = Math.min(state.currentStep || 0, curCells.length);
  const cellsPreview = curCells.length > 0
    ? h('div', {
        'data-testid-path-cells': 'path-cells',
        style: 'font-size:11px;color:#3A3A37;padding:8px 10px;background:#FAFAF6;border-top:1px solid #DADAD5;line-height:1.5',
      }, [
        h('b', { style: 'color:#1C1C1A' }, '선택된 경로 칸 ('+walkedN+'/'+curCells.length+' 걸음) '),
        ...curCells.flatMap((c, idx) => [
          idx > 0 ? h('span', { style: 'color:#BDBDB8' }, ' → ') : null,
          h('span', {
            style: idx < walkedN
              ? 'font-weight:700;color:#1F4FB8'
              : 'color:#8A8A85',
            'data-cell-index': String(idx),
            'data-cell': c,
            title: c,
          }, cellLabel(c)),
        ]),
      ])
    : null;
  return h('div', { class: 'popover paths' }, [
    h('div', { class: 'filter-chips' }, [
      chip('확인됨', counts['확인됨'], 'b-verified'),
      chip('추가 확인 필요', counts['추가 확인 필요'], 'b-recheck'),
      chip('걸어 봄', counts['걸어 봄'], 'b-walked'),
      chip('미승인', counts['미승인'], 'b-unapproved'),
      chip('미확인', counts['미확인'], 'b-none'),
    ]),
    h('div', { class: 'path-rows' },
      state.paths.slice(0, 25).map((p) => {
        const stt = state.pathStatuses[p.id] ?? '미확인';
        const titleSuffix = stt === '확인됨' ? ' (성공)' : '';
        return h('button', {
          class: 'path-row' + (p.id === state.pathId ? ' cur' : ''),
          onClick: () => {
          if (p.id === state.pathId) { state.pathOpen = false; render(); return; }
          if (state.steps.length > 0) {
            state.switchDialog = { intent: 'path', pending: { pathId: p.id } };
            state.pathOpen = false;
            render();
          } else {
            state.pathId = p.id; state.pathOpen = false; render();
          }
        },
        }, [
          h('span', { class: 'path-row-id' }, p.id),
          h('span', { class: 'path-row-title' }, p.title + titleSuffix),
          h('span', { class: badgeClass(stt) + ' path-row-status' }, stt),
        ]);
      })),
    cellsPreview,
    h('div', { class: 'path-foot' }, '상태 기계에서 뽑은 25개 (featured) · 상태 토글: 각 행 오른쪽 배지 → 저장은 path-status.json'),
  ]);
}

function renderPropPopover() {
  if (state.proposals.length === 0) {
    return h('div', { class: 'popover props' }, [h('div', { style: 'padding:8px;font-size:12px;color:#5E5E59' }, '제안 없음 — model proposal.mjs 출력 대기')]);
  }
  // M0-1201-B: 빌드 없는 제안은 "빌드 없음" 뱃지로 표시 · 테스트 제안은 "테스트" 로.
  return h('div', { class: 'popover props' },
    state.proposals.map((p, i) => {
      const hasBuilds = !!p.builds && state.appIds.every((id) => p.builds[id]);
      const isTest = !!(p.data?.test);
      return h('button', {
        class: 'path-row prop-row' + (state.propVer === i + 1 ? ' cur' : '') + (hasBuilds ? '' : ' no-build'),
        'data-testid-prop-row': 'prop-' + (p.id || i + 1),
        'data-has-builds': hasBuilds ? '1' : '0',
        onClick: () => { state.propVer = i + 1; state.propOpen = false; render(); },
      }, [
        h('span', { class: 'prop-row-head' }, [
          h('span', { class: 'prop-row-key' }, String(i + 1)),
          h('span', { class: 'prop-row-name' }, p.name || ('제안 ' + (i + 1))),
          !hasBuilds
            ? h('span', { class: 'prop-row-badge no-build', 'data-testid-prop-row-nobuild': '1' }, '빌드 없음')
            : null,
          isTest ? h('span', { class: 'prop-row-badge test' }, '테스트') : null,
        ]),
        p.note ? h('span', { class: 'prop-row-note' }, p.note) : null,
      ]);
    }));
}

// M0-1201-A v3: 부품 옆 팝오버.
function renderBubblePopover() {
  // 어느 프레임을 anchor 로 할지 결정.
  // 우선순위: 마지막 선택 아이템이 el/role (rect 있음) 이면 그 프레임, 아니면 화면 전체 대상 프레임.
  // M3-1212-B: 선택이 비면 포커스 표시를 풀어, 다음 말풍선도 입력칸에 바로 포커스가 간다
  //   (안 풀면 두 번째 말풍선 글자가 앱 프레임으로 들어간다).
  if (state.sel.length === 0) { window.__popover_focused__ = false; return; }
  const last = state.sel[state.sel.length - 1];
  const anchorApp = last.app;
  const ref = frameRefs[anchorApp];
  if (!ref) return;
  const body = ref.section.querySelector('.frame-body');
  if (!body) return;
  const bodyRect = body.getBoundingClientRect();
  const POPW = 260;
  const POPMARGIN = 6;
  // 좌/상 기본값.
  let left = 10, top = 34;
  if (last.kind === 'screen') {
    // 프레임 머리 아래.
    left = Math.max(POPMARGIN, Math.round((bodyRect.width - POPW) / 2));
    top = 8;
  } else if (last.rect) {
    const d = state.device[anchorApp];
    const sf = state.shellFit || 1.0;
    const visW = Math.round(state.frame[anchorApp].w * sf);
    const visH = Math.round(state.frame[anchorApp].h * sf);
    const bodyW = Math.max(100, visW);
    const bodyH = Math.max(100, visH - 34);
    const k = Math.min(bodyW / d.w, bodyH / d.h);
    left = Math.round((last.rect.x + last.rect.w) * k + 10);
    top  = Math.max(2, Math.round(last.rect.y * k + last.rect.h * k + 6));
    // 프레임 밖으로 안 넘치게.
    if (left + POPW > bodyRect.width - POPMARGIN) left = Math.max(POPMARGIN, bodyRect.width - POPW - POPMARGIN);
    if (top > bodyRect.height - 100) top = Math.max(2, bodyRect.height - 100);
  }
  const n = state.currentStep || '-';
  const info = last.kind === 'screen'
    ? { ko: laneLabel(last.app) + ' 화면 전체' }
    : nameOf(last.app, last.testid);
  const pop = h('div', {
    class: 'bubble-popover',
    'data-testid-bubble-popover': 'bubble-popover',
    style: { left: left + 'px', top: top + 'px' },
  }, [
    h('div', { class: 'bp-title' }, '말풍선 · ' + (info.ko || last.testid) + ' · ' + n + '단계'),
    renderAttachments(state.draftAttachments, (id) => removeAttachment(state.draftAttachments, id)),
    h('textarea', {
      id: 'draft-popover',
      'data-testid-bubble-popover-input': 'bubble-popover-input',
      placeholder: '이 부분이 어떻게 되어야 하는지 편하게 적어 줘 · 사진이나 파일은 붙여넣기',
      onPaste: (e) => attachFromPaste(e, state.draftAttachments),
      value: state.draft,
      onInput: (e) => { state.draft = e.target.value; },
    }),
    h('div', { class: 'bp-row' }, [
      h('span', { class: 'bp-hint' }, '⌘Enter 달기 · Esc 닫기'),
      h('span', { style: 'display:flex;gap:4px' }, [
        h('button', {
          class: 'bp-cancel',
          'data-testid-bubble-popover-cancel': 'bubble-popover-cancel',
          onClick: () => clearSel(),
        }, '닫기'),
        h('button', {
          class: 'bp-save',
          'data-testid-bubble-popover-save': 'bubble-popover-save',
          onClick: () => saveBubble(),
        }, '달기'),
      ]),
    ]),
  ]);
  // body 에 붙임. 포커스는 선택 전환 때마다 넣어 "바로 쓸 수 있게".
  const bodyEl = ref.section.querySelector('.frame-body');
  bodyEl.appendChild(pop);
  // 포커스는 처음 열릴 때 1회만 (매 render 마다 steal 하면 UX 깨짐).
  if (state.sel.length > 0 && !document.activeElement?.id?.startsWith?.('draft')) {
    const ta = document.getElementById('draft-popover');
    if (ta && !window.__popover_focused__) {
      ta.focus();
      window.__popover_focused__ = true;
    }
  }
}

// M3-1212-C: 첨부 썸네일 줄. onRemove 가 있으면 올렸을 때 x 가 나온다.
function renderAttachments(list, onRemove) {
  if (!list?.length) return null;
  return h('div', { class: 'att-strip', 'data-testid-attachments': String(list.length), 'data-no-jump': '1' }, list.map((a) =>
    h('div', { class: 'att-item', 'data-testid-attachment': a.id }, [
      h('button', {
        class: 'att-open', title: a.name, 'aria-label': a.name + ' 크게 보기',
        onClick: (e) => { e.stopPropagation(); state.zoom = a; render(); },
      }, isImageFile(a) ? h('img', { src: a.url, alt: a.name }) : h('span', { class: 'att-file' }, a.name)),
      onRemove ? h('button', {
        class: 'att-remove', 'data-testid-attachment-remove': a.id, 'aria-label': a.name + ' 빼기',
        onClick: (e) => { e.stopPropagation(); onRemove(a.id); },
      }, '×') : null,
    ])));
}

// 크게 보기 — 첨부와 단계 사진이 같이 쓴다.
function renderZoom() {
  const z = state.zoom;
  if (!z) return null;
  const close = () => { state.zoom = null; render(); };
  return h('div', {
    class: 'bc-lightbox-backdrop zoom-backdrop', 'data-testid-zoom': '1',
    onClick: (e) => { if (e.target === e.currentTarget) close(); },
  }, h('div', { class: 'bc-lightbox', role: 'dialog', 'aria-label': z.name }, [
    isImageFile(z)
      ? h('img', { class: 'bc-lightbox-img', src: z.url, alt: z.name })
      : h('a', { class: 'att-file-link', href: z.url, download: z.name }, z.name + ' 내려받기'),
    h('div', { class: 'bc-lightbox-text' }, z.name),
    h('button', { class: 'bc-lightbox-close', 'data-testid-zoom-close': '1', onClick: close }, '닫기'),
  ]));
}

// 저장소에 저장된 말풍선 다시 보기 (새로고침 뒤에도 남는다).
function renderSentBubbles() {
  const sb = state.sentBubbles;
  if (!sb) return null;
  const close = () => { state.sentBubbles = null; render(); };
  const when = (at) => new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Jakarta', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  return h('div', {
    class: 'ap-backdrop', 'data-testid-sent-bubbles': '1',
    onClick: (e) => { if (e.target === e.currentTarget) close(); },
  }, h('div', { class: 'ap-modal', role: 'dialog', 'aria-label': '보낸 말풍선' }, [
    h('div', { class: 'ap-head' }, [
      h('div', { class: 'ap-title', style: 'flex:1' }, '보낸 말풍선'),
      h('button', { class: 'ap-close', 'data-testid-sent-bubbles-close': '1', 'aria-label': '닫기', onClick: close }, '✕'),
    ]),
    h('div', { class: 'sb-list' }, sb.loading ? '불러오는 중…'
      : sb.failed ? '저장소를 못 읽었어요 — 잠시 뒤 다시 열어 주세요'
      : sb.items.length === 0 ? '아직 보낸 말풍선이 없어요'
      : sb.items.map((b) => h('div', { class: 'sb-item', 'data-testid-sent-bubble': b.id }, [
          h('div', { class: 'sb-meta' }, when(b.at) + (b.step_id ? ' · ' + b.step_id + '단계' : '')),
          b.text ? h('div', {}, b.text) : null,
          renderAttachments(b.attachments),
        ]))),
  ]));
}

// V-1 (M3-1202-D): 지도 노드 💬 아이콘 클릭으로 열리는 말풍선 사이드 패널.
//   하단 "단계 기록" 이 가지고 있던 말풍선 달기·수정·삭제·되돌리기 UI 를 이 패널 안으로 옮김.
//   내부 셀렉터 `bubble-edit-ta-${id}` · data-testid-bubble-edit · data-testid-bubble-del
//   은 기존 이름 그대로 유지 (E 회귀 스펙 셀렉터).
function renderBubbleSidePanel(stepN) {
  const stepBubs = state.bubbles.filter((b) => b.step === stepN);
  const rows = stepBubs.map((b) => {
    const statusText = b.send_failed
      ? '못 보냄 — 채널 push 실패'
      : b.dirty
      ? '수정됨 — 다시 보내기 필요'
      : b.summarized ? '정리됨' : b.sent ? '오케에게 보냄' : '아직 안 보냄';
    const statusColor = b.send_failed ? '#8A2E2E' : b.dirty ? '#8A4300' : '#5E5E59';
    const isEditing = state.editingBubbleId === b.id;
    return h('div', {
      class: 'bubble-item' + (isEditing ? ' focused' : ''),
      'data-testid-bubble': 'bubble-' + b.id,
      'data-testid-bubble-dirty': b.dirty ? '1' : '0',
      onClick: (e) => {
        if (isEditing) return;
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest('[data-no-jump]')) return;
        pinFocusBubbleStep(b);
      },
    }, [
      h('div', { style: 'display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap' }, [
        h('span', { style: 'font-size:11px;color:' + statusColor },
          '#' + b.id + ' · ' + (b.targets || []).map((t) => (t.name || t.testid)).join(', ') + ' · ' + statusText),
        h('span', { 'data-no-jump': '1', style: 'display:flex;gap:4px' }, [
          b.send_failed ? h('button', {
            'data-testid-bubble-retry': 'retry-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9A0A0;border-radius:6px;background:#fff;color:#8A2E2E;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); sendToOke(); },
          }, '다시 보내기') : null,
          h('button', {
            'data-testid-bubble-edit': 'edit-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9C9C4;border-radius:6px;background:#fff;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); beginEditBubble(b.id); },
          }, isEditing ? '편집중' : '수정'),
          h('button', {
            'data-testid-bubble-del': 'del-' + b.id,
            style: 'height:22px;padding:0 8px;border:1px solid #C9A0A0;border-radius:6px;background:#fff;color:#8A2E2E;font-size:11px;cursor:pointer',
            onClick: (e) => { e.stopPropagation(); deleteBubble(b.id); },
          }, '삭제'),
        ]),
      ]),
      isEditing
        ? h('div', { class: 'bubble-edit-inline', 'data-no-jump': '1' }, [
            h('textarea', {
              id: 'bubble-edit-ta-' + b.id,
              'data-testid-bubble-edit-input': 'edit-input-' + b.id,
              value: state.editDraft,
              onInput: (e) => { state.editDraft = e.target.value; },
            }),
            h('div', { class: 'bei-row' }, [
              h('button', {
                class: 'bei-save',
                'data-testid-bubble-edit-save': 'edit-save-' + b.id,
                onClick: (e) => { e.stopPropagation(); commitEditBubble(); },
              }, '저장 ⌘Enter'),
              h('button', {
                class: 'bei-cancel',
                'data-testid-bubble-edit-cancel': 'edit-cancel-' + b.id,
                onClick: (e) => { e.stopPropagation(); cancelEditBubble(); },
              }, '취소 Esc'),
            ]),
          ])
        : h('span', { style: 'font-size:14px' }, b.text),
      renderAttachments(b.attachments, b.sent ? null : (id) => removeAttachment(b.attachments, id)),
    ]);
  });
  if (!rows.length) rows.push(h('div', { style: 'font-size:13px;color:#5E5E59' },
    '이 단계엔 말풍선이 없어. 프레임에서 Shift + 클릭으로 대상을 고르고 부품 옆 팝오버에서 적으면 돼.'));
  return h('section', {
    class: 'bubble-side-panel',
    'data-testid-bubble-side-panel': 'side-panel-' + stepN,
    'aria-label': stepN + '단계 말풍선 · 사이드 패널',
  }, [
    h('div', { class: 'bsp-head' }, [
      h('div', { style: 'font-size:12px;font-weight:700;color:#7A5A00' },
        stepN + '단계 말풍선 · ' + stepBubs.length + '개'),
      h('button', {
        class: 'bsp-close',
        'data-testid-bubble-side-panel-close': 'side-panel-close',
        onClick: () => { state.bubbleSidePanelStep = null; render(); },
      }, '닫기'),
    ]),
    h('div', { class: 'bsp-body' }, rows),
  ]);
}

function renderSummary(_stepBubs) {
  // V-1 (M3-1202-D): 말풍선 pane 은 사이드 패널(renderBubbleSidePanel) 로 이관.
  //   하단 요약은 "오케 정리 · 바뀐 점" 만 남겨 둔다.
  const oke = state.bubbles.filter((b) => b.dirty || !b.sent);
  return h('section', { class: 'summary', 'aria-label': '이 단계 정리' }, [
    h('div', { class: 'summary-pane' }, [
      h('div', { style: 'font-size:12px;font-weight:700' }, '오케 정리 · 바뀐 점'),
      h('div', {
        'data-testid-oke-again': 'oke-again',
        style: 'font-size:12px;color:#5E5E59',
      }, oke.length
        ? '[오케에게 보내기 (' + oke.length + ')] 에 다시 포함될 말풍선 ' + oke.length + '개 (수정·미송신).'
        : '모두 보낸 상태 — 새 수정 없음.'),
      h('div', { style: 'font-size:13px;color:#5E5E59' }, state.proposals.length ? '변경 건 ▾에서 버전을 고르면 비교가 여기에 올라와.' : '아직 변경 건 없음 — 오케가 정리하면 여기에 올라와.'),
    ]),
  ]);
}

// M0-1201-A v3: 되돌리기 5초 토스트.
function renderUndoToast() {
  const u = state.undoBubble;
  if (!u) return h('div', {});
  const remain = Math.max(0, 5 - Math.round((Date.now() - u.at) / 1000));
  return h('div', { class: 'undo-toast', 'data-testid-undo-toast': 'undo-toast' }, [
    h('span', {}, '말풍선 삭제됨 · ' + remain + '초 안에 되돌리기 가능'),
    h('button', { 'data-testid-undo': 'undo-btn', onClick: () => undoDelete() }, '되돌리기'),
  ]);
}

// ─────────────────────── R066: 미매핑 카드 스택 ──────────────────────────────
// M1-1204-F · 빨간 목록 → 화면 우하단 최대 3장 카드 · [추가][이름 고쳐서 추가][액션 아님][컴포넌트 보기]

function renderUnmappedCardStack() {
  const cards = state.unmappedCards;
  if (cards.length === 0 && state.unmappedCardPopup == null) return null;

  const MAX_VISIBLE = 3;
  const visible = cards.slice(-MAX_VISIBLE);
  const hiddenCount = Math.max(0, cards.length - MAX_VISIBLE);

  const popupCard = state.unmappedCardPopup
    ? cards.find((c) => c.id === state.unmappedCardPopup)
    : null;
  const popupEl = popupCard ? renderComponentPopup(popupCard) : null;

  // M0-1206-E §[REQ 6]: 기본 접힘 — "오케 정리" 패널 · 손님 화면 프레임을 덮지 않게. 뱃지만 노출.
  //   팝업이 열렸거나 (state.unmappedExpanded === true) 일 때만 카드 펼침.
  const expanded = !!state.unmappedExpanded || !!popupEl;

  if (!expanded) {
    const totalN = cards.length;
    const toggle = h('button', {
      class: 'unmapped-stack-toggle',
      'data-testid-unmapped-stack-toggle': 'collapsed',
      'aria-expanded': 'false',
      title: '미매핑 카드 ' + totalN + '개 펼치기',
      onClick: () => { state.unmappedExpanded = true; render(); },
    }, '미매핑 ' + totalN + ' ▴');
    return h('div', {
      class: 'unmapped-card-stack unmapped-card-stack-collapsed',
      'data-testid-unmapped-stack': 'stack',
      'data-stack-expanded': '0',
    }, [toggle]);
  }

  const overflowEl = hiddenCount > 0
    ? h('div', { class: 'unmapped-overflow' }, '+' + hiddenCount + ' 개 더')
    : null;

  const cardEls = visible.map((card) => renderUnmappedCard(card));

  const collapse = h('button', {
    class: 'unmapped-stack-collapse',
    'data-testid-unmapped-stack-toggle': 'expanded',
    'aria-expanded': 'true',
    title: '미매핑 카드 접기',
    onClick: () => {
      state.unmappedExpanded = false;
      state.unmappedCardPopup = null;
      render();
    },
  }, '접기 ▾');

  return h('div', {
    class: 'unmapped-card-stack',
    'data-testid-unmapped-stack': 'stack',
    'data-stack-expanded': '1',
  }, [collapse, overflowEl, popupEl, ...cardEls].filter(Boolean));
}

function renderUnmappedCard(card) {
  const isRenaming = card.renaming;

  const inlineInput = isRenaming
    ? h('input', {
        type: 'text',
        class: 'unmapped-card-rename-input',
        value: card.suggestedLabel,
        'data-testid-unmapped-rename-input': card.id,
        onInput: (e) => { card.suggestedLabel = e.target.value; },
        onKeydown: (e) => {
          if (e.key === 'Enter') { card.renaming = false; addTempAction(card, card.suggestedLabel); }
          if (e.key === 'Escape') { card.renaming = false; render(); }
        },
      })
    : null;

  const addBtn = isRenaming
    ? h('button', {
        class: 'unmapped-card-btn primary',
        'data-testid-unmapped-add-confirm': card.id,
        onClick: () => { card.renaming = false; addTempAction(card, card.suggestedLabel); },
      }, '확인')
    : h('button', {
        class: 'unmapped-card-btn primary',
        'data-testid-unmapped-add': card.id,
        onClick: () => addTempAction(card, null),
      }, '추가');

  const renameBtn = isRenaming
    ? null
    : h('button', {
        class: 'unmapped-card-btn',
        'data-testid-unmapped-rename': card.id,
        onClick: () => { card.renaming = true; render(); },
      }, '이름 고쳐서 추가');

  const nonActionBtn = h('button', {
    class: 'unmapped-card-btn',
    'data-testid-unmapped-non-action': card.id,
    onClick: () => markNonAction(card),
  }, '액션 아님');

  const viewBtn = h('button', {
    class: 'unmapped-card-btn' + (state.unmappedCardPopup === card.id ? ' on' : ''),
    'data-testid-unmapped-view': card.id,
    onClick: () => {
      state.unmappedCardPopup = state.unmappedCardPopup === card.id ? null : card.id;
      render();
    },
  }, '컴포넌트 보기');

  const btns = h('div', { class: 'unmapped-card-btns' }, [
    addBtn,
    renameBtn,
    nonActionBtn,
    viewBtn,
  ].filter(Boolean));

  return h('div', {
    class: 'unmapped-card',
    'data-testid-unmapped-card': card.id,
    'data-unmapped-testid': card.testid,
  }, [
    h('div', { class: 'unmapped-card-head' }, [
      h('div', { class: 'unmapped-card-info' }, [
        h('span', { class: 'unmapped-card-step' }, '#' + card.step),
        card.count > 1 ? h('span', { class: 'unmapped-card-count' }, ' ×' + card.count) : null,
        h('span', { class: 'unmapped-card-testid' }, card.testid),
      ].filter(Boolean)),
      h('button', {
        class: 'unmapped-card-close',
        'data-testid-unmapped-close': card.id,
        title: '닫기',
        onClick: () => { removeUnmappedCard(card.id); render(); },
      }, '✕'),
    ]),
    h('div', { class: 'unmapped-card-screen' }, (card.app || '—') + (card.screen ? ' · ' + card.screen : '')),
    isRenaming
      ? h('div', { class: 'unmapped-card-rename' }, [inlineInput])
      : h('div', { class: 'unmapped-card-label' }, card.suggestedLabel),
    btns,
  ]);
}

function renderComponentPopup(card) {
  if (!card) return null;
  const cap = card.capture;

  // R3: captureUrl 있으면 실제 사진 + 빨간 네모, 없으면 빈 바탕 + 빨간 네모.
  const screenDiv = h('div', {
    class: 'unmapped-popup-screen',
    'data-testid-unmapped-popup-screen': 'screen',
    style: cap && cap.captureUrl ? 'height:auto' : '',
  });
  if (cap && cap.captureUrl) {
    const img = h('img', {
      src: cap.captureUrl,
      style: 'display:block;width:100%;height:auto;cursor:zoom-in',
      title: '클릭 = 크게 보기',
      onClick: () => window.open(cap.captureUrl, '_blank'),
    });
    screenDiv.appendChild(img);
  }
  if (cap && cap.normRect) {
    const r = cap.normRect;
    const indicator = h('div', {
      class: 'unmapped-popup-indicator',
      style: {
        left: (r.x * 100).toFixed(1) + '%',
        top: (r.y * 100).toFixed(1) + '%',
        width: Math.max(r.w * 100, 4).toFixed(1) + '%',
        height: Math.max(r.h * 100, 4).toFixed(1) + '%',
      },
    });
    screenDiv.appendChild(indicator);
  }

  const kv = (k, v) => [
    h('b', {}, k),
    h('code', {}, v || '—'),
  ];

  return h('div', {
    class: 'unmapped-component-popup',
    'data-testid-unmapped-popup': card.id,
  }, [
    h('button', {
      class: 'unmapped-popup-close',
      'data-testid-unmapped-popup-close': card.id,
      onClick: () => { state.unmappedCardPopup = null; render(); },
    }, '✕'),
    h('div', { class: 'unmapped-popup-title' }, '컴포넌트 보기 · #' + card.step),
    screenDiv,
    h('div', { class: 'unmapped-popup-kv' }, [
      ...kv('화면', (card.app || '—') + (card.screen ? ' · ' + card.screen : '')),
      ...kv('요소 종류', cap?.elementKind || '—'),
      ...kv('보이는 글자', cap?.visibleText || '(없음)'),
      ...kv('testid', card.testid),
    ]),
  ]);
}

// ── R4 (M2-1204-I) R067/R068 ─────────────────────────────────────────────────

// "한 바퀴 끝났어요. 경로 종료할까요?" 제안 바 (강제 아님 · 10초 자동 사라짐).
function renderEndSuggestBanner() {
  if (!state.endSuggest) return null;
  return h('div', {
    class: 'end-suggest-bar',
    'data-testid-end-suggest': 'end-suggest-bar',
    role: 'status',
  }, [
    h('span', {}, '한 바퀴 끝났어요. 경로 종료할까요?'),
    h('button', {
      class: 'end-suggest-btn primary',
      'data-testid-end-suggest-yes': '1',
      onClick: () => { state.endSuggest = false; endPath({ save: true, savedAs: '미승인' }); },
    }, '종료'),
    h('button', {
      class: 'end-suggest-btn',
      'data-testid-end-suggest-no': '1',
      onClick: () => { state.endSuggest = false; render(); },
    }, '계속'),
  ]);
}

// 모드 전환·시나리오 선택 전 확인 다이얼로그.
// state.switchDialog = { intent:'mode'|'path', pending:{testMode?,pathId?} }
function renderSwitchDialog() {
  const d = state.switchDialog;
  if (!d) return null;
  return h('div', {
    class: 'switch-dialog-overlay',
    'data-testid-switch-dialog': 'overlay',
    onClick: (e) => { if (e.target === e.currentTarget) { state.switchDialog = null; render(); } },
  }, [
    h('div', { class: 'switch-dialog' }, [
      h('div', { class: 'switch-dialog-title' }, '지금 경로를 종료하고 저장할까요?'),
      h('div', { class: 'switch-dialog-body' },
        '진행 중 경로(' + (state.steps.length) + '단계)가 있어요. 저장하면 미승인으로 보관돼요.'),
      h('div', { class: 'switch-dialog-row' }, [
        h('button', {
          class: 'switch-dialog-btn primary',
          'data-testid-switch-save': '1',
          onClick: () => {
            endPath({ save: true, savedAs: '미승인' });
            applySwitchPending(d);
          },
        }, '저장 후 전환'),
        h('button', {
          class: 'switch-dialog-btn danger',
          'data-testid-switch-discard': '1',
          onClick: () => {
            endPath({ save: false });
            applySwitchPending(d);
          },
        }, '버리고 전환'),
        h('button', {
          class: 'switch-dialog-btn',
          'data-testid-switch-cancel': '1',
          onClick: () => { state.switchDialog = null; render(); },
        }, '취소'),
      ]),
    ]),
  ]);
}

function applySwitchPending(d) {
  state.switchDialog = null;
  if (d.intent === 'mode' && d.pending.testMode != null) {
    state.testMode = d.pending.testMode;
  } else if (d.intent === 'path' && d.pending.pathId != null) {
    state.pathId = d.pending.pathId;
    state.pathOpen = false;
  }
  render();
}

// ── R-γ2: 시나리오 일치 팝업 ────────────────────────────────────────────────

function renderScenarioMatchDialog() {
  const d = state.scenarioMatchDialog;
  if (!d) return null;
  return h('div', {
    class: 'scenario-match-overlay',
    'data-testid-scenario-match': 'overlay',
    onClick: (e) => { if (e.target === e.currentTarget) { state.scenarioMatchDialog = null; render(); } },
  }, [
    h('div', { class: 'scenario-match-dialog' }, [
      h('div', { class: 'scenario-match-body' },
        '방금 자유테스트 경로는 기존 시나리오 \'' + d.pathTitle + '\' 와 같습니다. 해당 경로를 미확인에서 확인됨(혹은 성공) 으로 바꿀까요?'),
      h('div', { class: 'scenario-match-row' }, [
        h('button', {
          class: 'scenario-match-btn primary',
          'data-testid-scenario-match-yes': '1',
          onClick: () => confirmScenarioMatch(),
        }, 'Yes'),
        h('button', {
          class: 'scenario-match-btn',
          'data-testid-scenario-match-no': '1',
          onClick: () => { state.scenarioMatchDialog = null; render(); },
        }, 'No'),
      ]),
    ]),
  ]);
}

function renderScenarioMatchToast() {
  if (!state.scenarioMatchToast) return null;
  return h('div', {
    class: 'scenario-match-toast',
    'data-testid-scenario-match-toast': 'toast',
    role: 'status',
  }, state.scenarioMatchToast);
}

// M0-1205-B: 경로 종료 시 비교 기준이 없을 때 힌트 (8초 자동 소멸).
function renderScenarioNoRefHint() {
  if (!state.scenarioNoRefHint) return null;
  return h('div', {
    class: 'scenario-match-toast',
    'data-testid-scenario-no-ref-hint': 'no-ref-hint',
    role: 'status',
  }, '비교할 시나리오 경로가 아직 없습니다 — 시나리오 모드로 한 번 돌고 승인하면 다음부터 자동 비교됩니다');
}
