PR #128 · oke-summary.json 8101B · 항목 7/7 · 비밀 검사 ✓ · 설치 명령 1줄

## 결과

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/128
- **브랜치**: `feat/oke-summary`
- **커밋**: `59493508d`
- **파일 크기**: 8101 bytes (≤8KB ✓)
- **테스트**: 12/12 pass

## 생성 파일

| 파일 | 역할 |
|------|------|
| `scripts/oke-summary/build.mjs` | 7개 항목 수집 → oke-summary.json → runner-status push |
| `scripts/oke-summary/com.curiocity.oke-summary.plist` | launchd 5분 주기 |
| `scripts/oke-summary/build.test.mjs` | 고정 fixture 테스트 12개 |

## 설치 명령 (Kyu 직접 실행)

```bash
cp ~/projects/curiocity-relay/scripts/oke-summary/com.curiocity.oke-summary.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.curiocity.oke-summary.plist
```

## oke-summary.json 항목 7/7

- `hubs`: all.json 재사용 · 현재 ID/state/wall_min/awake_s/stuck
- `landed`: 최근 6시간 done/blocked claim · report 첫줄(≤200자) · pr_url
- `prs`: 3개 리포(relay/storeport/fork) 오픈 PR · R0 판정 · CI 결론
- `main_ci`: 3개 리포 main 최신 CI 결론 + 실패 workflow
- `runner_log`: launchd.err.log 최근 30분 에러 줄 최대 10개(≤160자)
- `ports`: 8093/8095 LISTEN PID·명령
- `queue`: 미클레임 큐 ID 목록

## 비밀 검사 ✓

URL 패스워드·token= 값 → `***` 치환. 테스트 T8(secrets 미포함) 포함.
