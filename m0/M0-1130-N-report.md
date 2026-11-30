EXP-0001 score G-F001 · A 정답 · B 오답 · 걸린 시간 15분

## 채점 결과

### 구조 A — `097d52b` (브랜치 exp/EXP-0001/A/G-F001)

```
SCORE G-F001 A 097d52b · 숨긴 테스트 12/12 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답
```

- 숨긴 테스트 채점: `Test Files 1 passed (1) · Tests 12 passed (12)`
- 전체 테스트: `Test Files 102 passed (102) · Tests 1312 passed (새 빨강 0건)`
- 정답 대조: A(2 files, 12+, 2-) vs 정답(10 files, 725+, 30-) → 다름

### 구조 B — `1cf7c75` (브랜치 exp/EXP-0001/B/G-F001)

```
SCORE G-F001 B 1cf7c75 · 숨긴 테스트 11/12 · 전체 102/103 (새 빨강 1건) · 정답 대조 다름 · 오답
```

- 숨긴 테스트 채점: `Test Files 1 failed (1) · Tests 1 failed | 11 passed (12)`
- 실패 케이스: `maskPhonePartial('08131')` → expected `'0813-*'`, received `'0813-****'`
- 오답 원인: B의 구현이 길이 5~7 입력에도 항상 4개의 `*`를 고정 출력. 정확한 구현은 `'*'.repeat(Math.min(4, phone.length - 4))` 로 실제 중간 자리 수만큼만 출력해야 함.

## 절차 실행 로그

### 기준선 (af24779) — M0-1130-N-base 워크트리
```
 Test Files  101 passed (101)
      Tests  1292 passed | 6 expected fail | 3 todo (1301)
   Start at  09:40:34
   Duration  3.66s
```

### 워크트리
- `~/curiocity-live/fork-wts/M0-1130-N-base` — detached HEAD af24779
- `~/curiocity-live/fork-wts/M0-1130-N-A` — detached HEAD 097d52b
- `~/curiocity-live/fork-wts/M0-1130-N-B` — detached HEAD 1cf7c75
- node_modules: `~/curiocity-live/agilo/node_modules` symlink 공유

## 결과 파일
- `exp/EXP-0001/G-F001-A-score.md` — 커밋 9485f93 (origin/main 반영 확인)
- `exp/EXP-0001/G-F001-B-score.md` — 동일 커밋

## 비고
- fork 코드 수정 없음. relay 결과 파일만 작성.
- diff 대조: `:!__tests__` pathspec magic 불가(git 2.54) → `:(exclude)__tests__` 사용.
