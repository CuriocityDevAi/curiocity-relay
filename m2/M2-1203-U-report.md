# M2-1203-U 리포트

#164 APPROVE · 스펙 live green ✓ · rebase ✓ · 배지 ✓

## 작업 내용

PR #164 (`feat/sim-cd-dist-fresh`) — CD 손님 화면 storeport 최신 빌드 자동화 (M3-1203-P) + Test A 배지 어설션 수정 (M3-1203-R)

## 1. shell.m3-1203-p e2e 스펙 live 실행 ✓

- 포트 9095 (Kyu 실사용 8095 와 별개)
- `sim-build-fork.mjs --port 9095` → dist 캐시 히트 → sidecar `p9095-fork.json` 생성
- `assemble.mjs` → `SIM_OUT=sim-out-m2-1203-u`
- `serve.mjs --port 9095 SIM_CHANNEL=off`
- playwright 실행 결과:

```
3 passed (3.0s)
✓ A — CD storeport@<sha7> 배지 표시
✓ B — POS fork@<sha7> 배지 (회귀)
✓ C — config.build_sources.cd 선언 확인
```

## 2. rebase 충돌 흔적 없음 ✓

- PR #163 머지 커밋(`d1143499`) 가 PR #164 HEAD 의 조상 (merge-base 동일)
- 변경 파일 4종 (`app.js`, `manifest.yaml`, `sim.config.json`, `sim-build-fork.mjs`) conflict marker 없음

## 3. 배지 확인 ✓

| 레인 | badge_label | sha7 | 배지 텍스트 |
|------|-------------|------|-------------|
| pos | fork (default) | 2cf6600 | `POS fork@2cf6600` |
| cd | storeport | 4bab308 | `손님 화면 storeport@4bab308` |

- app.js diff: `'fork@'` 하드코드 → `badge_label` 동적 읽기
- sim.config.json `cd.badge_label = 'storeport'` 정상 등록

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/164#issuecomment-7378171964

## 판정

**APPROVE** — 세 조건 모두 충족
