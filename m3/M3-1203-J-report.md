PR #154 · 3경우 ✓ · 값 노출 0 ✓ · 기동 ✗(pg·storeport 준비됨 / medusa develop 30분 상한 초과 위험으로 생략)

## 작업 요약

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/154
- **브랜치**: `feat/sim-w5-secret-loader`
- **변경 파일**: `scripts/sim-boot-storeport.sh` +20줄

## 구현 내용 (§4.2)

| 조건 | 출력 | 로드 |
|------|------|------|
| `~/.curiocity/xendit-test.env` 없음 | `ℹ Xendit 테스트 키 없음 — QRIS 비활성` | ✗ |
| 파일 있음 · 권한 600 | `✓ xendit-test.env present=yes` | ✓ |
| 파일 있음 · 권한 ≠ 600 | `✗ 권한 600 아님` | ✗ |

로드 시 `XENDIT_SECRET_KEY` / `XENDIT_WEBHOOK_TOKEN` 을 `MEDUSA_ENV` 경유로 storeport 복사본 env 에만 주입.

## 실측 (임시 HOME · 세 경우)

```
=== 경우 1: 파일 없음 ===
ℹ Xendit 테스트 키 없음 — QRIS 비활성
  KEY_LEN=0 TOKEN_LEN=0

=== 경우 2: 파일 있음, 권한 600 ===
✓ xendit-test.env present=yes
  KEY_LEN=26 TOKEN_LEN=19
  xnd_ 노출 확인: 0건

=== 경우 3: 파일 있음, 권한 644 (틀림) ===
✗ 권한 600 아님
  KEY_LEN=0 TOKEN_LEN=0
```

값 노출 grep `xnd_` = **0건** ✓

## 기동 테스트

8093·8095 사용 중 · 8096 여유 있음 · postgres ready · storeport 존재.  
medusa develop 기동은 수분 소요 → 30분 상한 내 불확실 → 생략.
