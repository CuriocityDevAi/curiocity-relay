PR #202 · 수정요청 · 저장 ✓ · 복원 ✓ · 대기열 ✗ · 이미지 거부 ✓ · 이전 dry-run 2건

## 판정: 수정요청

### REQ별 결과

| REQ | 항목 | 결과 | 비고 |
|---|---|---|---|
| 1 | 저장 | ✓ | 4파일 생성 · scrubbedTrace 사용으로 전화번호 원문 0 |
| 2 | 복원 | ✓ | server.listen 시 loadApprovedSpecs 호출 · _test 제외 |
| 3 | 대기열 | ✗ | 토스트 "대기 중" ✓ · 로컬 보존 ✓ · 시작 시 retransmit **없음** |
| 4 | 이미지 거부 | ✓ | IMAGE_EXTS 가드 + 200KB 경고 존재 |
| 5 | 이전 dry-run | — | 2건 대상 (sim-try 경로) |

### 블로커 상세 — [REQ-3]

`channel.mjs` 경고: "다음 **저장** 시 재시도"
요건: "다음 **시작** 때 재전송"

`channel.mjs`에 `flushPending()` export 추가 후 `serve.mjs` `server.listen` 콜백에서 호출 필요.

### dry-run 결과

- `~/projects/curiocity-relay/sim/verify/approved` → 0건
- `~/projects/sim-try/sim/verify/approved` → 2건 (53ca02d292 trace 3건, test-path-review trace 1건)
- `~/curiocity-live/sim-inbox` trace 양쪽 존재

### PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/202 에 COMMENT 제출 완료
(본인 PR이므로 REQUEST_CHANGES 대신 COMMENT로 제출)
