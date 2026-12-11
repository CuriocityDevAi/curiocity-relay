M2-1212-B · 원인 설계심 serve 가 POS 번들(6.4MB+1.1MB JS)을 무압축·무캐시로 매번 전송 · 첫 로드 21.5초 → 6.4초 (4Mbps/150ms 에뮬) · 재방문 20.8초 → 1.9초 · PR #245

## 측정 (Playwright · 상시 8095 읽기만 · 수정본은 포트 8195 · 회선 에뮬레이션)
| 조건 | 구분 | 전 | 후 |
|---|---|---|---|
| Air 로컬(무제한) | 첫 로드 ~ 데이터 도착 | 약 1.1초 | (동일) |
| 16Mbps / 80ms | 첫 로드 (POS 상품 API 도착) | 6.6초 | 2.8초 |
| 16Mbps / 80ms | 재방문 | 6.2초 | 1.1초 |
| 4Mbps / 150ms (해외 와이파이 가정) | 첫 로드 | 21.5초 | 6.4초 |
| 4Mbps / 150ms | 재방문 | 20.8초 | 1.9초 |

- 가장 큰 파일: `pos/__common-*.js` 6389KB, `pos/entry-*.js` 1129KB, `cd/entry-*.js` 1094KB, `cd/__common` 237KB, app.js 98KB …
- 응답 헤더(전): Content-Encoding 없음 · Cache-Control 없음 · ETag 없음 → 매번 약 8.5MB 전체 재전송
- 응답 헤더(후): `__common` br 1.08MB(6.4MB → 약 17%) · 해시 파일 `immutable` 1년 · 비해시 `no-cache` + ETag(304)
- API: storeport 는 `medusa develop` 모드. 로컬 기준 admin GET 들이 로드 후 약 1.1초 안에 응답 → API 첫 응답 지연은 주원인 아님.
- Tailscale 주소는 Air 에서 호출 시 로컬 대비 +10~120ms 정도라 병목은 **전송량**(회선 속도 × 8.5MB)이었음.

## 원인 표
| 후보 | 판정 |
|---|---|
| 무압축 대형 번들 | **주원인** (수정함) |
| 캐시 헤더 없음(재방문도 재다운로드) | **주원인** (수정함) |
| medusa develop 모드 | 첫 응답 약 1초 · 이번 범위 미변경 (sim-boot-storeport.sh 소관 · 이연) |
| 첫 API 지연/예열 | 측정상 불필요 |

## 변경 파일
- `sim/core/build/serve.mjs` (serveFile 만)
- `sim/core/build/__tests__/serve-static-compress.test.mjs` (신규)

## 검증
- `node --test sim/core/build/__tests__/` → 22 tests / 22 pass / 0 fail
- `bash -n scripts/sim-always-on.sh scripts/sim-always-on-slot.sh` ok (스크립트 무변경)
- 스샷: `before-4000,150.png` / `after-4000,150.png` (이 폴더)

## 목표 대비
- 첫 로드 10초 이내: 에뮬 4Mbps/150ms 에서 6.4초 → 달성(에뮬 기준). 재방문 3초 이내: 1.9초 → 달성.
- 실제 MBP 회선은 미측정 — PR 확인 항목: 머지 후 Air 자동 재배포 뒤 Kyu 가 MBP 브라우저로 새로고침해 POS 칸 뜨는 시간 체감.
- 상시 서버(8094~8098)는 건드리지 않음. MBP `sim-try` 무변경.

## 이연 순증감
- 신규 이연 +1: storeport 를 `medusa develop` → 운영 빌드로 전환(첫 요청 지연·메모리 이득 가능, sim-boot-storeport.sh 범위라 이번 제외)
- 해소 0
