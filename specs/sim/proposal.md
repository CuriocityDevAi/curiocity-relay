# sim 제안 시제품 형식 명세

버전: M3-1204-D · 2026-12-04

## 목적

AI(오케)가 만드는 "눌러 볼 수 있는 웹 화면 시제품"의 저장 경로·파일 형식·서빙 규칙을 정의한다.
코드 브랜치가 아니라 단일 HTML 파일 안에서 버튼·화면 전환이 동작하는 가벼운 프로토타입.

---

## 1. 디렉토리 구조

```
sim/apps/<app-id>/proposals/
  <id>/
    index.html   ← 단일 자기완결 HTML 시제품
    meta.json    ← 메타데이터
```

- `<app-id>`: sim.config.json 의 `id` 값 (예: `meros-pos-cd`)
- `<id>`: 말풍선 ID 또는 `P-MMDD-N` 형식 (예: `P-1204-1`, `B-1204-1`)
- `_` 또는 `.` 로 시작하는 이름은 스캔 대상 외(예: `_archive`, `_patches`)

---

## 2. meta.json 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `title` | string | ✓ | 제안 제목 (UI 목록에 표시) |
| `source_bubble` | string | ✓ | 출처 말풍선 ID |
| `created_at` | ISO 8601 | ✓ | 만든 시각 |
| `status` | string | ✓ | `"안 봄"` \| `"봄"` \| `"승인"` |
| `screens` | string[] | ✓ | 바뀐 화면 번호(ID) 목록 — 누적 영향 계산용 |
| `note` | string | — | 보조 설명 (목록 부제로 표시) |

예시:
```json
{
  "title": "Points Earned — [확인] 버튼 추가",
  "source_bubble": "B-1204-1",
  "created_at": "2026-12-04T00:00:00Z",
  "status": "안 봄",
  "screens": ["points_earned", "welcome"]
}
```

---

## 3. index.html 제약

- **단일 파일**: 모든 CSS·JS·이미지(inline SVG, data URL)가 한 HTML 파일 안에 있어야 한다.
- **서버 호출 없음**: fetch, XHR, WebSocket 사용 금지.
- **외부 리소스 없음**: CDN·폰트·이미지 URL 로드 금지.
- **색**: CSS 변수(`--color-*`) 사용 — 추후 테마 연동 대비.
- **화면 전환**: JavaScript 로 `.active` 클래스 토글. 애니메이션 허용.

---

## 4. 서버 라우팅

### GET `/proposals/<app-id>/<id>/`

- `sim/core/build/serve.mjs` 가 `APP_DIR/proposals/<id>/index.html` 을 직접 서빙.
- `<app-id>` 가 현재 서버의 `APP_ID` 와 다르면 404.
- `<id>` 에 `..` 이 포함되거나 경로 탈출이 감지되면 404 (safeJoin 검사).

### GET `/sim-config.json` 의 `proposals` 배열

기존 flat JSON 제안과 함께 프로토타입도 포함된다:

```json
{
  "id": "P-1204-1",
  "name": "Points Earned — [확인] 버튼 추가",
  "note": "",
  "builds": null,
  "prototype": true,
  "protoUrl": "/proposals/meros-pos-cd/P-1204-1/",
  "meta": { ...meta.json 전체... }
}
```

- `prototype: true` 로 기존 builds 기반 제안과 구별.
- `protoUrl`: 클라이언트가 iframe 또는 링크로 직접 열 수 있는 경로.

---

## 5. 샘플

`sim/apps/meros-pos-cd/proposals/P-1204-1/`

- **화면 1 (Points Earned)**: "+100 포인트 적립" 표시 + [확인] 버튼
- **화면 2 (Welcome)**: 환영 메시지 — [← 다시 보기] 버튼으로 돌아올 수 있음
- CSS 변수로 색 관리, 외부 의존 없음
