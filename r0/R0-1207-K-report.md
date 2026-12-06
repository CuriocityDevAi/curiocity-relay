main 3356d08 · 고쳐서 유지 · 회귀 ✓ · 카드 ✓ · 이미지 git 0 ✓

# R0-1207-K 사후 리뷰 — 말풍선 카드 (3356d08)

## 검토 방법
- worktree: `~/projects/curiocity-relay-wts/R0-1207-K` (HEAD = 3356d08 포함 main)
- 실측 sim-try.sh: 포트 충돌 및 storeport 동시 한계(3) 초과로 불가 → vlite 단위 테스트로 대체
- 비교 baseline: 3356d08~1 (a14f0027)

---

## [REQ 1] 설계심 — 경로 초기화 · 화면 단위 타임라인 · 보내기 상태 · 승인 → 채널 저장

| 항목 | 결과 | 비고 |
|------|------|------|
| 화면 단위 타임라인 (M0-1207-B) | ✓ 5/5 pass | |
| 보내기 상태 idempotency | ✓ 5/5 pass | M0-1207-B D 테스트 포함 |
| R1 회귀 (승인·채널 저장 포함) | ✓ 4/4 pass | |
| 경로 초기화 (M0-1207-A) | ⚠️ 5/5 fail — **기존 불량** | baseline a14f0027에서도 동일 실패 · 3356d08 무관 |

기존 불량인 M0-1207-A 테스트를 제외하면 설계심 회귀 없음.

---

## [REQ 2] 말풍선 카드 기능 — 카드 2장 · 썸네일+노란 테두리 · 크게 보기 · [수정]→revisions · [삭제] · 카드↔타임라인

테스트 vlite-m0-1207-g A~F **6/6 pass**:

- **A** — 말풍선 2개 주입 → 카드 2장 · 카드 구조 · 스샷 없이 회색 자리 ✓
- **B** — [수정] 클릭 → 편집 UI · sent 말풍선 수정 → revisions=1 ✓
- **C** — [삭제] 클릭 → 카드 1장으로 감소 ✓
- **D** — 카드 클릭 → 타임라인 ● 깜빡임 · 타임라인 ● 클릭 → 카드 범위 내 ✓
- **E** — 스샷 URL 주입 → img 썸네일 + 노란 테두리 오버레이 ✓
- **F** — 회귀: 타임라인 박스 · 말풍선 배지 · 보내기 버튼 ✓

---

## [REQ 3] 스샷 위치 · git 이미지 · 채널 이미지

- 저장 경로: `~/curiocity-sim-store/shots/<bubbleId>.webp` — git repo 외부 ✓
- 3356d08 변경 파일 중 `.png/.jpg/.webp/.gif/.svg` = **0** ✓
- `~/curiocity-sim-store/shots/` 현재 파일 수: **0** (sim 미가동) ✓
- 스샷 크기: 가로 480px · 세로 비례(innerHeight 기준) · JPEG(0.72) → WebP(0.75) 변환 · 약 30~80KB 예상

---

## [REQ 4] html-to-image 번들 · raw hex · charter

### html-to-image
- 위치: `sim/core/bridge/vendor/html-to-image.js` (19,568 bytes, UMD JS 텍스트)
- 사용: bridge iframe에만 `<script src="/vendor/html-to-image.js">` 주입 — 메인 shell 번들 무관
- 콘솔 에러: `window.htmlToImage` 없을 경우 `no-lib` 에러 반환 후 graceful 처리 ✓
- raw binary / hex 없음 ✓

### raw hex — ❌ HARD RULE 위반
M0-1206-F에서 "raw hex 를 :root 로 승격 · 의미 이름만 쓴다" HARD RULE이 존재함에도 `.bc-*` CSS에 20개 고유 색상(36회 사용)을 직접 기재:

```
#7A5A00  #EEDBA4  #E2A100  #EFEFEB  #BDBDB8
#1F4FB8  #5E5E59  #8A8A85  #FFF8E6  #8A5A00
#E6F4EA  #1A5C34  #A6D9B4  #FCE8E8  #8A2E2E
#E8A0A0  #C9A0A0  #C9C9C4  #1C1C1A  #fff
```

M0-1207-B CSS(타임라인)는 동일 커밋 이전에 `:root { --tl-* }` 변수화 패턴을 준수한 반면, 이번 `.bc-*` CSS는 준수하지 않음.

### charter 검사
- HEAD 위반: TOTAL 30 (A5) — baseline과 동일 → **신규 위반 0** ✓
- 3356d08이 charter 위반을 추가하지 않음 ✓

---

## 결론: 고쳐서 유지

**유지 근거**
- 기능 정상: 카드·썸네일·노란 테두리·크게 보기·수정/삭제·카드↔타임라인 연결 6/6 ✓
- 기존 회귀 없음: M0-1207-B 5/5 · R1 4/4 ✓
- 이미지 git 0 · 채널 0 ✓
- charter 신규 위반 0 ✓

**수정 필요 항목 (1건)**
| 항목 | 위반 조항 | 수정 방법 |
|------|-----------|-----------|
| `.bc-*` CSS raw hex 20종 36회 | M0-1206-F HARD RULE | `index.html` `:root`에 `--bc-*` 변수 등록 후 `var(--bc-*)` 참조로 교체 |

경로 초기화(M0-1207-A) 테스트 실패는 이번 커밋 이전부터 존재하는 기존 불량이므로 별도 태스크로 처리해야 함.
