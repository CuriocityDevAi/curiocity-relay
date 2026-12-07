R0-1207-X · PR #214 · REQUEST_CHANGES · 연결 대조 불일치 0 · 펼침 ✓ · 요약=목적+REQ ✓ · 스피너 초록 ✓ · CI 초록 ✓

## REQUEST_CHANGES 사유

REQ D.9 "키 입력 흉내 테스트" 미구현 — 블록 이동·원문 펼침/접힘·Esc 복귀 커서 유지·요약 펼침 테스트 없음.

7개 신규 테스트가 추가됐으나 미달:
- ✗ 블록 이동 (`_detailBlockCursor` ↑↓)
- ✗ 원문 펼침/접힘 (`_detailBlockExpanded` 토글)
- ✗ Esc 복귀 커서 유지 (`_detailStack.pop()` 후 `blockCursor` 복원)
- ✗ 요약 펼침 = 목적+REQ 번호 줄만 (`_readPromptSummary` 추출 범위)

원인: `_buildDetailLines`·`_readPromptSummary`·`_detailStack` 처리가 모두 main startup 클로저 내부 → export 없이 단위 테스트 불가. 별도 모듈 분리 필요.

## 연결 대조 (REQ 2)

| req  | prompt_ids (reqs.jsonl)                                       | 원장 대사 R-ref | 연결 합계 |
|------|---------------------------------------------------------------|-----------------|-----------|
| R074 | M0-1207-B                                                     | M0-1207-O       | 2         |
| R078 | M0-1207-F · M0-1207-I · M0-1207-J · R0-1207-L · M0-1207-K · R0-1207-N | M0-1207-K · M0-1207-L · R0-1207-N | 7 (중복 제거) |
| R088 | M2-1207-I                                                     | R0-1207-R · M2-1207-I | 2 (중복 제거) |

코드: `_lastPromptsByReqId.get(data.id)` 사용 → 불일치 0 ✓  
구버그(진행 중 전체 붙이기) 제거 확인 ✓

## 개별 항목

- **한 줄 설명**: `readQueueTitle`(첫 `# ` 제목) + `_fmtPromptStatusShort` 상태 ✓
- **스피너 초록**: `_spinnerActive` 판정 → 진행 단계(2~4·6~9)만 `C.green`+`C.reset`, 멈춤 step 1·5 없음 ✓; 검색도 `renderUnifiedReqRow` 경유 초록 ANSI 있음 ✓ (spinnerFrame=0 고정, 애니메이션 없음은 기존 동작)
- **[오케 요약] 펼침**: `_readPromptSummary` → `## 목적` 본문 + `## [REQ]` 내 `^\d+\.`·`^### ` 줄만, 전문 없음 ✓
- **Esc 복귀**: `_detailStack.pop()` → `blockCursor`·`scroll`·`blockExpanded` 복원 로직 맞음(테스트 없음)
- **폭 112/157**: 테스트 통과 ✓
- **CI**: charter pass · dup-gate pass ✓
- **테스트**: 46/46 ✓

## node scripts/tower.mjs --once 출력 (머리 발췌)

```
─ 요구 (89건 · 미완 74 · 미발부 2 · 보류 4 · 재언급 14!)  [f] 분류: 전체 (1/9) · 원장 c8ff6b4 · 2시간 전 ⚠ 원장 지연 ─
  R074(12-07)  P0  M3-1207-G+2  설계심  시작중  —  타임라인 = 화면 단위 박스…
  R078(12-07)  P0  R0-1207-N+6  설계심  ✓(Done 4h29m)  #210  정답 값 확인 — 승인 때 화면 값을…
```
