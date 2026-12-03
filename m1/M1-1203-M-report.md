#154 APPROVE · 핵심 확인 5/5 · 문제 1

## 판정
APPROVE (GitHub 동일 계정 제약으로 COMMENT 타입으로 제출 · 판정은 APPROVE)

## 핵심 확인 5/5

| 항목 | 결과 |
|---|---|
| 파일 없음 로그 재현 | ✅ `ℹ Xendit 테스트 키 없음 — QRIS 비활성` |
| 권한 틀림(644) 로그 재현 | ✅ `✗ 권한 600 아님` · 소프트 실패(QRIS 비활성) |
| 권한 600 로그 재현 | ✅ `✓ xendit-test.env present=yes` |
| 값 노출 0 | ✅ 부팅 로그 grep `xnd_` → 0건 · `set -x` 없음 |
| storeport 복사본에만 export | ✅ `MEDUSA_ENV` 배열에만 주입 · 전역 `export` 없음 |

## 기동 실측 — port 8094
- `READY 8094 71c7af5` 확인 (xendit-test.env 존재 환경 · devdb_copy 모드)
- medusa 로그 grep `xnd_` → 0건

## 문제 1건 (nit · 머지 블록 없음)

**L311** `echo "✗ 권한 600 아님"` → stdout
- 다른 `✗` 에러 메시지는 모두 `>&2`인데 이 줄만 stdout
- 권한 틀림 케이스에서 "QRIS 비활성" 연속 메시지 없어 사용자에게 상태 불명확
- 제안: `echo "✗ 권한 600 아님 — QRIS 비활성 (chmod 600 필요)" >&2`

## 변경 범위
- `scripts/sim-boot-storeport.sh` 1파일 +20줄
- 기동 흐름·보안 요건 모두 충족
