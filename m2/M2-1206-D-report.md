fork lock 수리 · PR #345 · npm ci ✓ · e2e Start test env ✓ · 이후 실패 테스트 1개 · 원인 커밋 7f87271

# M2-1206-D 작업 결과

## 요약

- **PR**: CuriocityDevAi/agilo-medusa-pos-fork#345 `fix/m2-1206-d-lockfile`
- **변경 파일**: `package-lock.json` 단독 (182 insertions, 95 deletions)
- **npm ci**: ✓ (Start test env 통과)
- **e2e Start test env**: ✓ 통과
- **이후 테스트 실패**: 1개

## 원인 커밋 표

| | Run ID | 시각 (UTC) | 비고 |
|--|--------|-----------|------|
| 마지막 성공 | 46909459269 | 2026-12-02 15:01 | Start test env ✓ (node_modules 재사용) |
| 첫 npm ci 실패 | 47147183689 | 2026-12-03 09:09 | node_modules 삭제 후 fresh npm ci → 실패 |
| 불일치 도입 커밋 | `7f87271` | 2026-11-04 | expo SDK 57→58 업그레이드 시 lockfile 재생성 불완전 (peer dep 미등록) |

## 불일치 원인

`7f87271` (expo 57→58, react-native 0.86.3→0.88.1) 에서 `package-lock.json` 재생성 시
RN 0.88.1 의 peer dep 들이 lockfile 에 미포함:

- `@react-native/metro-config@0.88.1` (Missing)
- `@react-native/metro-babel-transformer@0.88.1` (Missing)
- `@react-native/babel-preset@0.88.1` (Missing)
- `@babel/helper-plugin-utils@7.29.17` (lockfile: 7.29.7)
- `@babel/traverse@7.29.17` (lockfile: 7.29.8)
- 관련 `@babel/*@7.29.17` 패키지 다수

**숨김 원인**: `ci.yml` 은 `npm ci --legacy-peer-deps` 사용 → node_modules 생성 성공.
`start-test-env.sh` 는 node_modules 존재 시 npm ci 스킵. node_modules 삭제(12/02~12/03 iMac 러너)
후 plain `npm ci` 가 fresh 실행되어 실패.

## 수정 방법

```bash
npm install --package-lock-only  # peer dep 포함 lockfile 재생성
```

package.json 변경 없음.

## CI 결과

| 워크플로 | 결과 |
|---------|------|
| CI (assertions · flow-tests · unit-tests · playwright) | ✓ 전체 통과 |
| Lint | ✓ 통과 |
| e2e-cd-pos · Start test env | ✓ 통과 (npm ci 성공) |
| e2e-cd-pos · Playwright 테스트 | ✗ 1개 실패 (아래) |

## e2e 이후 실패 테스트 (수정 대상 아님)

| 테스트 | 원인 |
|--------|------|
| `Case 1c · 기존 손님 paid_age>30s → OK→Correct→적립 완료 유지` (`case1c-existing-customer.spec.ts:47`) | `expect(locator).toBeVisible() failed` — earned-panel element not found (timeout) |

## ci.yml npm ci 영향

`ci.yml` 은 `npm ci --legacy-peer-deps` 를 사용하므로 원래 불일치에 영향받지 않았음.
lockfile 재생성 후에도 동일하게 통과 (run 47586351215 전체 ✓).
