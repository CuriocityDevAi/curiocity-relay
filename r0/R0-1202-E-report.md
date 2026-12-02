PR #122 REQUEST_CHANGES · verify 42/42(storeport 기동) · Redis 주장 거짓 · M-order-match 엄격 ✗ · 빈 검사 1

# R0-1202-E 리뷰 리포트

## REQ 충족 여부

| REQ | 내용 | 결과 |
|-----|------|------|
| 1 | storeport 기동 42/42 | ✓ 42/42 (2026-12-02T14:13:53) |
| 2 | Redis 주장 검증 | 거짓 — 아래 참조 |
| 3 | M-order-match 소프트패스 확인·수정 판단 | 소프트패스 확인 · REQUEST_CHANGES 사유 |
| 4 | 나머지 5개 단언 실질 여부 | L×2·N×2 진짜 단언 ✓ · P 스킵 경로 1건 |
| 5 | PR 코멘트 | ✓ #issuecomment-7348276486 |

## REQ 1 — 42/42 실측

```
bash scripts/sim-try.sh test/sim-v0-preserve
  storeport 8093 READY at 18s
  sim shell 8095 READY
bash sim/verify/run.sh (from ~/projects/sim-try)
  18 passed (1.0m)
  ✓ 42 단언 전수 통과: ✓42/42
```

실측 경로: `~/curiocity-live/verify/2026-12-02T14-13-53/summary.md`

## REQ 2 — Redis 주장: 거짓

M3 주장: "Redis 없어서 storeport 기동 불가"

반증:
- `redis-cli`: 이 Mac 에 미설치 (`redis-cli: not in PATH`)
- M2(relay #120)가 2026-12-02T10:34 동일 Mac 에서 storeport 기동 성공 (B-qris ✓ 증거 `~/curiocity-live/verify/2026-12-02T10-34-44/summary.md`)
- `~/projects/storeport/apps/commerce-core/.env`: REDIS_URL 미설정 (`.env.template` 에만 존재)
- `medusa-config.ts`: Redis 의존 없음
- 오늘 Redis 없이 storeport 42/42 재현 완료

**결론**: storeport 는 Redis 없이도 기동된다. M3 의 "Redis 없음" 귀인은 오진.

## REQ 3 — M-order-match 소프트패스

실측 결과: `POS #4 · CD 번호 미노출 (phone/welcome 화면)` → ✓ 통과

소프트패스 메커니즘 (kyu-walkthrough.spec.mjs:1066-1074):
```js
if (posNum !== null && cdNum !== null && posNum !== cdNum) {
  results['M-order-match'] = { ok: false, note: `fixme:S5 — POS #${posNum} ≠ CD #${cdNum}` };
} else {
  const note = posNum === null
    ? 'POS 번호 미노출'                               // fixme:S5 없음
    : cdNum === null
      ? `POS #${posNum} · CD 번호 미노출 (...)`       // fixme:S5 없음 ← 이번 run 에서 발생
      : `POS #${posNum} = CD #${cdNum}`;
  results['M-order-match'] = { ok: true, note };
}
```

line 1019 의 `fixme:S5` 주석은 **불일치**(posNum≠cdNum) 경로에 한정 — cdNum=null 경로 미적용.

판정: **엄격하지 않음(✗)** · REQUEST_CHANGES 사유.  
필요 수정(둘 중 하나):
- A) `cdNum === null` → `ok:false, note:'fixme:S5 — CD 번호 미노출'` (엄격 단언)
- B) note 에 `fixme:S5 — ` 접두 추가 (알려진 결함 명시)

## REQ 4 — 나머지 5개 신규 단언

| 키 | 판단 |
|----|------|
| L-approval-file | 진짜 단언 ✓ — `ar.ok && fileCreated` 양쪽 false 가능 · 실측 ✓ |
| L-channel-push | 진짜 단언 ✓ — `ir.ok && fileCreated` 양쪽 false 가능 · 실측 `pushed=true` ✓ |
| N-screen-select | 진짜 단언 ✓ — 버튼 미노출·state 미변경 시 ok:false · 실측 `sel kind=screen` ✓ |
| N-insert-step | 진짜 단언 ✓ — steps<2 이면 ok:false · 실측 `sel kind=insert` ✓ |
| P-propver-back | **소프트패스 경로 1건** — proposals<2 이면 ok:true 스킵. 실측은 ✓(키 2→1 역행 확인). 현 환경 무해하나 경계 케이스 주석 권장. |

빈 검사: 1건 (P-propver-back의 propCount<2 스킵)

## 결론

PR #122 — **REQUEST_CHANGES**  
사유: M-order-match cdNum=null 경로에 fixme:S5 없는 소프트패스.  
코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/122#issuecomment-7348276486
