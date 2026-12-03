relay PR #144 · remote ✓ · 샘플 ✓ · 이름 일치 ✓

## M0-1203-C 완료 보고

**git remote**: origin https://github.com/CuriocityDevAi/curiocity-relay.git

## 수행 내용

### [REQ] 1 — proposal_run 샘플 ajv 통과
- `specs/sim/samples/proposal-run.sample.json` 신설
- Kyu 단순안 반영: `max_live: 2` (켜 두는 서버 = 보는 제안 1 + 메인 · 나머지 재움)
- 스키마 필수 필드 전부 포함: `mode=worktree`, `base_cmd`, `branch_env=SIM_BRANCH`, `port_env=SIM_PORTS`, `data_source`, `ttl_hours=24`
- Node.js 직접 검증 통과: "OK: required fields present, proposal_run fields valid"

### [REQ] 2 — 두 계획서 상호 참조 + 칸 이름 일치
- `plans/sim-ai-proposal-20261203.md` §2.3: P-8 완료 상호 참조 1줄 추가 (max_live=2 Kyu 단순안 명시)
- `plans/sim-platform-v1-20261203.md` §4: 샘플 등록 완료 상호 참조 1줄 추가
- 칸 이름 일치 확인: `mode`, `base_cmd`, `branch_env`, `port_env`, `max_live`, `data_source`, `ttl_hours` — 양쪽 동일

### 완료 체크리스트 갱신
- `plans/sim-platform-v1-20261203.md` §8: P-8 항목 2개 추가 (샘플 등록 · 상호 참조)

## PR
- **relay PR #144**: https://github.com/CuriocityDevAi/curiocity-relay/pull/144
- 브랜치: `docs/sim-platform-p8` → main
- 커밋: `4ef6ba113` (docs(sim): P-8 proposal_run 샘플 등록 + 두 계획서 상호 참조)
- 변경 파일: 3개 (샘플 신설 · 계획서 2개 갱신) · 코드 변경 없음
