브랜치 push 원인 확인 · 방지 relay main 직접 push d39938041 · 테스트 3/3

## 원인

`DEFAULT_WORKTREE_RULE` 이 허브에게 worktree를 "어디서" 쓸지만 알려주고
"어떻게 만들지" · "어떻게 push 하지"를 명시하지 않았다.

- 허브가 자연스러운 git 명령 `git worktree add <wts> -b <ID>` 를 선택 → 이름 붙은 브랜치 생성
- 그 브랜치에서 커밋 후 `git push origin HEAD` 또는 `git push` → `origin/<ID>` 브랜치로 올라감
- 오늘 4건(M1-1130-X · M2-1130-V · R0-1130-X · M1-1130-AB) 모두 동일 패턴
- M2-1130-V는 로컬 `m2/M2-1130-V` 브랜치만 만들고 push 미시도 (코드는 별도 경로로 main 에 도달)

## 수정 내용

**`scripts/lib/hub-preamble.mjs`** (DEFAULT_WORKTREE_RULE 2줄 추가):
```
worktree 생성: git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/<ID>.
push 는 반드시 git push origin HEAD:main 으로만(자기 이름 브랜치 절대 금지).
```

- `--detach`: worktree에 이름 붙은 브랜치를 생성하지 않음 → `git push` 단독 시 git이 거부(참조 없음)
- `HEAD:main`: 허브가 올바른 refspec을 명시적으로 써야 함
- 2중 차단: ① --detach로 `git push` 자동 실패 · ② 명시 지시로 올바른 대상 고정

**`scripts/hub-runner-v8.6.mjs`** (v8.5 기반):
- `RUNNER_VERSION = 'v8.6.0'`
- `--selftest-preamble-worktree-push` 추가: DEFAULT_WORKTREE_RULE에 --detach·HEAD:main 포함 여부 + 개행 0

**`scripts/hub-runner-install.sh`**:
- `TARGET` → `hub-runner-v8.6.mjs`
- `FALLBACK` → `hub-runner-v8.5.mjs`

## 테스트 결과

```
[selftest-preamble-worktree-push] OK · --detach·HEAD:main 포함 preamble 3샘플 개행 0 확인
[selftest-preamble-newline] OK · preamble 2 샘플 모두 \n 0개
[selftest-preamble-hygiene] OK · 위생 조항 포함 preamble 3샘플 개행 0 확인
node --check scripts/hub-runner-v8.6.mjs: OK
```

relay main 직접 push 완료: d39938041

## 다음 허브가 알아야 할 것

- v8.6 자동 업데이트: 러너가 install TARGET 조회 시 v8.6 으로 전환됨. 기존 허브 세션에는 영향 없음.
- 잔존 wrong-branch: 오늘 origin에 남은 `M1-1130-X` · `R0-1130-X` · `M1-1130-AB` · `m2/M2-1130-V` 브랜치는 코드가 이미 main에 머지됨 — 삭제 가능 (이 작업 범위 밖).
- 추가 안전망 고려: 러너가 착지 시 wrong-branch 커밋을 코드 커밋까지 자동 수거하는 기능은 미구현(현재는 report 파일만 수거). 반복 발생 시 runner-side 자동 cherry-pick 고려.
