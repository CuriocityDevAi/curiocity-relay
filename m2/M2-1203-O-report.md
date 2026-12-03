#160 APPROVE · 노랑 ✓ · 토글 ✓ · 제안 0 ✓

## 검증 환경
- 브랜치: `fix/sim-shell-1203-n` (9b5575e)
- 포트: 8097 (8093/8095 금지)
- 방법: Playwright 실기 + 코드 로직 확인 + API 확인

## REQ별 판정

| REQ | 항목 | 결과 | 근거 |
|-----|------|------|------|
| R057 | 화면 이동 → sel 해제 | ✓ | Playwright: sel before=1 after=0 |
| R057 | jumpToStep → sel 해제 | ✓ | 코드: `state.sel=[]` 삽입 (app.js:420) |
| R057 | 말풍선 내용 유지 | ✓ | bubbles 별도 저장 · sel만 초기화 |
| R058 | 토글이 드롭박스 바로 위 | ✓ | toggle.y=107 < picker.y=138 (boundingBox) |
| R058 | 자유 모드 비활성 | ✓ | `path-toggle-disabled` 클래스 + onClick 가드 |
| R058 | 시나리오 모드 활성 | ✓ | pathOpen=true after 시나리오 click |
| REQ3 | 제안 0개 | ✓ | API count=0 · btn="제안 없음" |
| REQ3 | _archive 보존 | ✓ | P-1130-1718 / P-1130-1718-v1.json / P-1130-1718.json 존재 |

## verify
- 09:15:16 run (같은 커밋) ✓41+fixme0/41
- F-dropdown/F-overlap/G-banner/G-key0 = 계획적 실패 · REQUIRED_OK=41 충족

## 기타
- `serve.mjs` `pushError` 스코프 버그 수정 ✓
- `run.sh` grep 패턴 수정 (`||` 패턴) ✓

## PR 코멘트
https://github.com/CuriocityDevAi/curiocity-relay/pull/160#issuecomment-7373982175

수정·머지 없음.
