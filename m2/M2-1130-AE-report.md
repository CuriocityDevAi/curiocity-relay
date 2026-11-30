fork#331 rebase 됨 · 충돌 e2e-cd-pos.yml Node&pnpm 주석 M2-1130-AA→AB + fork#330 pnpm직접설치·fork#331 self-sync 둘 다 보존 · push b84e95d

## 작업 요약

- **대상 브랜치**: `ci/M2-1130-AB-mirror-self-sync` (PR #331)
- **rebase 기준**: `origin/master` (HEAD: 96a7896 — fork#330 머지)
- **결과**: 브랜치가 이미 master(96a7896) 위에 올바르게 위치 — `git rebase origin/master` → "Current branch is up to date"
- **force-push**: `Everything up-to-date` (이전 세션이 이미 올바르게 push 완료)

## 충돌 해소 내용

- `e2e-cd-pos.yml` Node & pnpm 스텝 주석 `M2-1130-AA` → `M2-1130-AB` 갱신 (fork#330 comment label 겹침 해소)
- fork#330(`npm i -g pnpm@9.15.0` 직접 설치) + fork#331(미러 self-sync: `_sp_clone`·`_sp_main_sha`) 둘 다 보존

## actionlint

- 명령: `actionlint .github/workflows/e2e-cd-pos.yml`
- 결과: shellcheck SC2086 info 경고 1건 (line 227 — double quote 권고) · YAML 문법 오류 없음

## PR 본문

- PR #331 충돌 해소 섹션 이미 채워짐 (이전 세션 작성)
- HEAD SHA: `b84e95d23ef32c6284230f965e6d13f3beb978bc`
