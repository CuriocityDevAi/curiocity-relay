PR #182 · 형식 명세 ✓ · 서빙·목록 ✓ · 샘플 시제품 클릭 전환 ✓

## 커밋

`b8c1d7a` feat(sim): 시제품 제안 서빙 — serve.mjs + 형식 명세 + 샘플 (M3-1204-D)

## 작업 내역

### REQ 1 — 기존 proposals 처리 파악
- `sim/core/build/serve.mjs` 285~310줄: `APP_DIR/proposals/*.json` (flat JSON) 파일을 읽어 proposals 목록 구성
- 빌드 산출물은 `OUT_DIR/proposals/<id>/<laneId>/index.html` 에 존재 여부로 `builds` 판별
- 기존 `/proposals/<id>/<laneId>/` 라우트는 `LANE_IDS.includes(propMatch[2])` 로 처리

### REQ 2 — 형식 명세
- `specs/sim/proposal.md` 신규 작성
- 경로: `sim/apps/<app>/proposals/<id>/index.html` + `meta.json`
- meta.json 필드: `title`, `source_bubble`, `created_at`, `status`(`안 봄`|`봄`|`승인`), `screens`(누적 영향 화면 목록), `note`(선택)
- index.html: 단일 자기완결 · 서버·외부 리소스 없음 · CSS 변수 색 · JS 클래스 토글 화면 전환

### REQ 3 — serve.mjs 확장 (기존 동작 유지)
- `GET /sim-config.json`: `protoProposals` 배열 추가 스캔
  - `_`/`.` 시작 디렉토리 제외 (→ `_archive`, `_patches` 무시)
  - `meta.json` + `index.html` 둘 다 있는 디렉토리만 포함
  - 응답: `{ ..., prototype: true, protoUrl: "/proposals/<app>/<id>/", meta }`
- `GET /proposals/<app>/<id>/` 라우트 추가
  - `propMatch[1] === APP_ID && !LANE_IDS.includes(propMatch[2])` 조건으로 기존 라우트와 분리
  - `safeJoin(APP_DIR/proposals, /<id>/index.html)` → `..` 등 경로 탈출 시 null → 404

### REQ 4 — 샘플 시제품
- `sim/apps/meros-pos-cd/proposals/P-1204-1/`
- 화면 1 (Points Earned): "+100 포인트 적립" + [확인] 버튼
- 화면 2 (Welcome): [확인] 클릭 후 화면 전환 · [← 다시 보기] 복귀 가능
- 단일 HTML · CSS 변수(`--color-*`) · inline SVG · 외부 의존 없음

### REQ 5 — 테스트
- `sim/core/build/__tests__/serve-proposals.test.mjs` (node --test, 통합)
- 실행 결과: **5/5 pass**

```
# tests 5
# pass 5
# fail 0
```

테스트 항목:
1. sim-config.json 목록에 `P-test-1` 뜨고 `prototype: true` · `protoUrl` 있음
2. `_archive` 하위 디렉토리는 목록에 올라오지 않음
3. `GET /proposals/test-app/P-test-1/` → 200 · 본문 포함
4. 없는 ID → 404
5. `..` 경로 탈출 → 404

## 스크린샷

화면 1 (Points Earned · [확인] 버튼 클릭 전):
- 녹색 별 아이콘 · "+100 포인트" · [확인] 파란 버튼

화면 2 (Welcome · [확인] 클릭 후):
- 파란 사람 아이콘 · "환영합니다" · [← 다시 보기] 복귀 버튼

(Playwright 자동 스크린샷 확인 완료)

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/182
브랜치: `feat/sim-proposal-prototype-server` · 머지는 오케 몫
