PASS · PR #308 · 스샷 agilo-fork-test/e2e/screenshots/M2-1129-F-settings-build-info.png

# M2-1129-F — POS Settings 하단 "지금 깔린 코드 버전"

**PR**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/308 (OPEN · master ← feat/M2-1129-F-settings-build-info)
**스샷**: `~/projects/agilo-fork-test/e2e/screenshots/M2-1129-F-settings-build-info.png` (브랜치에 커밋)
**리포**: CuriocityDevAi/agilo-medusa-pos-fork (fork)

## 사고 재발 방지 설계

사고 11-28: Kyu 맥북 fork 체크아웃이 11-25 커밋 (#263) 에서 멈춰 머지 20여 개 미반영 → 옛 코드로 실기 → "요청한 내용이 왜 안 고쳐져 있지?" 원인. 재발 방지 = **Settings 맨 아래에서 지금 깔린 버전과 origin/master behind 수를 눈으로 확인**.

## 규격 (queue [REQ]) ↔ 구현 매핑

| [REQ] | 구현 |
| --- | --- |
| ① Settings 맨 아래 `Build <7자 해시> · <YYYY-MM-DD HH:mm WIB> · #<PR>` · testID `settings-build-info` · 영어 | `app/(tabs)/settings.tsx` Log Out 섹션 아래 Text + `lib/build-info-format.ts` 포매터 |
| ② behind > 0 → 주황색 (리포 비공개이므로 앱 직접 조회 X · dev-refresh 가 git fetch 후 behind 기록) | `scripts/gen-build-info.mjs --fetched` · 팔레트 D1 토큰 `text-warning` (#9B6D1F · raw 색 금지 규약 준수) |
| ③ `scripts/dev-refresh.sh` 시작 시 `POS build <hash> · N commits behind origin/master` 한 줄 (behind 면 눈에 띄게) | gen-build-info 가 ANSI 주황색으로 출력 · 3 분기 (master pull · PR checkout · --back) 모두 호출 |
| ④ 테스트: 빌드 정보 있음/없음 둘 다 렌더 · Playwright 스샷 1장 · 커밋 · `check:pr` → PR | vitest 8 케이스 (전체·누락·behind) + Playwright 스샷 커밋 · precheck 5/5 PASS |

## 변경 파일 (10개 · +303)

- `scripts/gen-build-info.mjs` (신규): git 해시 · 커밋 ISO → WIB · 커밋 제목 PR 번호 · `--fetched` behind 수 → `constants/build-info.json` + ANSI 콘솔 한 줄. 안전한 git 호출 (실패 시 null).
- `scripts/dev-refresh.sh`: master pull · `--pr <N>` · `--back` 세 분기 모두 `git fetch origin master` → `run_gen_build_info` 헬퍼 호출.
- `app.config.js`: `getBuildInfo()` 를 `extra.buildInfo` 로. JSON 우선 → 즉석 git fallback (EAS 네이티브 빌드) → 둘 다 실패 시 전 필드 null. 기존 `getGitBuildId()` 는 보존 (BuildBadge 하위호환).
- `constants/build.ts`: `BuildInfo` 타입 + `BUILD_INFO` export + `EMPTY_BUILD_INFO`. `BUILD_ID` 보존.
- `lib/build-info-format.ts` (신규): `formatBuildInfoLine` (부분 필드 누락 시 토큰만 생략 · 전부 없음 = "Build unknown") + `isBehindOrigin`.
- `app/(tabs)/settings.tsx`: Log Out 섹션 아래 `<Text testID="settings-build-info">`. behind 면 `text-warning`.
- `__tests__/m2-1129-f-build-info.test.ts` (신규): 8 unit 케이스 (ⓐ전체 · ⓑunknown · ⓒnoPR · ⓓnoDate · ⓔhash만 · behind true/false/null).
- `e2e/flows/m2-1129-f-settings-build-info.spec.ts` (신규): Playwright — splash 대기 → Settings → scrollIntoView → testID visible 확인 → textContent "Build " 시작 → 뷰포트 스샷.
- `e2e/screenshots/M2-1129-F-settings-build-info.png` (신규): 리뷰어 눈 검증용. Log Out 섹션 + "Build d0501a9 · 2026-11-29 06:57 WIB · #303" 라인 노출.
- `.gitignore`: `constants/build-info.json` (브랜치마다 다르고 재생성 · 커밋 금지).

## 보존 요소 검증

- **Settings 기존 항목**: Sales Channel · Region · Stock location · Printer · CustomerDisplay · CD Preview · Shift · Reset · Account 전부 보존 (diff 는 Log Out 아래 Text 추가 뿐).
- **네이티브 빌드 (git 없음 보장)**: `app.config.js getBuildInfo()` 가 JSON → git → 전 필드 null 로 degrade. Settings 는 "Build unknown" 으로 뜨고 빌드 실패하지 않음.
- **비밀값**: git 메타 (해시·시각·PR 번호) 만. 토큰/키 미노출.

## QC 요약

```
════════════════════════════════════════
 precheck 요약  PASS=5  FAIL=0
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 15건은 무시)
  PASS: 단위 테스트 (1256 passed · 신규 8 포함 · 6 expected-fail · 3 todo)
════════════════════════════════════════
```

- Playwright 신규 spec: 1 passed (2.6s)
- 스샷 (1280×720) 에 `Build d0501a9 · 2026-11-29 06:57 WIB · #303` 확인 완료.

## 커밋 2개

1. `feat(settings): M2-1129-F — Settings 하단 "지금 깔린 코드 버전" (Build <hash> · WIB · #PR)`
2. `style(settings): M2-1129-F — prettier 라인 길이 (build-info className 인라인)`

## Kyu 확인 항목 (PR 본문 체크박스)

- [ ] `npm run refresh` 콘솔에 `POS build <hash> · N commits behind origin/master` 가 떠서 지금 깔린 버전과 behind 수를 바로 알 수 있는지
- [ ] Settings 맨 아래에 `Build <hash> · <WIB> · #<PR>` 라인이 뜨는지 (behind > 0 이면 주황색)

## 머지 금지 (상시 조항 ⓒ)

PR 머지는 사용자/T0 소관. 본 세션은 스펙 구현·QC·PR 생성까지만.
